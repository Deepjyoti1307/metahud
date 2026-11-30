import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env, isDemoMode } from "./config/env";
import { authRouter } from "./modules/auth/auth.routes";
import { staffRouter } from "./modules/staff/staff.routes";
import { catalogueRouter } from "./modules/catalogue/catalogue.routes";
import { storefrontRouter } from "./modules/storefront/storefront.routes";
import { importsRouter } from "./modules/imports/imports.routes";
import { salesRouter, platformRouter } from "./modules/sales/sales.routes";
import { themeRouter } from "./modules/theme/theme.routes";
import { mediaRouter } from "./modules/media/media.routes";
import { feedbackRouter } from "./modules/feedback/feedback.routes";
import { billingRouter } from "./modules/billing/billing.routes";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";
import { prisma, startPrismaKeepalive } from "./lib/prisma";

/**
 * Standalone Express API. CORS is pinned to the Vercel frontend origin with
 * credentials so the HttpOnly refresh cookie works cross-site in production.
 * Health + auth are mounted here; domain modules (catalog, imports, sales, ...)
 * mount under /api in later days.
 */
function createApp() {
  const app = express();

  // Trust one hop (behind a proxy on Railway).
  app.disable("x-powered-by");
  app.use(cors({
    origin: [env.APP_URL, env.API_URL],
    credentials: true,
  }));
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  if (isDemoMode) {
    app.use((req, res, next) => {
      res.setHeader("X-Demo-Mode", "true");
      next();
    });
  }

  // Health / readiness (checks DB connectivity on /health).
  app.get("/api/health", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ ok: true, demo: isDemoMode });
    } catch {
      res.status(503).json({ ok: false, error: "database unreachable" });
    }
  });

  app.use("/api/auth", authRouter());
  app.use("/api", staffRouter());
  app.use("/api", catalogueRouter());
  app.use("/api", storefrontRouter());
  app.use("/api/imports", importsRouter);
  app.use("/api", salesRouter());
  app.use("/api", platformRouter());
  app.use("/api", themeRouter());
  app.use("/api", mediaRouter());
  app.use("/api", feedbackRouter());
  app.use("/api", billingRouter());

  // ── Later-day domain modules mount here ────────────────────
  // app.use("/api/catalog", catalogRouter());
  // app.use("/api/imports", importsRouter());
  // ...

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

// Only start listening when run directly (not when imported by tests).
if (require.main === module) {
  const app = createApp();
  startPrismaKeepalive(); // keep the Supabase pooler session warm so idle
  // gaps don't surface as transient P10xx/P2028 "Internal error" 500s.
  app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`[aroma] API listening on ${env.API_URL} (port ${env.PORT})`);
    if (isDemoMode) console.log("[aroma] DEMO_MODE enabled");
  });
}

export { createApp };
