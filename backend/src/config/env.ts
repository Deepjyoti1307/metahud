import { z } from "zod";
import "dotenv/config";

/**
 * Environment config, validated at startup so a missing var fails fast instead
 * of surfacing as a runtime 500. Local dev can point DATABASE_URL/DIRECT_URL at
 * a real or local Postgres; the app only *needs* the DB reachable at runtime,
 * not at import time.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 chars"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  API_URL: z.string().url().default("http://localhost:4000"),
  DEMO_MODE: z.enum(["true", "false"]).default("false"),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  LOCAL_MEDIA_DIR: z.string().default("./.media"),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  STORAGE_BUCKET: z.string().default("aroma-media"),
  PORT: z.coerce.number().default(4000),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env: Env = parsed.data;
export const isDemoMode = env.DEMO_MODE === "true";
