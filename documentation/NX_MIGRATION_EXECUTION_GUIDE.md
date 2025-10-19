# NX Migration Execution Guide
## Step-by-Step Instructions for Removing NX and Implementing npm Workspaces

**Date**: October 19, 2025  
**Status**: Ready to Execute  
**Estimated Time**: 5-8 hours  
**Risk Level**: Low (fully reversible)

---

## 🎯 **Pre-Flight Checklist**

### **Before You Start:**

- [ ] All changes committed and pushed to git
- [ ] Create new branch: `git checkout -b migrate/remove-nx`
- [ ] Backup current state: `git tag pre-nx-migration`
- [ ] Read this entire guide once before starting
- [ ] Set aside 5-8 hours of uninterrupted time
- [ ] Have your deployment platform credentials ready (Vercel, Render)

---

## 📋 **Migration Steps Overview**

```
Phase 1: Preparation & Backup       (30 min)
Phase 2: Remove NX Dependencies     (1 hour)
Phase 3: Setup npm Workspaces       (1 hour)
Phase 4: Update Build Scripts       (2 hours)
Phase 5: Update Deployment Configs  (1 hour)
Phase 6: Testing                    (2 hours)
Phase 7: Documentation Update       (30 min)
```

---

## 🔧 **Phase 1: Preparation & Backup**

### **Step 1.1: Create Migration Branch**

```bash
cd /Users/matthewnelson/Workspace/physio-ai

# Ensure you're on main and up to date
git checkout main
git pull origin main

# Create migration branch
git checkout -b migrate/remove-nx

# Create backup tag
git tag pre-nx-migration

# Push branch and tag
git push -u origin migrate/remove-nx
git push origin pre-nx-migration
```

**Verify:**
```bash
git branch  # Should show * migrate/remove-nx
git tag     # Should show pre-nx-migration
```

### **Step 1.2: Document Current State**

```bash
# Save list of NX packages
npm list | grep @nx > nx-packages-before.txt

# Save current nx.json
cp nx.json nx.json.backup

# Save project.json files
find apps libs -name "project.json" -exec cp {} {}.backup \;
```

---

## 🗑️ **Phase 2: Remove NX Dependencies**

### **Step 2.1: Uninstall NX Packages**

```bash
# Remove all NX packages
npm uninstall \
  @nx/webpack \
  @nx/next \
  @nx/js \
  @nx/eslint \
  @nx/jest \
  @nx/playwright \
  @nx/expo \
  nx

# Verify removal
npm list | grep @nx  # Should return nothing
```

**Expected output:** No @nx packages listed

### **Step 2.2: Remove NX Configuration Files**

```bash
# Remove nx.json
rm nx.json

# Remove project.json files from all apps
rm apps/backend/project.json
rm apps/clinician-web/project.json
rm apps/mobile-app/project.json
rm apps/backend-e2e/project.json
rm apps/clinician-web-e2e/project.json
rm apps/mobile-app-e2e/project.json

# Remove project.json files from all libs
rm libs/auth/project.json 2>/dev/null || true
rm libs/types/project.json 2>/dev/null || true
rm libs/utils/project.json 2>/dev/null || true
rm libs/ml/project.json 2>/dev/null || true
rm libs/ui/project.json 2>/dev/null || true
rm libs/sample-lib/project.json 2>/dev/null || true

# Remove .nx directory
rm -rf .nx

# Remove tmp directory (NX cache)
rm -rf tmp/
```

**Verify:**
```bash
# These commands should all return "No such file"
ls nx.json
ls apps/backend/project.json
ls .nx
```

### **Step 2.3: Commit NX Removal**

```bash
git add -A
git commit -m "chore: Remove NX packages and configuration

- Uninstalled all @nx/* packages
- Removed nx.json
- Removed all project.json files
- Removed .nx and tmp directories

This prepares for migration to npm workspaces."
```

---

## 📦 **Phase 3: Setup npm Workspaces**

### **Step 3.1: Update Root package.json**

Open `/Users/matthewnelson/Workspace/physio-ai/package.json`

Find the root object and add `workspaces` field after `private`:

