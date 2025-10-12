#!/usr/bin/env bash
# Build script for Render deployment

set -e  # Exit on error

echo "Installing dependencies..."
npm install

echo "Building backend..."
npx nx build backend

echo "Checking build output..."
if [ -f "dist/apps/backend/main.js" ]; then
  echo "✅ Build successful: dist/apps/backend/main.js"
elif [ -f "apps/backend/dist/main.js" ]; then
  echo "✅ Build successful: apps/backend/dist/main.js"
else
  echo "❌ Build output not found!"
  echo "Searching for built files..."
  find . -name "main.js" -type f 2>/dev/null || echo "No main.js found"
  exit 1
fi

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

echo "✅ Build complete!"

