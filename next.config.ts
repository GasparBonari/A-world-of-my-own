import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig = (phase: string): NextConfig => ({
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  agentRules: false,
  experimental: { agentUpgrade: false },
  ...(phase === PHASE_PRODUCTION_BUILD && {
    turbopack: {
      rules: {
        "*.glsl.ts": { loaders: ["./scripts/compact-shader.cjs"], as: "*.ts" },
      },
    },
  }),
  // Static hosts return 404 for the lab when the export has no lab page.
  ...(phase === PHASE_DEVELOPMENT_SERVER && {
    pageExtensions: ["tsx", "ts", "jsx", "js", "dev.tsx"],
  }),
});

export default nextConfig;
