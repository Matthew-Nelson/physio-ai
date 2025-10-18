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
export NX_CLOUD_NO_TIMEOUTS=true
export NX_SKIP_NX_CACHE=false
export NX_DAEMON=false
export NX_CLOUD_DISTRIBUTED_EXECUTION=false

echo "📦 Installing dependencies (including devDependencies for build tools)..."
echo "   Using npm cache: $(npm config get cache)"
echo "   Registry: $(npm config get registry)"
echo "   Current directory: $(pwd)"
echo "   package-lock.json exists: $([ -f package-lock.json ] && echo 'YES' || echo 'NO')"
echo ""

# Use npm ci (clean install) which is faster and more reliable for CI/CD
echo "🔍 Using npm ci for clean, reproducible install..."
npm ci --legacy-peer-deps --loglevel=info 2>&1 || {
  EXIT_CODE=$?
  echo ""
  echo "❌ npm ci failed with exit code: $EXIT_CODE"
  echo ""
  echo "🔄 Falling back to npm install..."
  npm install --legacy-peer-deps --include=dev --loglevel=info 2>&1 || {
    echo ""
    echo "❌ npm install also failed!"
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
}

echo ""
echo "✅ Dependencies installed successfully!"
echo "📦 Total packages: $(find node_modules -maxdepth 1 -type d 2>/dev/null | wc -l)"

echo ""
echo "🔨 Building backend with NX (dependencies will be built automatically)..."
echo "   This will build: @physio-ai/auth, @physio-ai/types, @physio-ai/utils, @physio-ai/ml, @physio-ai/backend"
echo ""

# Run NX build with verbose output
# Note: Forcefully disable NX Cloud to prevent hanging
echo "⚠️  Disabling NX Cloud to prevent connection timeout..."
NX_CLOUD_NO_TIMEOUTS=true \
NX_DAEMON=false \
NX_CLOUD_DISTRIBUTED_EXECUTION=false \
NX_NO_CLOUD=true \
npx nx build @physio-ai/backend --prod --verbose --skip-nx-cloud 2>&1 || {
  echo "❌ NX build failed!"
  echo ""
  echo "📋 Checking what was built..."
  ls -la dist/ 2>/dev/null || echo "No dist/ directory"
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

