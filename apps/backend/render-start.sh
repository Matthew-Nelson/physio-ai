#!/usr/bin/env bash
# Start script for Render deployment

echo "Starting Physio AI Backend..."

# Nx builds to dist/apps/backend/ (not apps/backend/dist/)
node dist/apps/backend/main.js

