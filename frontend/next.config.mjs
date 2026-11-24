/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
};

export default nextConfig;
