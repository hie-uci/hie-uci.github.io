import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    // Static export has no image server: scripts/build-images.mjs makes these widths at build time.
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    imageSizes: [320],
    deviceSizes: [800, 1600],
  },
};

export default nextConfig;
