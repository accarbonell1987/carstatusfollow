import path from 'path';
import { fileURLToPath } from 'url';

import type { NextConfig } from 'next';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (apps/web/Dockerfile).
  output: 'standalone',
  transpilePackages: ['@core/ui', '@core/config', '@core/shared', '@core/core'],
  outputFileTracingRoot: path.join(__dirname, '../../'),
  experimental: {
    optimizePackageImports: ['@core/ui', 'lucide-react'],
  },
};

export default nextConfig;
