import type { NextConfig } from 'next';

// The storefront is always a static export. GitHub Pages serves it under /<repo>, the API container at the root.
const basePath = process.env.BASE_PATH ?? '';

export default {
  output: 'export',
  distDir: process.env.OUT_DIR || '.next',
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },            // renditions are pre-built by studio/media.mjs
  transpilePackages: ['@noire/shared'],
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  env: { NEXT_PUBLIC_BASE: basePath, NEXT_PUBLIC_API: process.env.API_URL ?? '', NEXT_PUBLIC_SITE: process.env.SITE_URL ?? 'http://localhost:3000' },
} satisfies NextConfig;
