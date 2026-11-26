import { randomBytes } from "node:crypto";
import {
  type CreateStaffInviteInput,
  type UpdateStaffPermissionsInput,
  type StaffInviteAcceptInput,
  type StaffListDTO,
  type StaffMemberDTO,
  type StaffInviteDTO,
  type Permission,
  Role,
} from "@aroma/shared";
import { prisma } from "../../lib/prisma";
import { hashPassword, verifyPassword, hashRefreshToken } from "../../lib/crypto";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../lib/errors";
import { issueTokens, type AuthSession } from "../auth/authService";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function listStaff(merchantId: string): Promise<StaffListDTO> {
  const [memberships, invites] = await Promise.all([
    prisma.staffMembership.findMany({
      where: { merchantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.staffInvite.findMany({
      where: {
        merchantId,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const members: StaffMemberDTO[] = memberships.map((m) => ({
    id: m.id,
    userId: m.userId,
    merchantId: m.merchantId,
    email: m.user.email,
    role: m.user.role,
    permissions: m.permissions as Permission[],
    status: m.status,
    createdAt: m.createdAt.toISOString(),
  }));

  const inviteDTOs: StaffInviteDTO[] = invites.map((inv) => ({
    id: inv.id,
    merchantId: inv.merchantId,
    email: inv.email,
    permissions: inv.permissions as Permission[],
    expiresAt: inv.expiresAt.toISOString(),
    acceptedAt: inv.acceptedAt ? inv.acceptedAt.toISOString() : null,
    createdAt: inv.createdAt.toISOString(),
  }));

  return { members, invites: inviteDTOs };
}

export async function createInvite(
  merchantId: string,
  invitedById: string,
  input: CreateStaffInviteInput,
): Promise<StaffInviteDTO> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      staffMemberships: {
        where: { merchantId, status: "ACTIVE" },
      },
    },
  });

  if (existingUser && existingUser.staffMemberships.length > 0) {
    throw new ConflictError("A user with this email is already an active member of this store");
  }

  // Generate safe 48-char random invite token
  const rawToken = randomBytes(24).toString("hex");
  const tokenHash = hashRefreshToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

  // Invalidate any older pending invites for this (merchantId, email) pair
  await prisma.staffInvite.deleteMany({
    where: {
      merchantId,
      email: input.email,
      acceptedAt: null,
    },
  });

  const invite = await prisma.staffInvite.create({
    data: {
      merchantId,
      email: input.email,
      permissions: input.permissions,
      tokenHash,
      invitedById,
      expiresAt,
    },
  });

  return {
    id: invite.id,
    merchantId: invite.merchantId,
    email: invite.email,
    permissions: invite.permissions as Permission[],
    expiresAt: invite.expiresAt.toISOString(),
    acceptedAt: null,
    createdAt: invite.createdAt.toISOString(),
    inviteToken: rawToken,
  };
}

export async function acceptInvite(input: StaffInviteAcceptInput): Promise<AuthSession> {
  const tokenHash = hashRefreshToken(input.token);

  const invite = await prisma.staffInvite.findUnique({
    where: { tokenHash },
  });

  if (!invite) {
    throw new NotFoundError("Invalid or unknown staff invitation token");
  }

  if (invite.acceptedAt) {
    throw new ConflictError("This staff invitation has already been accepted");
  }

  if (invite.expiresAt < new Date()) {
    throw new ConflictError("This staff invitation has expired");
  }

  let user = await prisma.user.findUnique({
    where: { email: invite.email },
  });

  if (user) {
    if (user.status !== "ACTIVE") {
      throw new UnauthorizedError("Account is not active");
    }
    if (input.password) {
      const isValid = await verifyPassword(user.passwordHash, input.password);
      if (!isValid) {
        throw new UnauthorizedError("Invalid account password");
      }
    }
  } else {
    if (!input.password) {
      throw new ValidationError("Password is required to set up your staff account");
    }
    const passwordHash = await hashPassword(input.password);
    user = await prisma.user.create({
      data: {
        email: invite.email,
        passwordHash,
        role: Role.CLIENT_STAFF,
        status: "ACTIVE",
      },
    });
  }

  // Atomically mark invite accepted and establish staff membership
  await prisma.$transaction(async (tx) => {
    await tx.staffInvite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date() },
    });

    await tx.staffMembership.upsert({
      where: {
        merchantId_userId: {
          merchantId: invite.merchantId,
          userId: user.id,
        },
      },
      create: {
        merchantId: invite.merchantId,
        userId: user.id,
        permissions: invite.permissions,
        status: "ACTIVE",
      },
      update: {
        permissions: invite.permissions,
        status: "ACTIVE",
      },
    });
  });

  const { accessToken, refreshCookie } = await issueTokens(
    user.id,
    user.role,
    user.email,
    user.status,
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status as "ACTIVE" | "SUSPENDED" | "BLOCKED",
      createdAt: user.createdAt.toISOString(),
    },
    accessToken,
    refreshCookie,
  };
}

export async function updatePermissions(
  merchantId: string,
  membershipId: string,
  input: UpdateStaffPermissionsInput,
): Promise<StaffMemberDTO> {
  const membership = await prisma.staffMembership.findFirst({
    where: { id: membershipId, merchantId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  if (!membership) {
    throw new NotFoundError("Staff membership not found");
  }

  if (membership.user.role === Role.CLIENT_ADMIN) {
    throw new ForbiddenError("Cannot modify permissions of store owner");
  }

  const updated = await prisma.staffMembership.update({
    where: { id: membershipId },
    data: { permissions: input.permissions },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  return {
    id: updated.id,
    userId: updated.userId,
    merchantId: updated.merchantId,
    email: updated.user.email,
    role: updated.user.role,
    permissions: updated.permissions as Permission[],
    status: updated.status,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function removeStaff(merchantId: string, membershipId: string): Promise<void> {
  const membership = await prisma.staffMembership.findFirst({
    where: { id: membershipId, merchantId },
    include: { user: true },
  });

  if (!membership) {
    throw new NotFoundError("Staff membership not found");
  }

  if (membership.user.role === Role.CLIENT_ADMIN) {
    throw new ForbiddenError("Cannot remove store owner from their store");
  }

  await prisma.staffMembership.delete({
    where: { id: membershipId },
  });
}

export async function revokeInvite(merchantId: string, inviteId: string): Promise<void> {
  const invite = await prisma.staffInvite.findFirst({
    where: { id: inviteId, merchantId },
  });

  if (!invite) {
    throw new NotFoundError("Staff invitation not found");
  }

  await prisma.staffInvite.delete({
    where: { id: inviteId },
  });
}
