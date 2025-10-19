/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@physio-ai/ui',
    '@physio-ai/types',
    '@physio-ai/utils',
    '@physio-ai/auth',
    '@physio-ai/sample-lib',
    '@physio-ai/ml',
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
