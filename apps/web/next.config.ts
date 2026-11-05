import type { NextConfig } from 'next';

/** Plain static files for Cloudflare Pages: the site has nothing to render on a server. */
const config: NextConfig = { output: 'export', images: { unoptimized: true }, agentRules: false };

export default config;
