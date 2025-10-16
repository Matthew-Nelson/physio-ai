#!/usr/bin/env bash
# Build script for Render deployment
set -e  # Exit on any error

echo "Starting build process..."
echo "Current directory: $(pwd)"
echo ""

echo "Installing dependencies (including devDependencies for build tools)..."
npm ci --legacy-peer-deps --include=dev

echo ""
echo "Building backend with Nx..."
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
# Database URL is provided by Render as environment variable
node -e "
const { exec } = require('child_process');
const fs = require('fs');

if (process.env.DATABASE_URL) {
  console.log('Running schema setup...');
  const schemaFile = fs.readFileSync('./apps/backend/src/database/schema-production.sql', 'utf8');

  // We'll use the pg client to run the schema
  const { Client } = require('pg');
  const client = new Client({ connectionString: process.env.DATABASE_URL });

  client.connect()
    .then(() => client.query(schemaFile))
    .then(() => {
      console.log('✅ Database schema created');
      return client.end();
    })
    .catch(err => {
      console.error('❌ Database setup failed:', err);
      process.exit(1);
    });
} else {
  console.log('⚠️ DATABASE_URL not set, skipping database setup');
}
"

echo ""
echo "✅ Build complete!"

