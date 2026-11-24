import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { verifyAccessToken } from "../lib/crypto";
import { UnauthorizedError } from "../lib/errors";

/**
 * Verify the Bearer access token and re-check account status. A token signed
 * before a user was suspended/blocked is rejected here — status is resolved
 * server-side on every request, never trusted from the token alone.
 */
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing Bearer access token");
    }
    const claims = verifyAccessToken(header.slice(7));
    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      select: { id: true, email: true, role: true, status: true },
    });
    if (!user) throw new UnauthorizedError("User no longer exists");
    if (user.status !== "ACTIVE") {
      throw new UnauthorizedError("Account is not active");
    }
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };
    next();
  } catch (e) {
    next(e);
  }
}
