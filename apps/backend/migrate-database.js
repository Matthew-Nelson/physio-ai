#!/usr/bin/env node
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function migrateDatabase() {
  console.log('============================================');
  console.log('🗄️  Running MVP Database Migration');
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

  const client = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await client.connect();
    console.log('✅ Connected to database');
    console.log('');

    // Get all migration files in order
    const migrationsDir = path.join(__dirname, 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort(); // Alphabetical order (001_, 002_, etc.)

    console.log(`📁 Found ${migrationFiles.length} migration file(s)`);
    migrationFiles.forEach(file => {
      console.log(`   - ${file}`);
    });
    console.log('');

    // Execute each migration in order
    for (const migrationFile of migrationFiles) {
      const migrationPath = path.join(migrationsDir, migrationFile);
      console.log(`🔨 Applying ${migrationFile}...`);

      const sql = fs.readFileSync(migrationPath, 'utf8');
      await client.query(sql);

      console.log(`   ✅ ${migrationFile} complete!`);
      console.log('');
    }

    console.log('✅ All migrations complete!');
    console.log('');

    // Show table count
    const result = await client.query(`
      SELECT COUNT(*) as table_count
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    `);
    console.log(`📊 Tables created: ${result.rows[0].table_count}`);

    // List tables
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

    console.log('============================================');
    console.log('✅ Database ready for MVP!');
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

// Run if called directly
if (require.main === module) {
  migrateDatabase()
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
