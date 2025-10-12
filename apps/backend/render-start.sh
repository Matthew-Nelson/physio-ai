#!/usr/bin/env bash
# Start script for Render deployment

echo "Starting Physio AI Backend..."
echo "Current directory: $(pwd)"
echo "Looking for main.js..."

# Find the built main.js file
if [ -f "dist/apps/backend/main.js" ]; then
  echo "Found at: dist/apps/backend/main.js"
  node dist/apps/backend/main.js
elif [ -f "../dist/apps/backend/main.js" ]; then
  echo "Found at: ../dist/apps/backend/main.js"
  node ../dist/apps/backend/main.js
elif [ -f "../../dist/apps/backend/main.js" ]; then
  echo "Found at: ../../dist/apps/backend/main.js"
  node ../../dist/apps/backend/main.js
else
  echo "ERROR: Cannot find main.js!"
  echo "Searching for it..."
  find / -name "main.js" -path "*/backend/*" 2>/dev/null | head -20
  exit 1
fi

