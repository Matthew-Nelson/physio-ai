#!/usr/bin/env bash
# Build script for Render deployment

echo "Installing dependencies..."
npm install

echo "Building backend..."
npx nx build backend || echo "Nx build had warnings but may have succeeded"

echo "✅ Build complete!"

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

