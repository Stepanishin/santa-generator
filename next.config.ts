import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep these as real node_modules at runtime: bundling rewrites ffmpeg-static's
  // binary path (to /ROOT/...), and sharp ships native code.
  serverExternalPackages: ["ffmpeg-static", "sharp"],
};

export default nextConfig;
