import path from "node:path";
import { fileURLToPath } from "node:url";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep tracing inside this monorepo. Without this, Next chooses an unrelated
  // lockfile in the user profile and issues a warning on every dev/build run.
  outputFileTracingRoot: path.join(configDirectory, ".."),
  async rewrites() {
    // Optional same-origin proxy so the browser can call the API without CORS
    // in dev; production uses NEXT_PUBLIC_API_URL directly with CORS+credentials.
    return [];
  },
  images: {
    // Supabase Storage serves public media; allow its host.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  // Public storefront pages are SSR'd for SEO; protected routes fetch client-side.
  output: "standalone",
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
