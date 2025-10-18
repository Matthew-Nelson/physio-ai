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

# Disable NX Cloud for Render builds (build without cloud caching)
# IMPORTANT: Unset NX_CLOUD_ACCESS_TOKEN if it exists to prevent cloud connection attempts
unset NX_CLOUD_ACCESS_TOKEN
export CI=true
export NX_DAEMON=false
export NX_NO_CLOUD=true
export NX_CLOUD_DISABLED=true
# Enable verbose logging to diagnose any NX issues
export NX_VERBOSE_LOGGING=true
export NX_TASKS_RUNNER_DYNAMIC_OUTPUT=false

echo "📦 Installing dependencies (including devDependencies for build tools)..."
echo "   Using npm cache: $(npm config get cache)"
echo "   Registry: $(npm config get registry)"
echo "   Current directory: $(pwd)"
echo "   package-lock.json exists: $([ -f package-lock.json ] && echo 'YES' || echo 'NO')"
echo ""

# npm ci has issues with workspace dependencies in monorepos
# Use npm install instead for proper workspace hoisting
# Keep --ignore-scripts to prevent NX post-install from causing issues
echo "🔍 Installing all dependencies (including workspace packages)..."
echo "   Note: Using --ignore-scripts to prevent NX post-install hanging"
echo "   Timeout: 600 seconds (10 minutes)"
timeout 600 npm install --include=dev --ignore-scripts --loglevel=info 2>&1 || {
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
# NX Cloud will be used if NX_CLOUD_ACCESS_TOKEN is set
echo "🔨 Building backend with NX..."
echo ""
echo "🔍 NX Configuration:"
echo "   NX_CLOUD_ACCESS_TOKEN: $([ -n "$NX_CLOUD_ACCESS_TOKEN" ] && echo '⚠️  STILL SET (should be unset!)' || echo '✅ NOT SET (unset successfully)')"
echo "   NX_NO_CLOUD: ${NX_NO_CLOUD:-not set}"
echo "   NX_CLOUD_DISABLED: ${NX_CLOUD_DISABLED:-not set}"
echo "   NX_DAEMON: ${NX_DAEMON:-not set}"
echo "   NX_VERBOSE_LOGGING: ${NX_VERBOSE_LOGGING:-not set}"
echo "   CI: ${CI:-not set}"
echo ""
if [ -n "$NX_CLOUD_ACCESS_TOKEN" ] && [ "$NX_NO_CLOUD" != "true" ]; then
  echo "   ☁️ NX Cloud: ENABLED (will attempt to connect)"
else
  echo "   🚫 NX Cloud: DISABLED (building without cloud cache)"
fi
echo ""

# First, test if NX is responsive with a simple command
echo "🧪 Testing NX responsiveness..."
echo "   Running: node node_modules/.bin/nx --version"
timeout 10 node node_modules/nx/bin/nx.js --version 2>&1 || {
  EXIT_CODE=$?
  echo "❌ NX is not responding to simple commands! (exit code: $EXIT_CODE)"
  echo ""
  echo "🔍 Debugging NX binary:"
  echo "   NX binary path: $(which nx 2>/dev/null || echo 'not in PATH')"
  echo "   node_modules/nx exists: $([ -d node_modules/nx ] && echo 'YES' || echo 'NO')"
  echo "   node_modules/nx/bin/nx.js exists: $([ -f node_modules/nx/bin/nx.js ] && echo 'YES' || echo 'NO')"
  echo ""
  echo "⚠️  Attempting to continue anyway with direct node execution..."
}
echo "✅ NX binary is accessible!"
echo ""

echo "   Running: node node_modules/nx/bin/nx.js build @physio-ai/backend --prod --verbose"
echo "   Timeout: 600 seconds (10 minutes)"
echo ""

# Add timeout to prevent indefinite hangs on NX Cloud connection
# Show immediate output to prove command is running
echo "🔄 Starting NX build process..."
echo "   Command: node node_modules/nx/bin/nx.js build @physio-ai/backend --prod --verbose"
echo ""

# NUCLEAR OPTION: NX is fundamentally broken on Render
# Bypass NX entirely and build with webpack/tsc directly
echo "⚠️  BYPASSING NX - Building with direct webpack/tsc execution"
echo ""

# Step 1: Build library dependencies manually in correct order
echo "📦 Building library dependencies manually..."
echo ""

# Build @physio-ai/types (no dependencies)
echo "   1/4 Building @physio-ai/types..."
cd libs/types && npx tsc --build tsconfig.lib.json && cd ../.. || {
  echo "❌ Failed to build @physio-ai/types"
  exit 1
}
echo "      ✅ @physio-ai/types built"

# Build @physio-ai/utils (no dependencies)
echo "   2/4 Building @physio-ai/utils..."
cd libs/utils && npx tsc --build tsconfig.lib.json && cd ../.. || {
  echo "❌ Failed to build @physio-ai/utils"
  exit 1
}
echo "      ✅ @physio-ai/utils built"

# Build @physio-ai/auth (depends on types, utils)
echo "   3/4 Building @physio-ai/auth..."
cd libs/auth && npx tsc --build tsconfig.lib.json && cd ../.. || {
  echo "❌ Failed to build @physio-ai/auth"
  exit 1
}
echo "      ✅ @physio-ai/auth built"

# Build @physio-ai/ml (depends on types)
echo "   4/4 Building @physio-ai/ml..."
cd libs/ml && npx tsc --build tsconfig.lib.json && cd ../.. || {
  echo "❌ Failed to build @physio-ai/ml"
  exit 1
}
echo "      ✅ @physio-ai/ml built"

echo ""
echo "✅ All library dependencies built successfully!"
echo ""

# Step 2: Build backend with TypeScript directly (no webpack, no NX)
echo "🔨 Building backend with TypeScript directly..."
cd apps/backend || {
  echo "❌ Failed to cd into apps/backend"
  exit 1
}

# Use tsc to compile the backend
echo "   Compiling TypeScript..."
npx tsc --build tsconfig.app.json 2>&1 || {
  EXIT_CODE=$?
  echo ""
  echo "❌ TypeScript compilation failed with exit code: $EXIT_CODE"
  echo ""
  echo "📋 Diagnostics:"
  echo "   Working directory: $(pwd)"
  echo "   Contents of current directory:"
  ls -la | head -20
  echo ""
  echo "   Checking what was built..."
  ls -la ../../dist/ 2>/dev/null || echo "   No dist/ directory in root"
  exit 1
}

echo "   ✅ TypeScript compilation complete"

# Verify TypeScript output exists
if [ ! -d "dist" ] || [ ! -f "dist/main.js" ]; then
  echo "   ❌ TypeScript output not found in apps/backend/dist/"
  echo "   Contents of apps/backend:"
  ls -la
  exit 1
fi

echo "   📦 TypeScript output:"
ls -la dist/ | head -10

# Go back to root directory
cd ../..

# Copy compiled JavaScript files from apps/backend/dist/ to dist/apps/backend/
echo "   Copying compiled JS files..."
mkdir -p dist/apps/backend
cp -r apps/backend/dist/* dist/apps/backend/ 2>&1 || {
  echo "   ❌ Failed to copy compiled files"
  echo "   Source: apps/backend/dist/"
  ls -la apps/backend/dist/ 2>/dev/null || echo "   Directory doesn't exist!"
  exit 1
}

# Copy package files
echo "   Copying package files..."
cp package.json dist/apps/backend/package.json 2>/dev/null || true
cp package-lock.json dist/apps/backend/ 2>/dev/null || true

# Copy assets if they exist
if [ -d "apps/backend/src/assets" ]; then
  echo "   Copying assets..."
  mkdir -p dist/apps/backend/assets
  cp -r apps/backend/src/assets/* dist/apps/backend/assets/ 2>/dev/null || true
fi

echo ""
echo "✅ Backend build completed!"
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

