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
  // Run tests serially to prevent database conflicts
  maxWorkers: 1,
  reporters: [
    'default',
    [
      'jest-html-reporter',
      {
        pageTitle: 'Physio AI Test Report',
        outputPath: 'test-results/test-report.html',
        includeFailureMsg: true,
        includeConsoleLog: true,
        groupTestsBySuite: true,
        sort: 'status',
      },
    ],
    [
      'jest-junit',
      {
        outputDirectory: 'test-results',
        outputName: 'junit.xml',
        suiteName: 'Physio AI Tests',
        classNameTemplate: '{filepath}',
        titleTemplate: '{title}',
        ancestorSeparator: ' › ',
      },
    ],
  ],
  coverageDirectory: '<rootDir>/coverage-merged',
  collectCoverageFrom: [
    'apps/**/*.ts',
    'apps/**/*.tsx',
    'libs/**/*.ts',
    'libs/**/*.tsx',
    '!**/*.d.ts',
    '!**/*.test.ts',
    '!**/*.test.tsx',
    '!**/*.spec.ts',
    '!**/*.spec.tsx',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/.next/**',
  ],
};

export default config;
