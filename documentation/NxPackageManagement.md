# 📦 Nx Monorepo - Package Management Guide

## The Golden Rule

**✅ ALWAYS install packages at the ROOT level** (`/package.json`)

**❌ NEVER install packages in individual apps** (unless very special cases - see exceptions below)

---

## Why Install at Root?

### 1. **Single Version Across Workspace**
```
✅ Good: Everyone uses @apollo/client@3.9.0
❌ Bad: mobile-app uses @apollo/client@3.8.0, backend uses @apollo/client@3.9.0
```

### 2. **Shared node_modules**
- One `node_modules` folder at root
- All apps share the same packages
- Faster installs, smaller disk usage
- ~500MB saved vs individual installations

### 3. **Nx Caching Benefits**
- Nx can better understand dependencies
- More efficient caching
- Faster builds and tests

### 4. **Easier Maintenance**
```bash
# Update once, affects everywhere
npm update @apollo/client

# vs updating in every app
cd apps/mobile-app && npm update @apollo/client
cd apps/backend && npm update @apollo/client
cd apps/web-portal && npm update @apollo/client
```

---

## Correct Package Structure

### ✅ Root package.json
```json
{
  "name": "@physio-ai/source",
  "private": true,
  "dependencies": {
    "@apollo/client": "^3.9.0",
    "@react-native-async-storage/async-storage": "^1.21.0",
    "react": "19.0.0",
    "express": "^4.21.2",
    // ... all your runtime dependencies
  },
  "devDependencies": {
    "@types/node": "20.19.9",
    "@nx/workspace": "21.6.4",
    "typescript": "~5.9.2",
    // ... all your dev tools
  }
}
```

### ✅ App package.json (Minimal)
```json
{
  "name": "@physio-ai/mobile-app",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "eas-build-post-install": "cd ../../ && ..."
  },
  "dependencies": {
    // Only use "*" for packages that MUST match root versions
    "expo": "*",
    "react": "*",
    "react-native": "*"
  }
}
```

**Note:** The `"*"` means "use whatever version is in the root package.json"

---

## How to Install Packages

### Command Format
```bash
# Always run from ROOT directory
cd /Users/matthewnelson/Workspace/physio-ai

# Install production dependency
npm install <package-name>

# Install dev dependency
npm install --save-dev <package-name>

# Install specific version
npm install <package-name>@<version>
```

### Examples

#### Adding Apollo Client
```bash
cd /Users/matthewnelson/Workspace/physio-ai
npm install @apollo/client graphql
```

#### Adding TypeScript Types
```bash
npm install --save-dev @types/node @types/react
```

#### Adding Authentication Packages
```bash
npm install jsonwebtoken bcryptjs @react-native-async-storage/async-storage
npm install --save-dev @types/jsonwebtoken @types/bcryptjs
```

---

## Package Categories

### Runtime Dependencies (`dependencies`)
Packages needed for your app to run in production:
- `@apollo/client` - GraphQL client
- `express` - Server framework
- `react` - UI library
- `jsonwebtoken` - Auth tokens
- `bcryptjs` - Password hashing

### Development Dependencies (`devDependencies`)
Packages only needed during development:
- `@types/*` - TypeScript type definitions
- `typescript` - TypeScript compiler
- `@nx/*` - Nx CLI and plugins
- `eslint` - Code linting
- `jest` - Testing framework
- `prettier` - Code formatting

---

## Special Cases: When to Use App-Level package.json

### ❌ DON'T use for regular packages
```json
// apps/mobile-app/package.json
{
  "dependencies": {
    "@apollo/client": "^3.8.0"  // ❌ Wrong!
  }
}
```

### ✅ DO use for:

#### 1. Nx-Specific Scripts
```json
{
  "scripts": {
    "eas-build-post-install": "cd ../../ && node tools/scripts/..."
  }
}
```

#### 2. Version Wildcards (Rare)
```json
{
  "dependencies": {
    "expo": "*",  // Use root version
    "react": "*"  // Use root version
  }
}
```

This ensures the app uses exactly what's defined in root.

#### 3. Nx Configuration
```json
{
  "nx": {
    "targets": {
      "build": { ... },
      "test": { ... }
    }
  }
}
```

---

## Common Mistakes

### ❌ Mistake 1: Installing in App Directory
```bash
cd apps/mobile-app
npm install @apollo/client  # Wrong!
```

**Fix:**
```bash
cd /Users/matthewnelson/Workspace/physio-ai  # Go to root
npm install @apollo/client  # Correct!
```

### ❌ Mistake 2: Different Versions
```
apps/mobile-app/package.json: "@apollo/client": "^3.8.0"
apps/backend/package.json: "@apollo/client": "^3.9.0"
```

**Fix:** Remove from app package.json, install once at root:
```bash
npm install @apollo/client@^3.9.0
```

### ❌ Mistake 3: Duplicate Type Definitions
```
Root: "@types/node": "20.19.9"
App: "@types/node": "20.18.0"
```

**Fix:** Only in root devDependencies

---

## Troubleshooting

### Issue: "Cannot find module '@apollo/client'"

**Check:**
1. Is it in root `package.json`?
2. Did you run `npm install` from root?
3. Does `node_modules/@apollo/client` exist at root?

**Fix:**
```bash
cd /Users/matthewnelson/Workspace/physio-ai
npm install
```

### Issue: "Module not found" after adding package

**Solution:**
```bash
# Clear Nx cache
nx reset

# Reinstall
rm -rf node_modules package-lock.json
npm install

# Rebuild
nx build mobile-app
```

### Issue: Version conflicts

**Check which version is installed:**
```bash
npm list <package-name>
```

**Force specific version:**
```bash
npm install <package-name>@<exact-version> --save-exact
```

---

## Verification Checklist

After adding packages, verify:

- [ ] Package appears in root `package.json`
- [ ] Package is in root `node_modules/`
- [ ] No duplicate entries in app `package.json`
- [ ] Types are in `devDependencies` if dev-only
- [ ] Runtime packages are in `dependencies`
- [ ] `npm install` runs without errors
- [ ] Nx builds succeed: `nx build <app-name>`

---

## Your Current Setup

### ✅ Correct Structure Now:

**Root package.json:**
```json
{
  "dependencies": {
    "@apollo/client": "^3.9.0",
    "@react-native-async-storage/async-storage": "^1.21.0",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "dotenv": "^16.3.1",
    // ... other packages
  },
  "devDependencies": {
    "@types/jsonwebtoken": "^9.0.5",
    "@types/bcryptjs": "^2.4.6",
    "@types/cors": "^2.8.17",
    // ... other types
  }
}
```

**App package.json (mobile-app & backend):**
```json
{
  "dependencies": {
    // Only Nx-managed wildcards
    "expo": "*",
    "react": "*"
  }
}
```

---

## Quick Reference

| Task | Command | Location |
|------|---------|----------|
| Add package | `npm install <pkg>` | Root |
| Add dev package | `npm install --save-dev <pkg>` | Root |
| Add types | `npm install --save-dev @types/<pkg>` | Root |
| Remove package | `npm uninstall <pkg>` | Root |
| Update package | `npm update <pkg>` | Root |
| Check version | `npm list <pkg>` | Root |
| Clean install | `rm -rf node_modules && npm install` | Root |

---

## Summary

**Remember:** In Nx monorepos, the root is your package manager. Individual apps just reference what's defined at the root. This keeps everything consistent, fast, and maintainable.

**When in doubt:** Install at root! 🎯

---

**Author:** Matthew Nelson  
**Version:** v1.0 - Package Management Guide  
**Date:** October 2025
