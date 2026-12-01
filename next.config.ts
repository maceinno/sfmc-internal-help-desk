import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev-only (Next ignores it in production builds). Per-sandbox hosts are
  // unknowable ahead of time, hence the `**` wildcards. See MF-3216.
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "**.vercel.run",
    "**.vercel.app",
    "**.maceinnovations.com",
  ],
};

export default nextConfig;
