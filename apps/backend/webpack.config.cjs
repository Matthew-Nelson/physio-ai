const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/backend'),
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  resolve: {
    alias: {
      '@physio-ai/auth': join(__dirname, '../../libs/auth/src/index.ts'),
      '@physio-ai/types': join(__dirname, '../../libs/types/src/index.ts'),
      '@physio-ai/utils': join(__dirname, '../../libs/utils/src/index.ts'),
      '@physio-ai/ml': join(__dirname, '../../libs/ml/src/index.ts'),
    },
  },
  externals: {
    // Don't externalize our internal libraries
    '@physio-ai/auth': false,
    '@physio-ai/types': false,
    '@physio-ai/utils': false,
    '@physio-ai/ml': false,
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: ['./src/assets'],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,
      sourceMaps: true,
    }),
  ],
};
