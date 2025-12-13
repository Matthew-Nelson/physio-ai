import { pathsToModuleNameMapper } from 'ts-jest';
import { join, dirname } from 'path';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';

// ES module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read tsconfig.base.json from monorepo root (two levels up from apps/clinician-web)
const tsconfigPath = join(__dirname, '../../tsconfig.base.json');
const tsconfig = JSON.parse(readFileSync(tsconfigPath, 'utf8'));
const compilerOptions = tsconfig.compilerOptions;

export default {
  displayName: 'clinician-web',
  preset: '../../jest.preset.js',
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.spec.json',
      useESM: false,
      // Allow .js imports to resolve to .ts files
      allowJs: true,
    }],
    '^.+\\.(js|jsx)$': ['babel-jest', { presets: ['next/babel'] }],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'html'],
  coverageDirectory: '../../coverage/apps/clinician-web',
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.[jt]s?(x)',
    '<rootDir>/src/**/?(*.)+(spec|test).[jt]s?(x)',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/*.spec.{ts,tsx}',
    '!src/test-setup.ts',
  ],
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 10000,
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  moduleNameMapper: {
    ...pathsToModuleNameMapper(compilerOptions.paths, { prefix: '<rootDir>/../../' }),
    '^@/(.*)$': '<rootDir>/src/$1',
    // Map .js imports to .ts files for local imports in utils library
    '^(\\.{1,2}/.*)\\.js$': '$1',
    // Mock CSS imports
    '\\.css$': '<rootDir>/src/__mocks__/styleMock.ts',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(.*\\.mjs$|@testing-library|@physio-ai))',
  ],
};
