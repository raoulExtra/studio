
import type {NextConfig} from 'next';
import path from 'path'; // Import the 'path' module

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Ensure resolve, alias, and fallback objects exist
      config.resolve = config.resolve || {};
      config.resolve.alias = config.resolve.alias || {};
      config.resolve.fallback = config.resolve.fallback || {};

      // Exclude server-specific modules from client-side bundle
      // Merging new aliases with existing ones
      Object.assign(config.resolve.alias, {
        'pg': false,
        'pg-native': false,
        'pg-query-stream': false,
        'pg-connection-string': false,
        'sqlite3': false,
        'tedious': false,
        'mysql2': false,
        'oracledb': false,
        // Point 'pg-hstore' to our empty module for client-side bundles
        'pg-hstore': path.resolve(__dirname, 'src/lib/empty-module.ts'),
      });

      // Merging new fallbacks with existing ones
      Object.assign(config.resolve.fallback, {
        fs: false,
        net: false,
        tls: false,
        'pg-native': false, 
      });
    }
    // Important: return the modified config
    return config;
  },
};

export default nextConfig;
