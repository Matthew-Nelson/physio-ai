#!/usr/bin/env bash
# Build script for Render deployment
set -e  # Exit on any error
set -o pipefail  # Exit on pipe failures

echo "============================================"
echo "🚀 Physio AI Backend Build Script"
echo "============================================"
echo "Current directory: $(pwd)"
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo ""

# Disable NX Cloud for Render builds (prevents hanging on cache access)
# The workspace has a claimed NX Cloud ID which causes connection attempts
export NX_CLOUD_NO_TIMEOUTS=true
export NX_SKIP_NX_CACHE=false
export NX_DAEMON=false
export NX_CLOUD_DISTRIBUTED_EXECUTION=false
export NX_NO_CLOUD=true
export NX_CLOUD_DISABLED=true
# Prevent NX post-install from hanging
export CI=true

echo "📦 Installing dependencies (including devDependencies for build tools)..."
echo "   Using npm cache: $(npm config get cache)"
echo "   Registry: $(npm config get registry)"
echo "   Current directory: $(pwd)"
echo "   package-lock.json exists: $([ -f package-lock.json ] && echo 'YES' || echo 'NO')"
echo ""

# npm ci has issues with workspace dependencies in monorepos
# Use npm install instead for proper workspace hoisting
# Skip post-install scripts to prevent NX Cloud connection hang
echo "🔍 Installing all dependencies (including workspace packages)..."
echo "   Note: Using npm install with --ignore-scripts to prevent post-install hangs"
echo "   Timeout: 600 seconds (10 minutes)"
timeout 600 npm install --legacy-peer-deps --include=dev --ignore-scripts --loglevel=info 2>&1 || {
  EXIT_CODE=$?
  echo ""
  echo "❌ npm install failed with exit code: $EXIT_CODE"
  echo ""
  echo "📋 Diagnostics:"
  echo "   Node version: $(node --version)"
  echo "   NPM version: $(npm --version)"
  echo "   Disk space:"
  df -h . 2>/dev/null || echo "   Could not check disk space"
  echo ""
  echo "   Last 20 lines of npm debug log:"
  cat ~/.npm/_logs/*.log 2>/dev/null | tail -20 || echo "   No npm debug log found"
  exit 1
}

# Verify workspace packages are linked
echo ""
echo "🔗 Verifying workspace setup..."
echo "   Checking workspace packages..."
for workspace in apps/* libs/*; do
  if [ -d "$workspace" ] && [ -f "$workspace/package.json" ]; then
    PKG_NAME=$(node -p "require('./$workspace/package.json').name" 2>/dev/null || echo "unknown")
    if [ "$PKG_NAME" != "unknown" ]; then
      echo "   ✓ $PKG_NAME"
    fi
  fi
done

echo ""
echo "✅ Dependencies installed successfully!"
echo "📦 Total packages: $(find node_modules -maxdepth 1 -type d 2>/dev/null | wc -l)"

echo ""
echo "🔨 Building backend with NX (dependencies will be built automatically)..."
echo "   This will build: @physio-ai/auth, @physio-ai/types, @physio-ai/utils, @physio-ai/ml, @physio-ai/backend"
echo ""

# Debug: Check NX installation and workspace
echo "🔍 Debugging NX setup..."
echo "   Current directory: $(pwd)"
echo "   node_modules exists: $([ -d node_modules ] && echo 'YES' || echo 'NO')"
echo "   nx binary exists: $([ -f node_modules/.bin/nx ] && echo 'YES' || echo 'NO')"
echo "   nx.json exists: $([ -f nx.json ] && echo 'YES' || echo 'NO')"
echo "   package.json exists: $([ -f package.json ] && echo 'YES' || echo 'NO')"
echo ""

# Check if NX is installed
if [ ! -f "node_modules/.bin/nx" ]; then
  echo "❌ NX binary not found in node_modules/.bin/"
  echo "   Checking if nx package is installed..."
  ls -la node_modules/ | grep nx || echo "   No nx package found"
  exit 1
fi

# Run NX build with verbose output
# Note: Forcefully disable NX Cloud to prevent hanging
echo "⚠️  Disabling NX Cloud to prevent connection timeout..."
echo "   Running: npx nx build @physio-ai/backend --prod --skip-nx-cloud"
echo ""

# Absolutely disable any NX interactivity or cloud features
NX_CLOUD_NO_TIMEOUTS=true \
NX_DAEMON=false \
NX_CLOUD_DISTRIBUTED_EXECUTION=false \
NX_NO_CLOUD=true \
NX_CLOUD_DISABLED=true \
CI=true \
NX_NON_INTERACTIVE=true \
NX_SKIP_NX_CACHE=false \
npx nx build @physio-ai/backend --prod --verbose --skip-nx-cloud 2>&1 || {
  EXIT_CODE=$?
  echo ""
  echo "❌ NX build failed with exit code: $EXIT_CODE"
  echo ""
  echo "📋 Diagnostics:"
  echo "   NX version: $(npx nx --version 2>&1 || echo 'Could not determine')"
  echo "   Working directory: $(pwd)"
  echo "   Contents of current directory:"
  ls -la | head -20
  echo ""
  echo "   Checking what was built..."
  ls -la dist/ 2>/dev/null || echo "   No dist/ directory"
  exit 1
}

echo ""
echo "✅ NX build completed!"
echo ""
echo "🔍 Verifying build output..."
if [ -f "dist/apps/backend/main.js" ]; then
  echo "✅ Build successful! Found: dist/apps/backend/main.js"
  ls -lh dist/apps/backend/main.js
  echo ""
  echo "📦 Generated package.json:"
  cat dist/apps/backend/package.json
else
  echo "❌ Build failed! Cannot find dist/apps/backend/main.js"
  echo ""
  echo "📁 Contents of dist/:"
  find dist/ -type f 2>/dev/null | head -20 || echo "No files in dist/"
  echo ""
  echo "🔍 Searching for main.js anywhere..."
  find . -name "main.js" -type f 2>/dev/null | head -10
  exit 1
fi

echo ""
echo "🗄️  Running database migrations..."
node apps/backend/migrate-database.js || {
  echo "⚠️  Database migration failed (this may be expected if DB is not accessible during build)"
  echo "   Migrations will run on first startup if needed"
}

echo ""
echo "============================================"
echo "✅ Build complete!"
echo "============================================"

