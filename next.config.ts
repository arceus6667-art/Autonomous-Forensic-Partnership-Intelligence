import type { NextConfig } from 'next';
import { securityHeaders } from './lib/http-headers';

const config: NextConfig = {
  trailingSlash: true,
  transpilePackages: ['three'],
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders(process.env.NODE_ENV === 'production') }];
  },
};
export default config;
