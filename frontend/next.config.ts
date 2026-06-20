import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';

/**
 * Core Next.js configuration for the frontend application.
 *
 * @see {@link https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler} for React Compiler docs.
 * @see {@link https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents} for Cache Components docs.
 * @see {@link https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers} for Cache Handlers docs.
 * @see {@link https://nextjs.org/blog/next-16-beta} for Turbopack FS cache docs.
 * @see {@link https://nextjs.org/docs/app/api-reference/config/next-config-js/productionBrowserSourceMaps} for Production Browser Source Maps docs.
 * @see {@link https://nextjs.org/docs/app/api-reference/config/next-config-js/typescript} for TypeScript strictness docs.
 */
const nextConfig: NextConfig = {
  // Image optimization configuration:
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
    ],
  },

  // Core runtime / output:
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,

  // React Compiler (automatic memoization):
  reactCompiler: true,

  // Don’t ship source maps to browsers in prod:
  productionBrowserSourceMaps: false,

  // Dev-only extra logging from Next itself (prod logs are served via Pino + OTel):
  logging: isProd
    ? false
    : {
        fetches: {
          fullUrl: true,
          hmrRefreshes: true,
        },
        incomingRequests: {
          // Don’t spam console with asset noise:
          ignore: [/^\/_next\//],
        },
      },

  // Be strict with types: frontend builds must fail on TS errors:
  typescript: {
    ignoreBuildErrors: false,
  },

  // Monorepo-consumed packages to be transpiled by Next.js:
  // transpilePackages: [
  //   '@vmonitor/data',
  // ],
};

export default nextConfig;