```json
{
  "name": "physio-ai-platform",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "apps/*",
    "libs/*"
  ],
  "scripts": {
    "build:types": "npm run build --workspace=@physio-ai/types",
    "build:utils": "npm run build --workspace=@physio-ai/utils",
    "build:auth": "npm run build --workspace=@physio-ai/auth",
    "build:sample-lib": "npm run build --workspace=@physio-ai/sample-lib",
    "build:ml": "npm run build --workspace=@physio-ai/ml",
    "build:ui": "npm run build --workspace=@physio-ai/ui",
    "build:libs": "npm run build:types && npm run build:utils && npm run build:auth && npm run build:sample-lib && npm run build:ml && npm run build:ui",
    "build:backend": "npm run build:libs && npm run build --workspace=@physio-ai/backend",
    "build:web": "npm run build:libs && npm run build --workspace=@physio-ai/clinician-web",
    "dev:web": "npm run dev --workspace=@physio-ai/clinician-web",
    "dev:backend": "npm run dev --workspace=@physio-ai/backend",
    "dev:mobile": "npm run start --workspace=@physio-ai/mobile-app",
    "test": "npm run test --workspaces --if-present",
    "lint": "npm run lint --workspaces --if-present"
  },
  "dependencies": {
    ...existing dependencies...
  }
}
```

**Verify:**
```bash
npm run build:types --dry-run  # Should not error
```

### **Step 3.2: Update Each App's package.json**

#### **Backend (apps/backend/package.json):**

Add these scripts:
```json
{
  "name": "@physio-ai/backend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc --build tsconfig.app.json && webpack --config webpack.config.cjs",
    "dev": "nodemon src/main.ts",
    "start": "node dist/main.js",
    "test": "jest",
    "lint": "eslint src"
  }
}
```

#### **Clinician Web (apps/clinician-web/package.json):**

Add these scripts:
```json
{
  "name": "@physio-ai/clinician-web",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "next build",
    "dev": "next dev",
    "start": "next start",
    "test": "jest",
    "lint": "next lint"
  }
}
```

#### **Mobile App (apps/mobile-app/package.json):**

Add these scripts:
```json
{
  "name": "@physio-ai/mobile-app",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "build": "expo build",
    "test": "jest"
  }
}
```

#### **Each Library (libs/*/package.json):**

For `types`, `utils`, `auth`, `sample-lib`, `ml`, `ui`:

```json
{
  "name": "@physio-ai/{lib-name}",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc --build tsconfig.lib.json",
    "test": "jest",
    "lint": "eslint src"
  }
}
```

### **Step 3.3: Reinstall Dependencies**

```bash
# Remove old node_modules and lock file
rm -rf node_modules
rm package-lock.json

# Clean install with workspaces
npm install

# Verify workspaces are recognized
npm list --workspaces --depth=0
```

**Expected output:** Should list all apps and libs as workspaces

### **Step 3.4: Commit Workspace Setup**

```bash
git add -A
git commit -m "feat: Setup npm workspaces

- Added workspaces field to root package.json
- Added build scripts to all app/lib package.json files
- Added convenient root-level scripts for common tasks
- Reinstalled dependencies with workspace hoisting

npm workspaces provides monorepo benefits without NX complexity."
```

---

## 🔨 **Phase 4: Update Build Scripts**

### **Step 4.1: Update Backend Build Script**

Edit `/Users/matthewnelson/Workspace/physio-ai/apps/backend/render-build.sh`:

Replace entire file with:

```bash
#!/bin/bash
set -e

echo "============================================"
echo "🚀 Building Physio AI Backend"
echo "============================================"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo "   ✅ Dependencies installed"
echo ""

# Build shared libraries
echo "📚 Building shared libraries..."
npm run build:libs
echo "   ✅ Libraries built"
echo ""

# Build backend
echo "🔨 Building backend..."
cd apps/backend
npm run build
cd ../..
echo "   ✅ Backend built"
echo ""

# Verify build output
echo "🔍 Verifying build..."
if [ -f "dist/apps/backend/main.js" ]; then
  echo "   ✅ Build verified: dist/apps/backend/main.js exists"
else
  echo "   ❌ Build failed: main.js not found"
  exit 1
fi
echo ""

# Run migrations
echo "🗄️  Running database migrations..."
node apps/backend/migrate-database.js || {
  echo "   ⚠️  Database migration failed (may be expected if DB not accessible)"
}
echo ""

echo "============================================"
echo "✅ Build complete!"
echo "============================================"
```

Make executable:
```bash
chmod +x apps/backend/render-build.sh
```

### **Step 4.2: Simplify Vercel Build**

Remove custom build script:
```bash
rm apps/clinician-web/vercel-build.sh
```

Update `/Users/matthewnelson/Workspace/physio-ai/vercel.json`:

```json
{
  "version": 2,
  "buildCommand": "npm run build:web",
  "outputDirectory": "apps/clinician-web/.next",
  "installCommand": "npm install",
  "framework": "nextjs"
}
```

### **Step 4.3: Remove Vanilla Next Config**

```bash
rm apps/clinician-web/next.config.vercel.js
```

### **Step 4.4: Restore Original Next Config**

Edit `/Users/matthewnelson/Workspace/physio-ai/apps/clinician-web/next.config.js`:

