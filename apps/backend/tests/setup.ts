/**
 * Global Test Setup
 * Runs before all tests
 */

import { Client } from 'pg';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Override DATABASE_URL to use test database
// Check if DATABASE_URL already points to test database (avoid double replacement in CI)
if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('physio_ai_test')) {
  // Local environment: Replace 'physio_ai' with 'physio_ai_test'
  process.env.DATABASE_URL = process.env.DATABASE_URL.replace('physio_ai', 'physio_ai_test');
} else if (!process.env.DATABASE_URL) {
  // No DATABASE_URL set: Use default test database
  process.env.DATABASE_URL = 'postgresql://matthewnelson@localhost:5432/physio_ai_test';
}
// else: DATABASE_URL already points to physio_ai_test (CI environment) - use as-is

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
    console.log('   Full connection string (masked):', process.env.DATABASE_URL?.replace(/\/\/[^:]+:[^@]+@/, '//****:****@'));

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

    // FHIR baseline tables (Migration 006) - delete junction tables and children first
    await dbClient.query('DELETE FROM care_plan_goals');
    await dbClient.query('DELETE FROM care_plan_conditions');
    await dbClient.query('DELETE FROM care_team_members');
    await dbClient.query('DELETE FROM media_attachments'); // Replaces rom_keyframes
    await dbClient.query('DELETE FROM functional_assessments');
    await dbClient.query('DELETE FROM care_plans');
    await dbClient.query('DELETE FROM care_teams');
    await dbClient.query('DELETE FROM observations'); // Replaces rom_sessions
    await dbClient.query('DELETE FROM goals');
    await dbClient.query('DELETE FROM coverage');
    await dbClient.query('DELETE FROM medications');
    await dbClient.query('DELETE FROM allergy_intolerances');
    await dbClient.query('DELETE FROM conditions');
    await dbClient.query('DELETE FROM encounters');

    // Exercise and prescription tables
    await dbClient.query('DELETE FROM exercise_logs');
    await dbClient.query('DELETE FROM prescribed_exercises');
    await dbClient.query('DELETE FROM exercise_prescriptions');
    await dbClient.query('DELETE FROM exercises'); // Delete all exercises (org-specific and shared)

    // ROM tables (DROPPED in Migration 006 - kept commented for reference)
    // await dbClient.query('DELETE FROM rom_keyframes');
    // await dbClient.query('DELETE FROM rom_sessions');

    // Core clinical tables (delete children first)
    await dbClient.query('DELETE FROM encounters');
    await dbClient.query('DELETE FROM appointments');
    await dbClient.query('DELETE FROM cases');
    await dbClient.query('DELETE FROM patients');

    // Auth and organization tables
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

/**
 * Seed helper functions for tests
 */

// System UUID constant for test data
const SYSTEM_UUID = '12000000-1200-1200-1200-120000000000';

export async function seedOrganization(org: any): Promise<any> {
  const client = getTestClient();
  const result = await client.query(
    `INSERT INTO organizations (id, name, type, email, phone, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
     RETURNING *`,
    [
      org.id,
      org.name || 'Test Organization',
      org.type || 'SMALL_CLINIC',
      org.email || 'test@example.com',
      org.phone || '+1234567890',
      org.hipaa_privacy_rule_agreed !== undefined ? org.hipaa_privacy_rule_agreed : true,
      org.hipaa_security_rule_compliant !== undefined ? org.hipaa_security_rule_compliant : true,
      org.baa_signed !== undefined ? org.baa_signed : true
    ]
  );
  return result.rows[0];
}

export async function seedUser(user: any): Promise<any> {
  const client = getTestClient();
  const result = await client.query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [
      user.id,
      user.email,
      user.password_hash || '$2a$10$hashedpassword', // Default bcrypt hash
      user.first_name || user.name?.split(' ')[0] || 'Test',
      user.last_name || user.name?.split(' ').slice(1).join(' ') || 'User',
      user.role || 'CLINICIAN',
      user.organization_id,
      user.is_active !== undefined ? user.is_active : true
    ]
  );
  return result.rows[0];
}

export async function seedPatient(patient: any): Promise<any> {
  const client = getTestClient();
  const result = await client.query(
    `INSERT INTO patients (id, organization_id, first_name, last_name, date_of_birth, assigned_clinician_id, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET first_name = EXCLUDED.first_name
     RETURNING *`,
    [
      patient.id,
      patient.organization_id,
      patient.first_name || 'Test',
      patient.last_name || 'Patient',
      patient.date_of_birth || '1990-01-01',
      patient.assigned_clinician_id || null,
      patient.created_by || SYSTEM_UUID
    ]
  );
  return result.rows[0];
}

export async function seedCase(caseData: any): Promise<any> {
  const client = getTestClient();
  const result = await client.query(
    `INSERT INTO cases (id, organization_id, patient_id, case_name, diagnosis, status, start_date, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (id) DO UPDATE SET diagnosis = EXCLUDED.diagnosis
     RETURNING *`,
    [
      caseData.id,
      caseData.organization_id,
      caseData.patient_id,
      caseData.case_name || caseData.case_number || `CASE-${Date.now()}`,
      caseData.diagnosis || 'Test diagnosis',
      caseData.status || 'active',
      caseData.start_date || new Date().toISOString(),
      caseData.created_by || SYSTEM_UUID
    ]
  );
  return result.rows[0];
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
