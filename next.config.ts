import type { NextConfig } from "next";

/**
 * Soft demo lock for temporary Vercel previews.
 * - On Vercel: default 24h from this build, then middleware serves offline.
 * - DEMO_TTL_HOURS=0 → never expire.
 * - DEMO_EXPIRES_AT → fixed ISO end time (overrides TTL).
 * - Local: off unless DEMO_TTL_HOURS is set.
 */
function resolveDemoExpiresAt(): string {
  if (process.env.DEMO_EXPIRES_AT?.trim()) {
    return process.env.DEMO_EXPIRES_AT.trim();
  }
  const ttlRaw = process.env.DEMO_TTL_HOURS;
  const onVercel = process.env.VERCEL === "1";
  const ttlHours =
    ttlRaw !== undefined && ttlRaw !== ""
      ? Number(ttlRaw)
      : onVercel
        ? 24
        : 0;
  if (!Number.isFinite(ttlHours) || ttlHours <= 0) return "";
  return new Date(Date.now() + ttlHours * 3600_000).toISOString();
}

const demoExpiresAt = resolveDemoExpiresAt();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  env: {
    DEMO_EXPIRES_AT: demoExpiresAt,
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
