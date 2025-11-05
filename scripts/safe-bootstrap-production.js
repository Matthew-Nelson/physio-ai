#!/usr/bin/env node
/**
 * Safely Bootstrap Production Migration Tracking
 *
 * PURPOSE: Initialize schema_migrations table on production database
 *          that was created without migration tracking.
 *
 * SAFETY FEATURES:
 * - Dry-run mode by default (--execute flag required for real changes)
 * - Validates database state before making changes
 * - Uses transactions (rollback on any error)
 * - Generates correct checksums from migration files
 * - Detects if bootstrap already completed
 */

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function calculateChecksum(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

async function bootstrapProduction(options = {}) {
  const { dryRun = true, targetDatabase = process.env.DATABASE_URL } = options;

  console.log('============================================');
  console.log('🔐 Production Migration Bootstrap Tool');
  console.log('============================================');
  console.log('');
  console.log('Mode:', dryRun ? '🔍 DRY RUN (no changes)' : '✏️  EXECUTE (will modify database)');
  console.log('');

  if (!targetDatabase) {
    console.error('❌ DATABASE_URL not set!');
    console.error('   Usage: DATABASE_URL="postgresql://..." node scripts/safe-bootstrap-production.js');
    process.exit(1);
  }

  // Redact password for logging
  const redactedUrl = targetDatabase.replace(/:[^:@]+@/, ':****@');
  console.log('Target database:', redactedUrl);
  console.log('');

  // Configure SSL for production databases (required by Render, etc.)
  const client = new Client({
    connectionString: targetDatabase,
    ssl: targetDatabase.includes('localhost') ? false : {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');
    console.log('');

    // Step 1: Check if bootstrap already completed
    console.log('📋 Step 1: Checking if schema_migrations table exists...');
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'schema_migrations'
      );
    `);

    const tableExists = tableCheck.rows[0].exists;

    if (tableExists) {
      console.log('   ⚠️  schema_migrations table already exists!');

      const countResult = await client.query('SELECT COUNT(*) as count FROM schema_migrations');
      const migrationCount = parseInt(countResult.rows[0].count);

      console.log(`   📊 Found ${migrationCount} migration(s) already tracked`);

      if (migrationCount > 0) {
        console.log('');
        console.log('✅ Bootstrap appears to be already completed!');
        console.log('');
        console.log('Current migration status:');
        const existing = await client.query(`
          SELECT filename, applied_at, LEFT(checksum, 8) || '...' as checksum_preview
          FROM schema_migrations
          ORDER BY applied_at
        `);
        existing.rows.forEach(row => {
          console.log(`   ✓ ${row.filename} (${row.checksum_preview})`);
        });
        console.log('');
        console.log('ℹ️  If you need to re-bootstrap, manually drop the schema_migrations table first.');
        process.exit(0);
      } else {
        console.log('   ℹ️  Table exists but is empty - will populate it');
      }
    } else {
      console.log('   ℹ️  schema_migrations table does not exist - will create it');
    }
    console.log('');

    // Step 2: Validate database state
    console.log('📋 Step 2: Validating database state...');
    const tables = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    const tableNames = tables.rows.map(r => r.table_name);
    console.log(`   Found ${tableNames.length} tables:`);
    tableNames.forEach(name => console.log(`      - ${name}`));
    console.log('');

    // Expected tables from migrations 001-005
    const expectedTables = [
      'organizations', 'users', 'patients', 'cases', 'rom_sessions',
      'rom_keyframes', 'exercises', 'exercise_prescriptions',
      'prescribed_exercises', 'exercise_sessions', 'appointments', 'audit_logs'
    ];

    const missingTables = expectedTables.filter(t => !tableNames.includes(t));
    if (missingTables.length > 0) {
      console.log('   ⚠️  WARNING: Some expected tables are missing:');
      missingTables.forEach(t => console.log(`      - ${t}`));
      console.log('');
      console.log('   This may indicate migrations were not fully applied.');
      console.log('   Bootstrap will continue, but you may need to run actual migrations after.');
      console.log('');
    } else {
      console.log('   ✅ All expected tables present');
      console.log('');
    }

    // Step 3: Load migration files and calculate checksums
    console.log('📋 Step 3: Loading migration files...');
    const migrationsDir = path.join(__dirname, '..', 'apps', 'backend', 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql') && !file.endsWith('.rollback.sql'))
      .sort();

    console.log(`   Found ${migrationFiles.length} migration file(s):`);

    const migrations = migrationFiles.map(file => {
      const filePath = path.join(migrationsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const checksum = calculateChecksum(content);
      console.log(`      - ${file}`);
      console.log(`        Checksum: ${checksum.substring(0, 16)}...`);
      return { filename: file, checksum };
    });
    console.log('');

    // Step 4: Generate bootstrap SQL
    console.log('📋 Step 4: Preparing bootstrap SQL...');
    const bootstrapSQL = `
      -- Create tracking table
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        checksum VARCHAR(64) NOT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        execution_time_ms INTEGER NOT NULL,
        applied_by VARCHAR(255) DEFAULT 'system'
      );

      CREATE INDEX IF NOT EXISTS idx_schema_migrations_filename ON schema_migrations(filename);
      CREATE INDEX IF NOT EXISTS idx_schema_migrations_applied_at ON schema_migrations(applied_at DESC);

      -- Mark migrations as applied
      INSERT INTO schema_migrations (filename, checksum, applied_at, execution_time_ms, applied_by)
      VALUES
        ${migrations.map((m, i) =>
          `('${m.filename}', '${m.checksum}', NOW() - INTERVAL '${migrations.length - i} hours', 10, 'bootstrap')`
        ).join(',\n        ')}
      ON CONFLICT (filename) DO NOTHING;
    `;

    console.log('   ✅ Bootstrap SQL prepared');
    console.log('');

    // Step 5: Execute or display
    if (dryRun) {
      console.log('============================================');
      console.log('🔍 DRY RUN - No changes made');
      console.log('============================================');
      console.log('');
      console.log('The following SQL would be executed:');
      console.log('--------------------------------------------');
      console.log(bootstrapSQL);
      console.log('--------------------------------------------');
      console.log('');
      console.log('To apply these changes, run:');
      console.log('  DATABASE_URL="..." node scripts/safe-bootstrap-production.js --execute');
      console.log('');
    } else {
      console.log('============================================');
      console.log('✏️  EXECUTING Bootstrap (3 second countdown)');
      console.log('============================================');
      console.log('');
      console.log('⚠️  This will modify the database!');
      console.log('   Press Ctrl+C to cancel...');
      console.log('');

      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log('   3...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log('   2...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log('   1...');
      console.log('');

      await client.query('BEGIN');
      try {
        await client.query(bootstrapSQL);
        await client.query('COMMIT');

        console.log('✅ Bootstrap completed successfully!');
        console.log('');

        // Verify
        const verify = await client.query(`
          SELECT filename, applied_at, applied_by, LEFT(checksum, 8) || '...' as checksum_preview
          FROM schema_migrations
          ORDER BY applied_at
        `);

        console.log('📊 Verified migration tracking:');
        verify.rows.forEach(row => {
          console.log(`   ✓ ${row.filename}`);
          console.log(`     Applied: ${row.applied_at.toISOString()}`);
          console.log(`     By: ${row.applied_by}`);
          console.log(`     Checksum: ${row.checksum_preview}`);
        });
        console.log('');
        console.log('🎉 Your production database is now protected from re-running destructive migrations!');
        console.log('');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }

  } catch (error) {
    console.error('');
    console.error('❌ Bootstrap failed!');
    console.error('');
    console.error('Error:', error.message);
    if (error.stack) {
      console.error('');
      console.error('Stack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
  dryRun: !args.includes('--execute'),
  targetDatabase: process.env.DATABASE_URL
};

bootstrapProduction(options);
