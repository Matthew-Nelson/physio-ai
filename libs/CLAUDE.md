# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **shared libraries** (`libs/`).

## Working Directory Context

**Current Location:** Shared Libraries Directory

**Important:** This directory contains reusable npm workspace packages shared between backend and frontend applications.

## Library Overview

```
libs/
├── types/            # Shared TypeScript type definitions
├── auth/             # HIPAA-compliant authentication, MFA, RBAC, audit logging
├── ui/               # React UI component library (shadcn/ui based)
├── utils/            # Utility functions
├── ml/               # ML utilities (archived - minimal usage)
└── sample-lib/       # Template library
```

## Build Order (CRITICAL)

**Must build in this sequence:**
```bash
# From monorepo root
npm run build:types       # 1. No dependencies
npm run build:utils       # 2. No dependencies
npm run build:auth        # 3. Depends on types
npm run build:sample-lib  # 4. No dependencies
npm run build:ml          # 5. No dependencies
npm run build:ui          # 6. Depends on utils

# Or build all at once (respects order)
npm run build:libs
```

## Library Status & Purpose

### @physio-ai/types
**Status:** ✅ Active
**Purpose:** Central hub for shared TypeScript types
**Size:** 465+ lines across 2 files
**Used By:** Backend, Frontend, Auth library

### @physio-ai/auth
**Status:** ✅ Active - Core Security Infrastructure
**Purpose:** HIPAA-compliant authentication, MFA, RBAC, audit logging
**Size:** 1000+ lines across 6 files
**Used By:** Backend exclusively
**Dependencies:** jsonwebtoken, bcryptjs

### @physio-ai/ui
**Status:** ✅ Active - Primary UI Library
**Purpose:** React component library built on shadcn/ui + Radix
**Size:** 25+ components
**Used By:** Frontend exclusively
**Dependencies:** Radix UI, React Hook Form, Zod, Tailwind

### @physio-ai/utils
**Status:** ✅ Active - Validation Infrastructure
**Purpose:** Zod validation schemas + custom error classes
**Size:** 200+ lines (validators, schemas, error classes)
**Used By:** Backend (input validation), Frontend (form validation), UI library
**Key Exports:**
- Validation schemas: `CreatePatientSchema`, `UpdatePatientSchema`, `AuthenticateSchema`, etc.
- Common validators: `email`, `uuid`, `phone`, `dateString`, `password`
- Error classes: `AppError`, `ValidationError`, `NotFoundError`, `AuthenticationError`

### @physio-ai/ml
**Status:** 🗄️ Archived - Not in Active Use
**Purpose:** ML utilities (ROM analysis moved to client-side MediaPipe)
**Size:** 1 placeholder function
**Used By:** None (archived)

### @physio-ai/sample-lib
**Status:** ⚠️ Template/Example
**Purpose:** Demonstrates library structure patterns
**Size:** 3 simple functions
**Used By:** Backend (for testing)

## Common Commands

```bash
# Build a single library (from monorepo root)
npm run build:types
npm run build:auth
npm run build:ui

# Build a library (from within library directory)
cd libs/types && npm run build
cd libs/auth && npm run build

# Test a library (from within library directory)
npm test                  # Run tests
npm test -- --watch       # Watch mode

# Test specific library (from monorepo root)
npm test -w @physio-ai/sample-lib
npm test -w @physio-ai/auth

# Run all library tests (from monorepo root, excludes archived ml)
npm test -w @physio-ai/auth -w @physio-ai/types -w @physio-ai/utils -w @physio-ai/ui -w @physio-ai/sample-lib
```

**Testing Notes:**
- Most libraries have `passWithNoTests: true` configured (type-only or minimal libraries)
- sample-lib has 1 test demonstrating basic functionality
- ml library is excluded from test runs (archived)
- All libraries use ts-jest for TypeScript compilation
- ESM imports with `.js` extensions are handled via `moduleNameMapper`

## Dependency Graph

```
types (standalone)
  ↓
  ├── Used by: auth, backend, web

utils (standalone)
  ↓
  └── Used by: ui

auth (depends on: types)
  ↓
  └── Used by: backend

ui (depends on: utils)
  ↓
  └── Used by: web
```

## Library Structure Pattern

Each library follows this structure:
```
libs/[library-name]/
├── src/
│   ├── index.ts          # Main export barrel file
│   ├── lib/              # Library implementation files
│   │   ├── *.ts          # Source files
│   │   └── *.spec.ts     # Test files
│   └── ...
├── dist/                 # Compiled output (gitignored)
│   ├── index.js
│   ├── index.d.ts
│   └── lib/
├── package.json          # Library package config
├── tsconfig.json         # Root TypeScript config (extends base)
├── tsconfig.lib.json     # Build TypeScript config
└── README.md
```

## Build Configuration

### TypeScript Compilation

**Base Config** (`../../tsconfig.base.json`):
- Target: ES2022
- Module: ESNext
- Composite: true (incremental builds)
- Declaration maps: true

