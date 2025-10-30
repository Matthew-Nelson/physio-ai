#!/bin/bash
# Setup Test Database Script
# Creates test database and runs migrations

set -e # Exit on error

echo "🧪 Setting up test database..."
echo ""

# Database configuration
DB_USER="matthewnelson"
DB_HOST="localhost"
DB_PORT="5432"
TEST_DB_NAME="physio_ai_test"
MAIN_DB_NAME="physio_ai_hipaa"

# Check if PostgreSQL is running
if ! pg_isready -h $DB_HOST -p $DB_PORT > /dev/null 2>&1; then
  echo "❌ PostgreSQL is not running on $DB_HOST:$DB_PORT"
  echo "   Start PostgreSQL and try again"
  exit 1
fi

echo "✅ PostgreSQL is running"
echo ""

# Drop existing test database (if exists)
echo "🗑️  Dropping existing test database (if exists)..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "DROP DATABASE IF EXISTS $TEST_DB_NAME;" 2>/dev/null || true

# Create test database
echo "📦 Creating test database: $TEST_DB_NAME..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d postgres -c "CREATE DATABASE $TEST_DB_NAME;"

echo "✅ Test database created"
echo ""

# Run migrations on test database
echo "🔨 Running migrations on test database..."
cd "$(dirname "$0")/.." # Go to backend directory
DATABASE_URL="postgresql://$DB_USER@$DB_HOST:$DB_PORT/$TEST_DB_NAME" node migrate-database.js

echo ""
echo "============================================"
echo "✅ Test database setup complete!"
echo "============================================"
echo ""
echo "Test database: $TEST_DB_NAME"
echo "Connection string: postgresql://$DB_USER@$DB_HOST:$DB_PORT/$TEST_DB_NAME"
echo ""
echo "You can now run tests:"
echo "  npm test --workspace=@physio-ai/backend"
echo ""
