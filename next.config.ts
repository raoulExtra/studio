
import type {NextConfig} from 'next';
// import path from 'path'; // No longer needed for pg-hstore alias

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
      // Removed database-specific aliases: 'pg', 'pg-native', 'pg-query-stream', 'pg-connection-string', 'sqlite3', 'tedious', 'mysql2', 'oracledb', 'pg-hstore'
      Object.assign(config.resolve.alias, {
        // Add other client-side specific aliases here if needed in the future
      });

      // Merging new fallbacks with existing ones
      // Retained general fallbacks, removed pg-native as it was specific to pg
      Object.assign(config.resolve.fallback, {
        fs: false,
        net: false,
        tls: false,
      });
    }
    // Important: return the modified config
    return config;
  },
};

export default nextConfig;
