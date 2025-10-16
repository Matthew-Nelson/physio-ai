//@ts-check

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { composePlugins, withNx } = require('@nx/next');

/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  // Use this to set Nx-specific options
  // See: https://nx.dev/recipes/next/next-config-setup
  nx: {},
  typescript: {
    // Disable TypeScript checking during build - we'll handle it separately
    ignoreBuildErrors: true,
  },
  eslint: {
    // Disable ESLint during build - we'll handle it separately
    ignoreDuringBuilds: true,
  },
  webpack: (config, { isServer }) => {
    // Add alias for @physio-ai packages
    config.resolve.alias = {
      ...config.resolve.alias,
      '@physio-ai/ui': require('path').resolve(__dirname, '../../libs/ui/src/index.ts'),
      '@physio-ai/auth': require('path').resolve(__dirname, '../../libs/auth/src/index.ts'),
      '@physio-ai/types': require('path').resolve(__dirname, '../../libs/types/src/index.ts'),
      '@physio-ai/utils': require('path').resolve(__dirname, '../../libs/utils/src/index.ts'),
      '@physio-ai/ml': require('path').resolve(__dirname, '../../libs/ml/src/index.ts'),
    };

    // Add CSS alias support
    config.resolve.alias['@physio-ai/ui/styles.css'] = require('path').resolve(__dirname, '../../libs/ui/src/styles.css');

    return config;
  },
};

const plugins = [
  // Add more Next.js plugins to this list if needed.
  withNx,
];

module.exports = composePlugins(...plugins)(nextConfig);
