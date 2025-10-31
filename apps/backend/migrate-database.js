#!/usr/bin/env node
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * Safe Database Migration System with Transaction Support
 *
 * Features:
 * - Tracks applied migrations in schema_migrations table
 * - Transaction-based (rollback on failure)
 * - Checksum validation (detects file changes after application)
 * - Idempotent (safe to run multiple times)
 * - Rollback support (.rollback.sql files)
 * - Execution time tracking
 */

/**
 * Calculate SHA-256 checksum of migration file content
 */
function calculateChecksum(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Create the schema_migrations tracking table if it doesn't exist
 */
async function createMigrationsTable(client) {
  await client.query(`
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
  `);
}

/**
 * Get list of already applied migrations
 */
async function getAppliedMigrations(client) {
  const result = await client.query(
    'SELECT filename, checksum FROM schema_migrations ORDER BY filename'
  );
  return new Map(result.rows.map(row => [row.filename, row.checksum]));
}

/**
 * Validate that applied migrations haven't been modified
 */
function validateMigrationIntegrity(appliedMigrations, migrationFiles, migrationsDir) {
  const warnings = [];

  for (const [filename, storedChecksum] of appliedMigrations.entries()) {
    const filePath = path.join(migrationsDir, filename);

    // Check if migration file still exists
    if (!fs.existsSync(filePath)) {
      warnings.push(`⚠️  Migration file missing: ${filename} (was previously applied)`);
      continue;
    }

    // Check if content has changed
    const currentContent = fs.readFileSync(filePath, 'utf8');
    const currentChecksum = calculateChecksum(currentContent);

    if (currentChecksum !== storedChecksum) {
      warnings.push(
        `⚠️  Migration file modified after application: ${filename}\n` +
        `   Stored checksum:  ${storedChecksum}\n` +
        `   Current checksum: ${currentChecksum}\n` +
        `   ⚠️  This could indicate tampering or accidental modification!`
      );
    }
  }

  return warnings;
}

/**
 * Check if migration drops the schema (special handling required)
 */
function dropsSchema(sql) {
  return /DROP\s+SCHEMA.*CASCADE/i.test(sql);
}

/**
 * Apply a single migration within a transaction
 */
async function applyMigration(client, migrationFile, migrationPath) {
  const sql = fs.readFileSync(migrationPath, 'utf8');
  const checksum = calculateChecksum(sql);
  const startTime = Date.now();
  const isSchemaDropping = dropsSchema(sql);

  try {
    // Begin transaction
    await client.query('BEGIN');

    // Execute migration SQL
    await client.query(sql);

    // If migration dropped the schema, recreate tracking table
    if (isSchemaDropping) {
      await client.query(`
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
      `);
    }

    // Record in tracking table
    const executionTime = Date.now() - startTime;
    await client.query(
      `INSERT INTO schema_migrations (filename, checksum, execution_time_ms)
       VALUES ($1, $2, $3)`,
      [migrationFile, checksum, executionTime]
    );

    // Commit transaction
    await client.query('COMMIT');

    return { success: true, executionTime, droppedSchema: isSchemaDropping };
  } catch (error) {
    // Rollback on failure
    await client.query('ROLLBACK');
    throw error;
  }
}

/**
 * Rollback a migration (if .rollback.sql file exists)
 */
async function rollbackMigration(client, migrationFile, migrationsDir) {
  const rollbackFile = migrationFile.replace('.sql', '.rollback.sql');
  const rollbackPath = path.join(migrationsDir, rollbackFile);

  if (!fs.existsSync(rollbackPath)) {
    throw new Error(
      `Rollback file not found: ${rollbackFile}\n` +
      `Cannot automatically rollback this migration.`
    );
  }

  console.log(`🔄 Rolling back ${migrationFile} using ${rollbackFile}...`);

  const rollbackSql = fs.readFileSync(rollbackPath, 'utf8');
  const startTime = Date.now();

  try {
    await client.query('BEGIN');

    // Execute rollback SQL
    await client.query(rollbackSql);

    // Remove from tracking table
    await client.query(
      'DELETE FROM schema_migrations WHERE filename = $1',
      [migrationFile]
    );

    await client.query('COMMIT');

    const executionTime = Date.now() - startTime;
    console.log(`   ✅ Rollback complete (${executionTime}ms)`);

    return { success: true, executionTime };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

/**
 * Main migration function
 */
async function migrateDatabase(options = {}) {
  const { rollback = false, target = null } = options;

  console.log('============================================');
  console.log(`🗄️  ${rollback ? 'Rolling Back' : 'Running'} Database Migrations`);
  console.log('============================================');
  console.log('');

  console.log('Environment check:');
  console.log('- DATABASE_URL exists:', !!process.env.DATABASE_URL);
  console.log('- NODE_ENV:', process.env.NODE_ENV);
  console.log('');

  if (!process.env.DATABASE_URL) {
    console.log('⚠️  DATABASE_URL not set, skipping database migration');
    console.log('   This is expected if DATABASE_URL is not configured yet.');
    console.log('   The application will still deploy, but database setup will need to be done manually.');
    return;
  }

  // Configure SSL for production databases (required by Render, etc.)
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('localhost') ? false : {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');
    console.log('');

    // Create tracking table if it doesn't exist
    await createMigrationsTable(client);
    console.log('✅ Migration tracking table ready');
    console.log('');

    // Get all migration files
    const migrationsDir = path.join(__dirname, 'migrations');
    const allMigrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql') && !file.endsWith('.rollback.sql'))
      .sort(); // Alphabetical order (001_, 002_, etc.)

    console.log(`📁 Found ${allMigrationFiles.length} migration file(s)`);
    allMigrationFiles.forEach(file => {
      console.log(`   - ${file}`);
    });
    console.log('');

    // Get already applied migrations
    const appliedMigrations = await getAppliedMigrations(client);
    console.log(`📋 Already applied: ${appliedMigrations.size} migration(s)`);
    if (appliedMigrations.size > 0) {
      for (const filename of appliedMigrations.keys()) {
        console.log(`   ✓ ${filename}`);
      }
      console.log('');
    }

    // Validate integrity of applied migrations
    const warnings = validateMigrationIntegrity(
      appliedMigrations,
      allMigrationFiles,
      migrationsDir
    );

    if (warnings.length > 0) {
      console.log('⚠️  Integrity Warnings:');
      warnings.forEach(warning => console.log(warning));
      console.log('');
    }

    // Handle rollback mode
    if (rollback) {
      if (!target) {
        console.error('❌ Rollback target required. Specify --target=<migration-file>');
        process.exit(1);
      }

      await rollbackMigration(client, target, migrationsDir);
      console.log('');
      console.log('============================================');
      console.log('✅ Rollback complete!');
      console.log('============================================');
      return;
    }

    // Determine pending migrations
    const pendingMigrations = allMigrationFiles.filter(
      file => !appliedMigrations.has(file)
    );

    if (pendingMigrations.length === 0) {
      console.log('✅ No pending migrations - database is up to date!');
      console.log('');
    } else {
      console.log(`🔨 Applying ${pendingMigrations.length} pending migration(s):`);
      pendingMigrations.forEach(file => {
        console.log(`   → ${file}`);
      });
      console.log('');

      // Apply each pending migration
      let successCount = 0;
      for (const migrationFile of pendingMigrations) {
        const migrationPath = path.join(migrationsDir, migrationFile);
        console.log(`🔨 Applying ${migrationFile}...`);

        try {
          const result = await applyMigration(client, migrationFile, migrationPath);
          console.log(`   ✅ ${migrationFile} complete! (${result.executionTime}ms)`);
          if (result.droppedSchema) {
            console.log(`   ⚠️  Schema was dropped and recreated (tracking table restored)`);
          }
          console.log('');
          successCount++;
        } catch (error) {
          console.error('');
          console.error(`❌ Migration failed: ${migrationFile}`);
          console.error('');
          console.error('Error:', error.message);
          console.error('');
          console.error('⚠️  Transaction rolled back - database is in consistent state');
          console.error('⚠️  Fix the migration file and try again');
          console.error('');

          if (error.stack) {
            console.error('Stack trace:');
            console.error(error.stack);
          }

          throw error;
        }
      }

      console.log(`✅ Successfully applied ${successCount} migration(s)!`);
      console.log('');
    }

    // Show database statistics
    const tableCountResult = await client.query(`
      SELECT COUNT(*) as table_count
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    `);
    console.log(`📊 Tables in database: ${tableCountResult.rows[0].table_count}`);

    const tablesResult = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    console.log('   Tables:');
    tablesResult.rows.forEach(row => {
      console.log(`      - ${row.table_name}`);
    });
    console.log('');

    // Show migration history
    const historyResult = await client.query(`
      SELECT filename, applied_at, execution_time_ms
      FROM schema_migrations
      ORDER BY applied_at DESC
      LIMIT 5
    `);

    if (historyResult.rows.length > 0) {
      console.log('📜 Recent migrations:');
      historyResult.rows.forEach(row => {
        const appliedAt = new Date(row.applied_at).toISOString().split('T')[0];
        console.log(`   ${appliedAt} - ${row.filename} (${row.execution_time_ms}ms)`);
      });
      console.log('');
    }

    console.log('============================================');
    console.log('✅ Database migration complete!');
    console.log('============================================');

  } catch (error) {
    console.error('');
    console.error('❌ Database migration failed!');
    console.error('');
    console.error('Error:', error.message);
    console.error('');
    if (error.stack) {
      console.error('Stack trace:');
      console.error(error.stack);
    }
    throw error;
  } finally {
    await client.end();
  }
}

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    rollback: false,
    target: null
  };

  args.forEach(arg => {
    if (arg === '--rollback') {
      options.rollback = true;
    } else if (arg.startsWith('--target=')) {
      options.target = arg.split('=')[1];
    }
  });

  return options;
}

// Run if called directly
if (require.main === module) {
  const options = parseArgs();

  migrateDatabase(options)
    .then(() => {
      console.log('');
      console.log('✅ Migration script completed successfully');
      process.exit(0);
    })
    .catch(error => {
      console.error('');
      console.error('❌ Migration script failed');
      process.exit(1);
    });
}

module.exports = { migrateDatabase };
