#!/usr/bin/env node
const { Client } = require('pg');
const fs = require('fs');

async function migrateDatabase() {
  console.log('Environment check:');
  console.log('- DATABASE_URL exists:', !!process.env.DATABASE_URL);
  console.log('- NODE_ENV:', process.env.NODE_ENV);

  if (!process.env.DATABASE_URL) {
    console.log('⚠️ DATABASE_URL not set, skipping database migration');
    console.log('Available env vars:', Object.keys(process.env).filter(key => key.includes('DATABASE') || key.includes('DB')));
    console.log('This is expected if DATABASE_URL is not configured in Render yet.');
    console.log('The application will still deploy, but database setup will need to be done manually.');
    return;
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Check if tables exist
    const tablesResult = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN ('users', 'organizations', 'patients')
    `);

    const existingTables = tablesResult.rows.map(row => row.table_name);
    console.log(`Found existing tables: ${existingTables.join(', ')}`);

    if (existingTables.length > 0) {
      console.log('⚠️ Database already has tables. Running incremental migrations...');

      // Check if user_sessions table exists
      const sessionsTableResult = await client.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'user_sessions'
      `);

      if (sessionsTableResult.rows.length === 0) {
        console.log('Adding user_sessions table...');
        const migrationFile = fs.readFileSync('./apps/backend/src/database/migration-add-user-sessions.sql', 'utf8');
        await client.query(migrationFile);
        console.log('✅ user_sessions table added successfully');
      } else {
        console.log('✅ user_sessions table already exists');

        // Check if token columns need to be fixed (VARCHAR(500) -> TEXT)
        const columnCheckResult = await client.query(`
          SELECT column_name, data_type, character_maximum_length
          FROM information_schema.columns
          WHERE table_name = 'user_sessions'
          AND column_name IN ('token', 'refresh_token')
          AND data_type = 'character varying'
          AND character_maximum_length = 500
        `);

        if (columnCheckResult.rows.length > 0) {
          console.log('Fixing token column types (VARCHAR(500) -> TEXT)...');
          const fixMigrationFile = fs.readFileSync('./apps/backend/src/database/migration-fix-token-columns.sql', 'utf8');
          await client.query(fixMigrationFile);
          console.log('✅ Token column types fixed');
        } else {
          console.log('✅ Token columns are already TEXT');
        }
      }

      // Check if feature gating tables exist
      const featureGatingTablesResult = await client.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name IN ('organization_subscriptions', 'role_feature_permissions', 'user_feature_overrides', 'organization_onboarding')
      `);

      if (featureGatingTablesResult.rows.length === 0) {
        console.log('Adding feature gating tables...');
        const featureGatingMigrationFile = fs.readFileSync('./apps/backend/src/database/migration-add-feature-gating.sql', 'utf8');
        await client.query(featureGatingMigrationFile);
        console.log('✅ Feature gating tables added successfully');
      } else {
        console.log('✅ Feature gating tables already exist');
      }

      return;
    }

    // Apply schema for fresh database
    console.log('Applying HIPAA-compliant schema...');
    const schemaFile = fs.readFileSync('./apps/backend/src/database/schema-production.sql', 'utf8');
    await client.query(schemaFile);

    console.log('✅ Database schema applied successfully');

  } catch (error) {
    console.error('❌ Database migration failed:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

migrateDatabase().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});
