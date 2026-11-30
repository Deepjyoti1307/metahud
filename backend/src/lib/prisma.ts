import { PrismaClient } from "@prisma/client";

/**
 * Single PrismaClient per process. `DATABASE_URL` must point at the Supabase
 * SESSION pooler (port 5432, one persistent connection) — the transaction
 * pooler (port 6543, pgbouncer=true) churns a reconnect every request and
 * costs ~10s per query. `directUrl` (port 5432) is used by `prisma migrate`.
 *
 * Two layers of transient-fault tolerance are applied on top of the client:
 *   1. A GLOBAL query interceptor (`$extends` / `$allOperations`) retries every
 *      model query on pooler-dropped-connection codes, so a reaped idle
 *      session surfaces as a slightly slower 200 instead of a 500 on ANY page
 *      (sales, catalogue, theme, …), not just hand-wrapped ones.
 *   2. A keepalive `SELECT 1` prevents the pooler from reaping the idle session
 *      in the first place.
 *   3. `withPrismaRetry` wraps interactive `$transaction` callbacks, which do
 *      NOT flow through the query interceptor.
 */

/**
 * Transient Prisma error codes caused by the pgbouncer/Supabase pooler
 * recycling or dropping a session: P2028 (interactive txn vanished), P1001 /
 * P1003 / P1017 (connection can't be established / dropped / server error),
 * P1006 / P1009 / P1010 / P1013 / P1015 / P1016 / P1019 / P1020 (timeout /
 * request failure / socket hang up). Retrying is safe — a transient code means
 * the query did not commit, so a retry never double-applies a write.
 */
const RETRYABLE_PRISMA_CODES = new Set([
  "P1001",
  "P1003",
  "P1006",
  "P1009",
  "P1010",
  "P1013",
  "P1015",
  "P1016",
  "P1017",
  "P1019",
  "P1020",
  "P2028",
]);

function isRetryablePrismaError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  return Boolean(code && RETRYABLE_PRISMA_CODES.has(code));
}

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

function createClient(): PrismaClient {
  const base = new PrismaClient({
    datasources: {
      db: { url: process.env.DATABASE_URL },
    },
  });

  // GLOBAL transient-error retry on every model query. `prisma.$use` was
  // removed in Prisma 6 — `$extends({ query: { $allOperations } })` is the
  // supported equivalent. The interceptor receives the model / operation /
  // args plus a `query` executor; we wrap that executor with retry + backoff.
  return base.$extends({
    query: {
      $allOperations: async ({ args, query }) => {
        let lastErr: unknown;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            return await query(args);
          } catch (err) {
            lastErr = err;
            if (isRetryablePrismaError(err)) {
              await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
              continue;
            }
            throw err;
          }
        }
        throw lastErr;
      },
    },
  }) as unknown as PrismaClient;
}

export const prisma: PrismaClient =
  globalThis.__prisma ?? (globalThis.__prisma = createClient());

if (process.env.NODE_ENV !== "production") globalThis.__prisma = prisma;

/**
 * Keepalive: pgbouncer (even in Supabase's session mode) recycles idle
 * sessions. When the backend sits idle, the session is reaped and the next
 * query on ANY page throws a transient P10xx / P2028 that the global
 * interceptor now retries — but a keepalive avoids the first-retry penalty
 * altogether by keeping the pooled connection warm. Started lazily once;
 * skipped in test/build where a live ticker would only delay clean exit.
 */
let keepaliveStarted = false;
export function startPrismaKeepalive(intervalMs = 20_000): void {
  if (keepaliveStarted) return;
  if (process.env.NODE_ENV === "test" || process.env.VITEST) return;
  keepaliveStarted = true;
  const timer = setInterval(() => {
    prisma
      .$queryRaw`SELECT 1`
      .catch(() => {
        /* a failed keepalive just means the pooler reconnected; the next
            real query (with its retry) handles it — never crash on it. */
      });
  }, intervalMs);
  (timer as unknown as { unref?: () => void }).unref?.();
}

/**
 * Explicit retry for WRITE paths that bypass the global query interceptor —
 * most importantly interactive `prisma.$transaction(async (tx) => …)`
 * callbacks. Retries on transient pooler codes only; safe because a transient
 * error means nothing committed.
 */
export async function withPrismaRetry<T>(
  fn: () => Promise<T>,
  attempts = 4,
): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (isRetryablePrismaError(err)) {
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw last;
}
