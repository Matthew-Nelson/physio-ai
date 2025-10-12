#!/usr/bin/env bash
# Start script for Render deployment

echo "Starting Physio AI Backend..."

# Find the built file - Nx might place it in different locations
if [ -f "dist/apps/backend/main.js" ]; then
  echo "Found build at dist/apps/backend/main.js"
  node dist/apps/backend/main.js
elif [ -f "apps/backend/dist/main.js" ]; then
  echo "Found build at apps/backend/dist/main.js"
  node apps/backend/dist/main.js
else
  echo "Error: Cannot find built main.js"
  echo "Searching for main.js..."
  find . -name "main.js" -type f
  exit 1
fi

