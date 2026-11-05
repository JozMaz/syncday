import type { NextConfig } from 'next';

/**
 * Built as static files for Cloudflare Pages: everything the admin shows comes
 * from the API at runtime, so there is nothing to render on a server. Locally
 * `/api` is rewritten to `wrangler dev`; on Pages a Function forwards it.
 */
const config: NextConfig =
  process.env.NODE_ENV === 'development'
    ? {
        agentRules: false,
        async rewrites() {
          return [{ source: '/api/:path*', destination: 'http://localhost:8787/v1/:path*' }];
        },
      }
    : { output: 'export', images: { unoptimized: true } };

export default config;
