#!/usr/bin/env bash
# Start script for Render deployment
set -e  # Exit on any error

echo "Starting Physio AI Backend..."
echo "Current directory: $(pwd)"
echo ""

# Webpack outputs to dist/apps/backend/main.js
if [ -f "dist/apps/backend/main.js" ]; then
  echo "✅ Starting backend from: dist/apps/backend/main.js"
  node dist/apps/backend/main.js
else
  echo "❌ ERROR: Cannot find dist/apps/backend/main.js"
  echo ""
  echo "Current directory contents:"
  ls -la dist/apps/backend/ 2>/dev/null || echo "No dist/apps/backend directory"
  echo ""
  echo "Looking for main.js..."
  find . -name "main.js" -type f 2>/dev/null | head -10
  exit 1
fi

