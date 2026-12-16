import type { NextConfig } from "next";

// The platform renders its isolated E2B preview inside an iframe. Normal
// builds retain clickjacking protection; project archives exclude .next so
// production builds calculate this policy again on the destination server.
const isManagedPreview =
  process.env.E2B_SANDBOX === "true" && Boolean(process.env.E2B_SANDBOX_ID);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  ...(isManagedPreview ? [] : [{ key: "X-Frame-Options", value: "DENY" }]),
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  // Dev-only: lets phones and other computers on the same local network open
  // the dev server through the host machine's LAN IP (e.g. 192.168.1.20:3000).
  // Has no effect on production builds. Override with a comma-separated list
  // of hostnames in ZK_ALLOWED_DEV_ORIGINS if a narrower allow-list is needed.
  allowedDevOrigins: process.env.ZK_ALLOWED_DEV_ORIGINS
    ? process.env.ZK_ALLOWED_DEV_ORIGINS.split(",").map((item) => item.trim()).filter(Boolean)
    : ["*.*.*.*"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
