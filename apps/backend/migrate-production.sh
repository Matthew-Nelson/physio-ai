#!/bin/bash

# Production Database Migration Script
# Usage: ./migrate-production.sh

echo "🔄 Running production database migration..."

# Check if DATABASE_URL is set (you'll set this from Render dashboard)
if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL environment variable is not set"
    echo ""
    echo "Please set it with your Render database URL:"
    echo "export DATABASE_URL='postgresql://user:password@host:port/database'"
    echo ""
    echo "Or get it from Render Dashboard → PostgreSQL → Info → External Database URL"
    exit 1
fi

# Run the migration
psql "$DATABASE_URL" -f apps/backend/src/database/migration-add-camera-columns.sql

if [ $? -eq 0 ]; then
    echo "✅ Migration completed successfully!"
else
    echo "❌ Migration failed. Check the error above."
    exit 1
fi