Ensure it looks like this (with NX but no cloud issues):

```javascript
//@ts-check

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { composePlugins, withNx } = require('@nx/next');

/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  nx: {
    // Set this to true if you would like to use SVGR
    // See: https://github.com/gregberge/svgr
    svgr: false,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

const plugins = [
  // Add more Next.js plugins to this list if needed.
  withNx,
];

module.exports = composePlugins(...plugins)(nextConfig);
```

**WAIT** - We removed @nx/next! So we need a vanilla config:

```javascript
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
```

### **Step 4.5: Commit Build Script Updates**

```bash
git add -A
git commit -m "refactor: Simplify build scripts for npm workspaces

Backend:
- Simplified render-build.sh to use npm run commands
- Removed NX-specific logic

Frontend:
- Removed custom vercel-build.sh
- Updated vercel.json to use simple npm run build:web
- Converted next.config.js to vanilla (no NX plugins)

All builds now use standard npm workspace commands."
```

---

## 🧪 **Phase 5: Local Testing**

### **Step 5.1: Test Library Builds**

```bash
# Clean previous builds
rm -rf libs/*/dist

# Build each library
npm run build:types
npm run build:utils
npm run build:auth
npm run build:sample-lib
npm run build:ml
npm run build:ui

# Verify all built
ls libs/types/dist/index.js
ls libs/utils/dist/index.js
ls libs/auth/dist/index.js
ls libs/sample-lib/dist/index.js
ls libs/ml/dist/index.js
ls libs/ui/dist/index.js
```

**Expected:** All files should exist

### **Step 5.2: Test Backend Build**

```bash
# Clean previous build
rm -rf dist/apps/backend

# Build backend
npm run build:backend

# Verify output
ls dist/apps/backend/main.js
```

**Expected:** `main.js` exists

### **Step 5.3: Test Frontend Build**

```bash
# Clean previous build
rm -rf apps/clinician-web/.next

# Build frontend
npm run build:web

# Verify output
ls apps/clinician-web/.next/BUILD_ID
```

**Expected:** `BUILD_ID` file exists

### **Step 5.4: Test Development Modes**

```bash
# Test backend dev (in one terminal)
npm run dev:backend
# Should start without errors, press Ctrl+C to stop

# Test frontend dev (in another terminal)
npm run dev:web
# Should open at localhost:3000, press Ctrl+C to stop
```

### **Step 5.5: Commit Successful Tests**

```bash
git add -A
git commit -m "test: Verify all builds work with npm workspaces

✅ All library builds successful
✅ Backend build successful
✅ Frontend build successful
✅ Dev modes working

Ready for deployment testing."
```

---

## 🚀 **Phase 6: Update Deployment Configurations**

### **Step 6.1: Update GitHub Actions (if you have it)**

Edit `.github/workflows/ci-cd.yml` if it exists:

Change all `npx nx` commands to `npm run`:

```yaml
- name: Build backend
  run: npm run build:backend

- name: Build frontend
  run: npm run build:web

- name: Run tests
  run: npm run test
```

### **Step 6.2: Update Pre-Push Hook**

Edit `/Users/matthewnelson/Workspace/physio-ai/scripts/pre-push-hook.sh`:

Change from:
```bash
npx nx affected --target=build --base=origin/main
```

To:
```bash
# Build all projects to verify no errors
npm run build:libs
npm run build:backend
npm run build:web
```

### **Step 6.3: Commit Deployment Updates**

```bash
git add -A
git commit -m "ci: Update deployment configs for npm workspaces

- Updated GitHub Actions to use npm run commands
- Updated pre-push hook to use npm run commands
- Removed all nx CLI usage

All CI/CD now uses standard npm workspace commands."
```

---

## 📝 **Phase 7: Documentation Update**

### **Step 7.1: Update Main README**

Edit `/Users/matthewnelson/Workspace/physio-ai/README.md`:

Add section:

```markdown
## 🛠️ Development

### Setup
```bash
npm install
```

### Building
```bash
# Build all libraries
npm run build:libs

# Build specific app
npm run build:backend
npm run build:web

# Build everything
npm run build:libs && npm run build:backend && npm run build:web
```

### Development
```bash
# Run frontend
npm run dev:web

# Run backend
npm run dev:backend

# Run mobile
npm run dev:mobile
```

### Project Structure
This is a monorepo using npm workspaces. Shared code lives in `libs/`, applications in `apps/`.
```

### **Step 7.2: Create Migration Complete Document**

Create `/Users/matthewnelson/Workspace/physio-ai/documentation/NX_MIGRATION_COMPLETE.md`:

