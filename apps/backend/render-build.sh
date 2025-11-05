#!/bin/bash
set -e

echo "============================================"
echo "🚀 Building Physio AI Backend"
echo "============================================"
echo ""

echo "🔍 ENVIRONMENT DIAGNOSTICS"
echo "----------------------------------------"
echo "Current directory: $(pwd)"
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo "TypeScript version: $(npx tsc --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies (including devDependencies for build)..."
npm install --include=dev
echo "   ✅ Dependencies installed"
echo ""

echo "🔍 DEPENDENCY DIAGNOSTICS"
echo "----------------------------------------"
echo "Checking node_modules structure..."
echo "Root node_modules exists: $([ -d node_modules ] && echo 'YES' || echo 'NO')"
echo "Root node_modules/@types exists: $([ -d node_modules/@types ] && echo 'YES' || echo 'NO')"
echo ""
echo "@types packages installed:"
ls node_modules/@types/ | grep -E "(jsonwebtoken|bcryptjs)" || echo "   ⚠️  NOT FOUND"
echo ""
echo "Workspace structure:"
npm list --workspaces --depth=0 2>&1 | head -20
echo ""

echo "🔍 TYPESCRIPT CONFIG DIAGNOSTICS"
echo "----------------------------------------"
echo "libs/auth/tsconfig.lib.json baseUrl:"
grep -A 1 "baseUrl" libs/auth/tsconfig.lib.json || echo "   Not found"
echo ""
echo "TypeScript will resolve types from:"
echo "   Root: $(pwd)/node_modules/@types"
echo "   Expected: @types/jsonwebtoken, @types/bcryptjs"
echo ""

# Build shared libraries
echo "📚 Building shared libraries (with verbose output)..."
npm run build:libs 2>&1 || {
  echo ""
  echo "❌ Library build failed!"
  echo ""
  echo "🔍 FAILURE DIAGNOSTICS"
  echo "----------------------------------------"
  echo "Checking if @types packages are accessible..."
  find node_modules -name "jsonwebtoken" -type d 2>/dev/null | head -5
  find node_modules -name "@types" -type d 2>/dev/null | head -5
  echo ""
  echo "libs/auth structure:"
  ls -la libs/auth/ | head -20
  echo ""
  echo "libs/auth/node_modules exists: $([ -d libs/auth/node_modules ] && echo 'YES (BAD!)' || echo 'NO (good)')"
  exit 1
}
echo "   ✅ Libraries built"
echo ""

# Build backend
echo "🔨 Building backend..."
cd apps/backend
npm run build
cd ../..
echo "   ✅ Backend built"
echo ""

# Copy build output to expected location
echo "📦 Copying build output..."
mkdir -p dist/apps/backend
cp -r apps/backend/dist/* dist/apps/backend/
echo "   ✅ Build output copied"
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

# Optional: Generate mock data (controlled by env var)
# ⚠️  WARNING: Do NOT set GENERATE_MOCK_DATA=true in production!
# ⚠️  Mock data is for LOCAL/STAGING environments only.
# ⚠️  The script is now idempotent (skips if data exists), but it's still not recommended for production.
if [ "$GENERATE_MOCK_DATA" = "true" ]; then
  echo "🎭 Generating mock data for demo/testing..."
  echo "   ⚠️  GENERATE_MOCK_DATA is enabled"
  echo "   ⚠️  This should only be used in local/staging environments"
  node scripts/generate-mvp-mock-data.js || {
    echo "   ⚠️  Mock data generation failed (non-critical)"
  }
  echo ""
fi

echo "============================================"
echo "✅ Build complete!"
echo "============================================"
