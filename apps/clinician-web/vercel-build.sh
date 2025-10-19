#!/bin/bash
set -e  # Exit on any error

echo "============================================"
echo "🚀 Custom Vercel Build (NX Bypass)"
echo "============================================"
echo ""

# Unset any NX Cloud tokens that might exist
unset NX_CLOUD_ACCESS_TOKEN

# Force disable NX Cloud
export NX_CLOUD_DISABLED=true
export NX_NO_CLOUD=true
export NX_DAEMON=false
export CI=true

echo "📦 Building library dependencies manually..."
echo ""

# Save current directory (should be repo root on Vercel)
REPO_ROOT=$(pwd)
echo "   Working from: $REPO_ROOT"
echo ""

# Build @physio-ai/types
echo "   1/5 Building @physio-ai/types..."
cd "$REPO_ROOT/libs/types" && npx tsc --build tsconfig.lib.json || exit 1
echo "      ✅ @physio-ai/types built"

# Build @physio-ai/utils
echo "   2/5 Building @physio-ai/utils..."
cd "$REPO_ROOT/libs/utils" && npx tsc --build tsconfig.lib.json || exit 1
echo "      ✅ @physio-ai/utils built"

# Build @physio-ai/sample-lib
echo "   3/5 Building @physio-ai/sample-lib..."
cd "$REPO_ROOT/libs/sample-lib" && npx tsc --build tsconfig.lib.json || exit 1
echo "      ✅ @physio-ai/sample-lib built"

# Build @physio-ai/ml
echo "   4/5 Building @physio-ai/ml..."
cd "$REPO_ROOT/libs/ml" && npx tsc --build tsconfig.lib.json || exit 1
echo "      ✅ @physio-ai/ml built"

# Build @physio-ai/ui
echo "   5/5 Building @physio-ai/ui..."
cd "$REPO_ROOT/libs/ui" && npx tsc --build tsconfig.lib.json || exit 1
echo "      ✅ @physio-ai/ui built"

echo ""
echo "✅ All library dependencies built!"
echo ""

# Build clinician-web with Next.js directly (no NX)
echo "🔨 Building clinician-web with Next.js..."
cd "$REPO_ROOT/apps/clinician-web" || exit 1

# Backup NX config and use vanilla config
echo "   Switching to NX-free Next.js config"
mv next.config.js next.config.nx.backup
cp next.config.vercel.js next.config.js

# Use Next.js CLI directly with vanilla config
echo "   Running: npx next build (NO NX PLUGINS)"
npx next build || {
  echo "❌ Next.js build failed"
  # Restore original config
  mv next.config.nx.backup next.config.js
  exit 1
}

# Restore original config for local development
mv next.config.nx.backup next.config.js

echo ""
echo "✅ Next.js build complete!"
echo ""

# Copy build to expected location for Vercel
echo "📦 Preparing build output..."
cd "$REPO_ROOT"

# Vercel expects the output in dist/apps/clinician-web
mkdir -p dist/apps/clinician-web

# Copy Next.js build output
cp -r apps/clinician-web/.next dist/apps/clinician-web/.next
cp -r apps/clinician-web/public dist/apps/clinician-web/public
cp apps/clinician-web/package.json dist/apps/clinician-web/package.json
cp apps/clinician-web/next.config.js dist/apps/clinician-web/next.config.js

echo "✅ Build output prepared!"
echo ""
echo "============================================"
echo "✅ Build complete!"
echo "============================================"

