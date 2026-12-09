import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@campusos/ui",
    "@campusos/shared-types",
    "@campusos/erp-connectors",
    "@campusos/database",
  ],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
