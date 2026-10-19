import path from 'path';
import { fileURLToPath } from 'url';

import type { NextConfig } from 'next';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The staff screens live inside the core-platform hub's iframe. Only the hub (and this app
// itself) may frame them, so no other site can overlay CarStatus to trick a click.
const hubOrigin = process.env['NEXT_PUBLIC_HUB_ORIGIN'] ?? 'http://localhost:3001';

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (apps/web/Dockerfile).
  output: 'standalone',
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: [{ key: 'Content-Security-Policy', value: `frame-ancestors 'self' ${hubOrigin}` }],
      },
    ]),
  transpilePackages: ['@core/ui', '@core/config', '@core/shared', '@core/core'],
  outputFileTracingRoot: path.join(__dirname, '../../'),
  experimental: {
    optimizePackageImports: ['@core/ui', 'lucide-react'],
  },
};

export default nextConfig;
