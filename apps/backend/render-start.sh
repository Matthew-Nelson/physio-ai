#!/usr/bin/env bash
# Start script for Render deployment
set -e  # Exit on any error

echo "Starting Physio AI Backend..."
echo "Current directory: $(pwd)"
echo ""

# Render should run this from the project root where dist/ was created
if [ -f "dist/apps/backend/main.js" ]; then
  echo "✅ Starting backend from: dist/apps/backend/main.js"
  node dist/apps/backend/main.js
else
  echo "❌ ERROR: Cannot find dist/apps/backend/main.js"
  echo ""
  echo "Current directory contents:"
  ls -la
  echo ""
  echo "Looking for dist folder..."
  find . -name "dist" -type d 2>/dev/null | head -5
  echo ""
  echo "Looking for main.js..."
  find . -name "main.js" 2>/dev/null | head -10
  exit 1
fi

