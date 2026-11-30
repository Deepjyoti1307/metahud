import { PrismaClient } from "@prisma/client";

/**
 * Single PrismaClient per process. `DATABASE_URL` must point at the Supabase
 * SESSION pooler (port 5432, one persistent connection) — the transaction
 * pooler (port 6543, pgbouncer=true) churns a reconnect every request and
 * costs ~10s per query. `directUrl` (port 5432) is used by `prisma migrate`.
 */
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__prisma ??
  new PrismaClient({
    datasources: {
      db: { url: process.env.DATABASE_URL },
    },
  });

if (process.env.NODE_ENV !== "production") globalThis.__prisma = prisma;
