import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow preview panel to access dev resources
  allowedDevOrigins: [
    "*.space.z.ai",
  ],
};

export default nextConfig;
