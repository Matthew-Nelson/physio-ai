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

echo "============================================"
echo "✅ Build complete!"
echo "============================================"
