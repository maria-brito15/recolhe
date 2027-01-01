import { join } from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_DEMO_BASE,
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: join(process.cwd(), "..") },
};

export default config;
