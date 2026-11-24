import { createHash, randomUUID } from "node:crypto";
import argon2 from "argon2";
import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { ApiError } from "./errors";

// ── Passwords (argon2id) ──────────────────────────────────────
export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain);
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

// ── Refresh tokens (store only the SHA-256 hash) ─────────────
export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newRefreshToken(): string {
  return randomUUID() + "." + randomUUID().replace(/-/g, "");
}

// ── JWT access tokens ─────────────────────────────────────────
const ACCESS_TTL_SECONDS = 15 * 60; // 15 min

export interface AccessClaims {
  sub: string; // userId
  role: string;
  email: string;
  status: string;
}

export function signAccessToken(user: AccessClaims): string {
  const opts: SignOptions = { expiresIn: ACCESS_TTL_SECONDS };
  return jwt.sign(
    { sub: user.sub, role: user.role, email: user.email, status: user.status },
    env.AUTH_SECRET,
    opts,
  );
}

export function verifyAccessToken(token: string): JwtPayload & AccessClaims {
  try {
    const decoded = jwt.verify(token, env.AUTH_SECRET);
    if (typeof decoded === "string") throw new ApiError(401, "UNAUTHENTICATED", "Invalid token");
    return decoded as JwtPayload & AccessClaims;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(401, "UNAUTHENTICATED", "Invalid or expired access token");
  }
}
