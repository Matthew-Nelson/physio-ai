// Vanilla Next.js config for Vercel (NO NX)
// This bypasses all NX plugins and cloud connections

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Transpile shared workspace packages
  transpilePackages: [
    '@physio-ai/ui',
    '@physio-ai/types',
    '@physio-ai/utils',
    '@physio-ai/auth',
    '@physio-ai/sample-lib',
    '@physio-ai/ml',
  ],

  // Output standalone for better performance
  output: 'standalone',

  typescript: {
    // Disable TypeScript checking during build - we'll handle it separately
    ignoreBuildErrors: true,
  },

  eslint: {
    // Disable ESLint during build - we'll handle it separately
    ignoreDuringBuilds: true,
  },

  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Optimize images
  images: {
    domains: [],
  },
};

module.exports = nextConfig;

