#!/bin/bash
# Check migration status on any database
# Usage: DATABASE_URL="postgresql://..." bash scripts/check-migration-status.sh

if [ -z "$DATABASE_URL" ]; then
  echo "❌ DATABASE_URL not set!"
  echo "Usage: DATABASE_URL=\"postgresql://...\" bash $0"
  exit 1
fi

echo "============================================"
echo "🔍 Checking Migration Status"
echo "============================================"
echo ""

psql "$DATABASE_URL" -c "
  SELECT
    filename,
    applied_at,
    execution_time_ms,
    LEFT(checksum, 8) || '...' as checksum_preview
  FROM schema_migrations
  ORDER BY applied_at DESC;
" || echo "⚠️  schema_migrations table doesn't exist yet"

echo ""
echo "📊 Database Tables:"
psql "$DATABASE_URL" -c "
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  ORDER BY table_name;
"
