import type { NextConfig } from "next";

// Pi loads the app inside a frame. Never add X-Frame-Options. See docs/09, section 5.
const contentSecurityPolicy = [
  "frame-ancestors 'self' https://*.pinet.com https://*.minepi.com",
  "connect-src 'self' https://socialchain.app",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
