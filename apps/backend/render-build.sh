#!/usr/bin/env bash
# Build script for Render deployment
set -e  # Exit on any error

echo "Starting build process..."
echo "Current directory: $(pwd)"
echo ""

echo "Installing dependencies (including devDependencies for build tools)..."
npm install --legacy-peer-deps --include=dev

echo ""
echo "Building backend with Nx (dependencies will be built automatically)..."
npx nx build @physio-ai/backend --prod

echo ""
echo "Verifying build output..."
if [ -f "dist/apps/backend/main.js" ]; then
  echo "✅ Build successful! Found: dist/apps/backend/main.js"
  ls -lh dist/apps/backend/main.js
else
  echo "❌ Build failed! Cannot find dist/apps/backend/main.js"
  echo "Searching for build output..."
  find . -name "main.js" -type f 2>/dev/null | head -10
  exit 1
fi

echo ""
echo "Running database migrations..."
node apps/backend/migrate-database.js

echo ""
echo "✅ Build complete!"

