#!/usr/bin/env bash
# Build script for Render deployment
set -e  # Exit on any error

echo "Starting build process..."
echo "Current directory: $(pwd)"
echo ""

echo "Installing dependencies (including devDependencies for build tools)..."
npm install --legacy-peer-deps --include=dev

echo ""
echo "Building dependencies explicitly first..."
# Disable Nx Cloud for Render deployment to prevent hanging
export NX_CLOUD_DISTRIBUTED_EXECUTION=false
export NX_CLOUD_DISTRIBUTED_EXECUTION_AGENT_COUNT=0
npx nx build @physio-ai/auth --prod --skip-nx-cache
npx nx build @physio-ai/types --prod --skip-nx-cache
npx nx build @physio-ai/utils --prod --skip-nx-cache
npx nx build @physio-ai/ml --prod --skip-nx-cache

echo ""
echo "Building backend..."
npx nx build @physio-ai/backend --prod --skip-nx-cache --verbose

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

