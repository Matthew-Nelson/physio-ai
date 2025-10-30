/**
 * Global Test Setup
 * Runs before all tests
 */

import { Client } from 'pg';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Override DATABASE_URL to use test database
process.env.DATABASE_URL = process.env.DATABASE_URL?.replace(
  'physio_ai_hipaa',
  'physio_ai_test'
) || 'postgresql://matthewnelson@localhost:5432/physio_ai_test';

// Global test database client
let testClient: Client | null = null;

/**
 * Setup test database
 * Connects to test database (migrations should be run manually before tests)
 */
export async function setupTestDatabase(): Promise<Client> {
  if (testClient) {
    return testClient;
  }

  testClient = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await testClient.connect();
    console.log('✅ Connected to test database:', process.env.DATABASE_URL?.split('@')[1]);

    // Verify schema_migrations table exists (indicates migrations have been run)
    const result = await testClient.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'schema_migrations'
      );
    `);

    if (!result.rows[0].exists) {
      throw new Error(
        'Test database not initialized. Run migrations first:\n' +
        'DATABASE_URL="postgresql://matthewnelson@localhost:5432/physio_ai_test" node apps/backend/migrate-database.js'
      );
    }

    console.log('✅ Test database schema verified');
    return testClient;
  } catch (error) {
    console.error('❌ Failed to setup test database:', error);
    if (testClient) {
      await testClient.end();
      testClient = null;
    }
    throw error;
  }
}

/**
 * Clean all data from test database (preserves schema)
 */
export async function cleanDatabase(client?: Client): Promise<void> {
  const dbClient = client || testClient;
  if (!dbClient) {
    throw new Error('Test database not initialized');
  }

  try {
    // Disable triggers temporarily to avoid audit log creation during cleanup
    await dbClient.query('SET session_replication_role = replica');

    // Delete in correct order (children first, then parents)
    await dbClient.query('DELETE FROM audit_logs');
    await dbClient.query('DELETE FROM exercise_sessions');
    await dbClient.query('DELETE FROM prescribed_exercises');
    await dbClient.query('DELETE FROM exercise_prescriptions');
    await dbClient.query('DELETE FROM exercises WHERE organization_id IS NOT NULL'); // Keep shared exercises
    await dbClient.query('DELETE FROM rom_keyframes');
    await dbClient.query('DELETE FROM rom_sessions');
    await dbClient.query('DELETE FROM appointments');
    await dbClient.query('DELETE FROM cases');
    await dbClient.query('DELETE FROM patients');
    await dbClient.query('DELETE FROM user_sessions');
    await dbClient.query('DELETE FROM users WHERE id != \'00000000-0000-0000-0000-000000000000\''); // Keep system user
    await dbClient.query('DELETE FROM organizations WHERE id != \'00000000-0000-0000-0000-000000000000\''); // Keep system org

    // Re-enable triggers
    await dbClient.query('SET session_replication_role = DEFAULT');

    // Don't delete schema_migrations (tracking table)
  } catch (error) {
    console.error('❌ Failed to clean database:', error);
    // Make sure to re-enable triggers even on error
    await dbClient.query('SET session_replication_role = DEFAULT');
    throw error;
  }
}

/**
 * Teardown test database
 * Closes connection
 */
export async function teardownTestDatabase(): Promise<void> {
  if (testClient) {
    await testClient.end();
    testClient = null;
    console.log('✅ Test database connection closed');
  }
}

/**
 * Get test database client
 */
export function getTestClient(): Client {
  if (!testClient) {
    throw new Error('Test database not initialized. Call setupTestDatabase() first.');
  }
  return testClient;
}

// Global setup/teardown hooks
beforeAll(async () => {
  await setupTestDatabase();
}, 30000);

afterEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await teardownTestDatabase();
});
