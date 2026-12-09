import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@campusos/ui",
    "@campusos/document-processing",
    "@campusos/shared-types",
    "@campusos/erp-connectors",
    "@campusos/database",
    "@campusos/push",
    "@campusos/worker",
  ],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