```markdown
# NX Migration Complete

**Date Completed**: [TODAY'S DATE]
**Migration Time**: [ACTUAL TIME]
**Status**: ✅ Complete

## What Changed

- ❌ Removed NX and all @nx/* packages
- ✅ Implemented npm workspaces
- ✅ Simplified build scripts
- ✅ Updated deployment configurations

## Verification

- [x] All libraries build successfully
- [x] Backend builds successfully
- [x] Frontend builds successfully
- [x] Development modes work
- [x] CI/CD updated

## Next Steps

1. Deploy to staging and verify
2. Monitor for any issues
3. Update team documentation
4. Train team on new commands

## Rollback Plan

If needed, rollback with:
```bash
git checkout main
git branch -D migrate/remove-nx
git checkout -b rollback-nx
git revert HEAD~[number of commits]
```

Or restore from backup:
```bash
git reset --hard pre-nx-migration
```

## New Commands

| Old Command | New Command |
|-------------|-------------|
| `npx nx build backend` | `npm run build:backend` |
| `npx nx build clinician-web` | `npm run build:web` |
| `npx nx serve clinician-web` | `npm run dev:web` |
| `npx nx affected --target=build` | `npm run build:libs && npm run build:backend && npm run build:web` |

See [NX_MIGRATION_DECISION.md](./NX_MIGRATION_DECISION.md) for full rationale.
```

### **Step 7.3: Final Commit**

```bash
git add -A
git commit -m "docs: Complete NX migration documentation

- Updated README with new build commands
- Created NX_MIGRATION_COMPLETE.md
- Documented all changes and new workflows

Migration from NX to npm workspaces is complete!"
```

---

## ✅ **Phase 8: Deployment Testing**

### **Step 8.1: Push to GitHub**

```bash
# Push migration branch
git push origin migrate/remove-nx
```

### **Step 8.2: Test Vercel Deployment**

1. Go to Vercel dashboard
2. Create new deployment from `migrate/remove-nx` branch
3. Monitor build logs
4. Verify deployment succeeds

**Expected:** Build completes in 2-3 minutes without hanging

### **Step 8.3: Test Render Deployment**

1. Go to Render dashboard
2. Trigger manual deploy from `migrate/remove-nx` branch
3. Monitor build logs
4. Verify deployment succeeds

**Expected:** Build completes in 3-5 minutes without hanging

### **Step 8.4: If Deployments Successful, Merge to Main**

```bash
# Create pull request or merge directly
git checkout main
git merge migrate/remove-nx
git push origin main
```

---

## 🔄 **Rollback Plan (If Something Goes Wrong)**

### **Option 1: Revert Recent Commits**

```bash
git log --oneline  # Find commit hashes
git revert [commit-hash]
git push
```

### **Option 2: Reset to Pre-Migration State**

```bash
git reset --hard pre-nx-migration
git push --force origin main  # ⚠️ Only if safe!
```

### **Option 3: Start Over from Backup**

```bash
# Delete migration branch
git branch -D migrate/remove-nx

# Checkout fresh from main
git checkout main
git pull

# Start migration again
git checkout -b migrate/remove-nx-v2
```

---

## 📊 **Success Criteria**

### **✅ Migration is successful when:**

- [ ] All `npm run build:*` commands work
- [ ] `npm run dev:web` starts development server
- [ ] `npm run dev:backend` starts backend server
- [ ] Vercel deploys without hanging
- [ ] Render deploys without hanging
- [ ] No NX packages remain (`npm list | grep @nx` returns nothing)
- [ ] All team members can build locally
- [ ] CI/CD pipeline passes

---

## 🆘 **Troubleshooting**

### **Problem: "Module not found: @physio-ai/types"**

**Solution:**
```bash
npm run build:libs  # Rebuild all libraries
```

### **Problem: "Cannot find module '@nx/next'"**

**Solution:**
```bash
# Make sure next.config.js doesn't import @nx/next
# Use vanilla Next.js config instead
```

### **Problem: "Workspace not found"**

**Solution:**
```bash
# Verify workspaces field in root package.json
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### **Problem: Build works locally but fails on Vercel**

**Solution:**
```bash
# Verify vercel.json has correct build command
# Ensure all dependencies are in package.json (not devDependencies)
# Check Vercel environment variables
```

---

## 📞 **Need Help?**

Reference documents:
- [NX_MIGRATION_DECISION.md](./NX_MIGRATION_DECISION.md) - Why we're doing this
- [SIMPLIFIED_MVP_RBAC_HIPAA.md](./SIMPLIFIED_MVP_RBAC_HIPAA.md) - Next steps after migration

---

**Good luck! You've got this!** 🚀

*This migration removes unnecessary complexity and sets you up for reliable deployments.*

