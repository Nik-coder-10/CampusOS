import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@campusos/config",
    "@campusos/ui",
    "@campusos/document-processing",
    "@campusos/shared-types",
    "@campusos/erp-connectors",
    "@campusos/database",
    "@campusos/observability",
    "@campusos/push",
    "@campusos/worker",
  ],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