**Library Config** (`tsconfig.lib.json`):
- Extends base config
- Sets specific `include`, `exclude`, `outDir`
- Customizes for library type (JSX vs non-JSX)

### Module System

All libraries use **ESM (ECMAScript Modules)**:
- `"module": "nodenext"` in tsconfig
- Relative imports MUST use `.js` extension (e.g., `import { x } from './file.js'`)
- Exported as ESM in package.json

### Package.json Exports

**Standard pattern:**
```json
{
  "name": "@physio-ai/library-name",
  "version": "0.0.1",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  }
}
```

## Path Mappings (tsconfig.base.json)

```json
{
  "@physio-ai/types": ["libs/types/src/index.ts"],
  "@physio-ai/auth": ["libs/auth/src/index.ts"],
  "@physio-ai/ui": ["libs/ui/src/index.ts"],
  "@physio-ai/utils": ["libs/utils/src/index.ts"],
  "@physio-ai/ml": ["libs/ml/src/index.ts"]
}
```

**Usage in apps:**
```typescript
import { User } from '@physio-ai/types';
import { HIPAAAuthService } from '@physio-ai/auth';
import { Button } from '@physio-ai/ui';
```

## Creating a New Library

1. **Create directory structure:**
```bash
mkdir -p libs/new-lib/src/lib
cd libs/new-lib
```

2. **Create package.json:**
```json
{
  "name": "@physio-ai/new-lib",
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "build": "tsc --build tsconfig.lib.json",
    "test": "jest"
  }
}
```

3. **Create tsconfig.json:**
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist"
  },
  "include": ["src/**/*.ts"],
  "references": []
}
```

4. **Create tsconfig.lib.json:**
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "declaration": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["**/*.spec.ts", "**/*.test.ts"]
}
```

5. **Create source files:**
```typescript
// src/lib/new-lib.ts
export function myFunction() {
  return 'Hello';
}

// src/index.ts
export * from './lib/new-lib.js';  // Note .js extension
```

6. **Add to root package.json:**
```json
{
  "scripts": {
    "build:new-lib": "npm run build --workspace=@physio-ai/new-lib"
  }
}
```

7. **Add path mapping to tsconfig.base.json:**
```json
{
  "paths": {
    "@physio-ai/new-lib": ["libs/new-lib/src/index.ts"]
  }
}
```

## Testing

### Running Tests

```bash
# From library directory
npm test

# From monorepo root
npm test --workspace=@physio-ai/library-name
```

### Jest Configuration Pattern

```typescript
// jest.config.ts
export default {
  displayName: 'library-name',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',  // or 'jsdom' for UI libraries
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }]
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/libs/library-name'
};
```

## Common Development Workflows

### Modifying a Library

1. Make changes to source files in `src/`
2. Rebuild the library:
   ```bash
   npm run build --workspace=@physio-ai/library-name
   ```
3. If other libraries depend on this one, rebuild them too:
   ```bash
   npm run build:libs
   ```
4. Rebuild consuming apps:
   ```bash
   npm run build:backend  # or build:web
   ```

### Adding a New Export

1. Add implementation in `src/lib/`
2. Re-export from `src/index.ts`:
   ```typescript
   export * from './lib/my-new-file.js';
   // or
   export { MyClass, myFunction } from './lib/my-new-file.js';
   ```
3. Rebuild library

### Debugging Module Resolution

If you see "Cannot find module '@physio-ai/library-name'":

1. **Check library is built:**
   ```bash
   ls libs/library-name/dist/
   # Should contain index.js, index.d.ts
   ```

2. **Rebuild if missing:**
   ```bash
   npm run build:libs
   ```

3. **Check path mapping in tsconfig.base.json**

4. **Clean and rebuild:**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   npm run build:libs
   ```

## Key Conventions

1. **All relative imports use .js extension** - ESM requirement
2. **Export from index.ts only** - Barrel pattern for clean API
3. **Build before using** - Apps consume compiled output, not source
4. **Respect dependency order** - Build libraries in correct sequence
5. **Type-only libraries are pure** - No runtime code in @physio-ai/types
6. **Tests colocated** - `*.spec.ts` or `*.test.ts` next to source files
7. **ESM module system** - All libraries use ES modules

## Notes for AI Assistants

1. **Always build libraries before apps** - Dependencies must be compiled first
2. **Build order matters** - types → utils → auth/ui/etc.
3. **ESM requires .js extensions** - Even for TypeScript files in imports
4. **Check dist/ directory exists** - Common source of module errors
5. **Path mappings point to source** - Development uses source, builds use dist
6. **Libraries are independently versioned** - Each has own package.json
7. **Workspace protocol** - npm workspaces handle linking automatically
8. **Clean builds when in doubt** - Incremental builds can get stale

## Library-Specific Documentation

For detailed documentation on individual libraries:
- **Types:** See `libs/types/CLAUDE.md`
- **Auth:** See `libs/auth/CLAUDE.md`
- **UI:** See `libs/ui/CLAUDE.md`
- **Utils:** Validation schemas and error classes (no separate CLAUDE.md - see root CLAUDE.md "Input Validation" section)
