import type {NextConfig} from 'next';

const nextConfig: any = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  output: 'standalone',
  serverExternalPackages: ['node:sqlite'],
  transpilePackages: ['motion'],
  experimental: {
    optimizePackageImports: ['lucide-react', 'motion/react'],
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  webpack: (config: any, {dev}: {dev: boolean}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev) {
      if (process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      } else {
        // Ignore the SQLite database file to prevent unnecessary reloads.
        config.watchOptions = {
          ignored: [
            '**/data/novashop.db',
            '**/data/novashop.db-journal',
            '**/data/novashop.db-wal',
          ],
        };
      }
    }
    return config;
  },
};

export default nextConfig;
