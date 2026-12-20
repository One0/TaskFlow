import type { NextConfig } from "next";

const config: NextConfig = {
  // Keep the mobile Today button clear of the idle Next.js badge.
  devIndicators: false,
  poweredByHeader: false,
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Frame-Options", value: "DENY" },
    ] }];
  },
};
export default config;
