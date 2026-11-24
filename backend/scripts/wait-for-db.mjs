// Polls DNS for the Supabase DB host, then runs the Prisma migration once
// it resolves. Self-timed with Node's own timers (no shell `sleep`).
// Usage: node scripts/wait-for-db.mjs
import { execSync } from "node:child_process";
import { resolve4 } from "node:dns";

const DB_HOST = "db.fijxvpgogoqruekvqdlx.supabase.co";
const INTERVAL_MS = 30_000;
const MAX_ATTEMPTS = 90; // ~45 minutes

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function dnsUp() {
  return new Promise((res) => {
    resolve4(DB_HOST, (err) => res(!err));
  });
}

console.log(`[wait-for-db] start ${new Date().toISOString()} host=${DB_HOST}`);
for (let i = 1; i <= MAX_ATTEMPTS; i++) {
  if (await dnsUp()) {
    console.log(`[wait-for-db] DNS resolved on attempt ${i}`);
    try {
      execSync("npx prisma migrate dev --name init", {
        stdio: "inherit",
        cwd: process.cwd(),
        shell: true,
      });
      console.log("[wait-for-db] MIGRATION_OK — running seed");
      execSync("npx ts-node prisma/seed.ts", {
        stdio: "inherit",
        cwd: process.cwd(),
        shell: true,
      });
      console.log("[wait-for-db] SEED_DONE — Day 1 DB gate satisfied");
      process.exit(0);
    } catch {
      console.log("[wait-for-db] MIGRATION_OR_SEED_FAILED");
      process.exit(1);
    }
  }
  if (i % 5 === 0) console.log(`[wait-for-db] attempt ${i}: not yet`);
  await sleep(INTERVAL_MS);
}
console.log("[wait-for-db] gave up after max attempts");
process.exit(2);
