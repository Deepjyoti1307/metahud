import type { SignupInput, LoginInput, AuthResponse, UserDTO } from "@aroma/shared";
import { ROLE_PERMISSIONS, Role } from "@aroma/shared";
import { prisma } from "../../lib/prisma";
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  newRefreshToken,
  hashRefreshToken,
} from "../../lib/crypto";
import { ConflictError, UnauthorizedError } from "../../lib/errors";

/** Auth response that also carries the raw refresh token (sent as an HttpOnly cookie by the route). */
export interface AuthSession {
  user: UserDTO;
  accessToken: string;
  /** The raw refresh token — the route writes this to an HttpOnly cookie. Not returned to the client as a body field. */
  refreshCookie: string;
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "store"
  );
}

function toUserDTO(user: {
  id: string;
  email: string;
  role: Role;
  status: string;
  createdAt: Date;
}): UserDTO {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status as UserDTO["status"],
    createdAt: user.createdAt.toISOString(),
  };
}

export async function issueTokens(
  userId: string,
  role: Role,
  email: string,
  status: string,
): Promise<{ accessToken: string; refreshCookie: string }> {
  const accessToken = signAccessToken({ sub: userId, role, email, status });
  const rawRefresh = newRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashRefreshToken(rawRefresh),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  return { accessToken, refreshCookie: rawRefresh };
}

/**
 * Merchant signup — transactional: User (CLIENT_ADMIN) + Merchant + Store +
 * the owner's own StaffMembership + (if a valid ref token) the immutable
 * Referral record. The whole thing commits or rolls back as one unit.
 */
export async function signup(input: SignupInput): Promise<AuthSession> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError("An account with that email already exists");

  // Validate the referral token server-side; a bad token simply means no credit.
  let creditedRepUserId: string | undefined;
  if (input.ref) {
    const rep = await prisma.salesRep.findUnique({
      where: { referralToken: input.ref },
      select: { userId: true },
    });
    creditedRepUserId = rep?.userId;
  }

  const slug = slugify(input.merchantName);
  const ownerPermissions = ROLE_PERMISSIONS[Role.CLIENT_ADMIN];

  const user = await prisma.$transaction(async (tx) => {
    const passwordHash = await hashPassword(input.password);
    const u = await tx.user.create({
      data: { email: input.email, passwordHash, role: Role.CLIENT_ADMIN, status: "ACTIVE" },
    });

    const m = await tx.merchant.create({
      data: {
        name: input.merchantName,
        slug,
        status: "ACTIVE",
        conversion: "NOT_PAID",
        createdByUserId: u.id,
        creditedRepId: creditedRepUserId ?? null,
        followUpOwnerId: creditedRepUserId ?? null,
      },
    });

    await tx.store.create({
      data: { merchantId: m.id, name: input.merchantName, slug },
    });

    if (creditedRepUserId) {
      await tx.referral.create({
        data: {
          merchantId: m.id,
          creditedRepId: creditedRepUserId,
          originalToken: input.ref ?? null,
        },
      });
    }

    await tx.staffMembership.create({
      data: {
        merchantId: m.id,
        userId: u.id,
        permissions: ownerPermissions,
        status: "ACTIVE",
      },
    });

    return u;
  });

  const { accessToken, refreshCookie } = await issueTokens(
    user.id,
    user.role,
    user.email,
    user.status,
  );

  return { user: toUserDTO(user), accessToken, refreshCookie };
}

export async function login(input: LoginInput): Promise<AuthSession> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw new UnauthorizedError("Invalid email or password");
  if (!(await verifyPassword(user.passwordHash, input.password))) {
    throw new UnauthorizedError("Invalid email or password");
  }
  if (user.status !== "ACTIVE") throw new UnauthorizedError("Account is not active");

  const { accessToken, refreshCookie } = await issueTokens(
    user.id,
    user.role,
    user.email,
    user.status,
  );
  return { user: toUserDTO(user), accessToken, refreshCookie };
}

/** Rotate the presented refresh token (revoke old, issue new). */
export async function rotateRefreshToken(
  presented: string,
): Promise<{ accessToken: string; refreshCookie: string }> {
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashRefreshToken(presented) },
    include: { user: true },
  });
  if (!stored) throw new UnauthorizedError("Unknown refresh token");
  if (stored.revokedAt) throw new UnauthorizedError("Refresh token revoked");
  if (stored.expiresAt < new Date()) throw new UnauthorizedError("Refresh token expired");
  if (stored.user.status !== "ACTIVE") throw new UnauthorizedError("Account is not active");

  const newRaw = newRefreshToken();
  const newId = await prisma.$transaction(async (tx) => {
    await tx.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    const created = await tx.refreshToken.create({
      data: {
        userId: stored.userId,
        tokenHash: hashRefreshToken(newRaw),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });
    return created.id;
  });
  void newId;

  const accessToken = signAccessToken({
    sub: stored.user.id,
    role: stored.user.role,
    email: stored.user.email,
    status: stored.user.status,
  });
  return { accessToken, refreshCookie: newRaw };
}

export async function logout(presented?: string): Promise<void> {
  if (!presented) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashRefreshToken(presented), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export const __test = { slugify };
