import { Router } from "express";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import {
  signupSchema,
  loginSchema,
  refreshSchema,
  ROLE_PERMISSIONS,
  Role,
} from "@aroma/shared";
import { prisma } from "../../lib/prisma";
import { UnauthorizedError } from "../../lib/errors";
import { validate } from "../../middleware/validate";
import { authenticate } from "../../middleware/authenticate";
import { signup, login, rotateRefreshToken, logout } from "./authService";
import { env, isDemoMode } from "../../config/env";

export const REFRESH_COOKIE = "aroma_refresh";

/** Refresh cookie: HttpOnly + Secure (prod) + cross-site for Vercel → Railway. */
export function refreshCookieOpts() {
  const secure = env.APP_URL.startsWith("https://");
  const sameSite: "none" | "lax" = secure ? "none" : "lax";
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

// Login/refresh are the top brute-force targets. Higher limit in demo mode to prevent test/recording lockouts.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isDemoMode ? 1000 : 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

/** /me — user + active merchant memberships so the frontend can resolve tenant. */
async function me(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const isPlatform =
    user.role === Role.MAIN_ADMIN ||
    user.role === Role.SALES_ADMIN ||
    user.role === Role.SALES_REP;
  const memberships = isPlatform
    ? []
    : await prisma.staffMembership.findMany({
        where: { userId, status: "ACTIVE" },
        select: {
          merchantId: true,
          permissions: true,
          merchant: { select: { slug: true, name: true } },
        },
      });
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      rolePermissions: ROLE_PERMISSIONS[user.role] ?? [],
    },
    memberships,
  };
}

export function authRouter(): Router {
  const router = Router();
  router.use(cookieParser());

  router.post("/signup", loginLimiter, validate("body", signupSchema), (req, res, next) => {
    signup(req.body)
      .then((session) => {
        res.status(201).cookie(REFRESH_COOKIE, session.refreshCookie, refreshCookieOpts());
        res.json({ user: session.user, accessToken: session.accessToken });
      })
      .catch(next);
  });

  router.post("/login", loginLimiter, validate("body", loginSchema), (req, res, next) => {
    login(req.body)
      .then((session) => {
        res.cookie(REFRESH_COOKIE, session.refreshCookie, refreshCookieOpts());
        res.json({ user: session.user, accessToken: session.accessToken });
      })
      .catch(next);
  });

  router.get("/me", authenticate, (req, res, next) => {
    me(req.user!.id).then((data) => res.json(data)).catch(next);
  });

  router.post("/refresh", validate("body", refreshSchema), (req, res, next) => {
    const presented: unknown = req.body?.refreshToken ?? req.cookies?.[REFRESH_COOKIE];
    if (typeof presented !== "string" || presented.length === 0) {
      next(new UnauthorizedError("No refresh token presented"));
      return;
    }
    rotateRefreshToken(presented)
      .then(({ accessToken, refreshCookie: newRaw }) => {
        res.cookie(REFRESH_COOKIE, newRaw, refreshCookieOpts());
        res.json({ accessToken });
      })
      .catch(next);
  });

  router.post("/logout", (req, res) => {
    const presented = req.cookies?.[REFRESH_COOKIE];
    logout(typeof presented === "string" ? presented : undefined)
      .catch(() => undefined)
      .finally(() => {
        res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
        res.status(204).end();
      });
  });

  return router;
}
