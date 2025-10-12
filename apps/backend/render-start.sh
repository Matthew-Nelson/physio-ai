#!/usr/bin/env bash
# Start script for Render deployment
set -e  # Exit on any error

echo "Starting Physio AI Backend..."
echo "Current directory: $(pwd)"
echo ""

# Webpack outputs to apps/backend/dist/main.js (not dist/apps/backend/)
if [ -f "apps/backend/dist/main.js" ]; then
  echo "✅ Starting backend from: apps/backend/dist/main.js"
  node apps/backend/dist/main.js
else
  echo "❌ ERROR: Cannot find apps/backend/dist/main.js"
  echo ""
  echo "Current directory contents:"
  ls -la apps/backend/ 2>/dev/null || echo "No apps/backend directory"
  echo ""
  echo "Looking for main.js..."
  find . -name "main.js" -type f 2>/dev/null | head -10
  exit 1
fi

