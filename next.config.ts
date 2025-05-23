
import type {NextConfig} from 'next';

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
      // Exclude server-specific modules from client-side bundle
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        'pg': false,
        'pg-native': false,
        'pg-query-stream': false,
        'pg-connection-string': false,
        'sqlite3': false, // Prevent sqlite3 from being bundled client-side
        'tedious': false, // SQL Server
        'mysql2': false, // MySQL
        'oracledb': false, // Oracle
      };
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}), 
        fs: false,
        'pg-native': false, // Already here but good to keep if pg alias doesn't catch all
        net: false, 
        tls: false, 
        // crypto: require.resolve('crypto-browserify'), // Uncomment if crypto errors appear
        // stream: require.resolve('stream-browserify'), // Uncomment if stream errors appear
        // path: require.resolve('path-browserify'), // Uncomment if path errors appear
      };
    }
    // Important: return the modified config
    return config;
  },
};

export default nextConfig;
