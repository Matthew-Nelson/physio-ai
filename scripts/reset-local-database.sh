#!/bin/bash
# Reset Local Database and Generate Test Data
#
# DANGER: This will DELETE ALL LOCAL DATA
# Only use on LOCAL development database!

set -e

echo "============================================"
echo "🗄️  Local Database Reset"
echo "============================================"
echo ""

# Safety check: Ensure we're not targeting production
if [[ "$DATABASE_URL" == *"render.com"* ]] || [[ "$DATABASE_URL" == *"prod"* ]]; then
  echo "❌ SAFETY CHECK FAILED!"
  echo "   DATABASE_URL appears to point to production!"
  echo "   This script is for LOCAL development only."
  echo ""
  echo "   Current DATABASE_URL: $DATABASE_URL"
  exit 1
fi

if [ -z "$DATABASE_URL" ]; then
  echo "❌ DATABASE_URL not set!"
  echo ""
  echo "Usage:"
  echo "  DATABASE_URL=\"postgresql://user@localhost:5432/physio_ai\" bash scripts/reset-local-database.sh"
  echo ""
  echo "Or set in your shell:"
  echo "  export DATABASE_URL=\"postgresql://user@localhost:5432/physio_ai\""
  echo "  bash scripts/reset-local-database.sh"
  exit 1
fi

echo "Target database: $DATABASE_URL"
echo ""
echo "⚠️  WARNING: This will:"
echo "   1. Drop the entire public schema (all data deleted)"
echo "   2. Re-run all migrations from scratch"
echo "   3. Generate fresh mock data"
echo ""
read -p "Are you sure? Type 'yes' to continue: " -r
echo ""

if [[ ! $REPLY =~ ^yes$ ]]; then
  echo "Aborted."
  exit 0
fi

# Step 1: Drop and recreate schema
echo "Step 1/3: Resetting database schema..."
psql "$DATABASE_URL" <<SQL
  DROP SCHEMA IF EXISTS public CASCADE;
  CREATE SCHEMA public;
  GRANT ALL ON SCHEMA public TO postgres;
  GRANT ALL ON SCHEMA public TO public;
SQL
echo "   ✅ Schema reset complete"
echo ""

# Step 2: Run migrations
echo "Step 2/3: Running migrations..."
node apps/backend/migrate-database.js
echo ""

# Step 3: Generate mock data
echo "Step 3/3: Generating mock data..."
node scripts/generate-mvp-mock-data.js
echo ""

echo "============================================"
echo "✅ Local database reset complete!"
echo "============================================"
echo ""
echo "Demo credentials are available - check the output above"
echo ""
