import type { Config } from 'jest';

// Root jest configuration for npm workspaces monorepo
const config: Config = {
  projects: [
    '<rootDir>/apps/backend',
    '<rootDir>/apps/clinician-web',
    '<rootDir>/libs/types',
    '<rootDir>/libs/utils',
    '<rootDir>/libs/auth',
    '<rootDir>/libs/ui',
    '<rootDir>/libs/ml',
    '<rootDir>/libs/sample-lib',
  ],
};

export default config;
