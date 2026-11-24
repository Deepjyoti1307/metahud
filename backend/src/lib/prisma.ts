import { PrismaClient } from "@prisma/client";

/**
 * Single PrismaClient per process. In production the Supabase Transaction
 * Pooler (port 6543, pgbouncer) keeps connection count bounded; `directUrl`
 * (port 5432) is only used by `prisma migrate` for schema operations.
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
