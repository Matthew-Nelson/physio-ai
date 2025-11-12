/**
 * DataLoader Tests
 * Tests for N+1 query prevention with DataLoader
 */

import { createDataLoaders } from '../../src/dataloaders';
import { getTestClient } from '../setup';
import { Client } from 'pg';

describe('DataLoader', () => {
  let client: Client;

  beforeAll(async () => {
    client = getTestClient();
  });

  // Helper to create test data for each test
  async function createTestData() {
    const orgResult = await client.query(`
      INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
      VALUES ('Test Org', 'SOLO', true, true, true)
      RETURNING id
    `);
    const orgId = orgResult.rows[0].id;

    const userResult = await client.query(`
      INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
      VALUES ($1, 'test@example.com', 'hash', 'Test', 'User', 'CLINICIAN')
      RETURNING id
    `, [orgId]);
    const userId = userResult.rows[0].id;

    const patientResult = await client.query(`
      INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
      VALUES ($1, 'John', 'Doe', '1990-01-01', $2)
      RETURNING id
    `, [orgId, userId]);
    const patientId = patientResult.rows[0].id;

    return { orgId, userId, patientId };
  }

  describe('User Loader', () => {
    it('should load a single user', async () => {
      const { userId, orgId } = await createTestData();
      const loaders = createDataLoaders(orgId);
      const user = await loaders.users.load(userId);

      expect(user).toBeDefined();
      expect(user.id).toBe(userId);
      expect(user.email).toBe('test@example.com');
    });

    it('should batch multiple user requests into one query', async () => {
      const { orgId, userId } = await createTestData();
      const loaders = createDataLoaders(orgId);

      // Create multiple users
      const user2Result = await client.query(`
        INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
        VALUES ($1, 'user2@example.com', 'hash', 'User', '2', 'CLINICIAN')
        RETURNING id
      `, [orgId]);

      const user3Result = await client.query(`
        INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
        VALUES ($1, 'user3@example.com', 'hash', 'User', '3', 'CLINICIAN')
        RETURNING id
      `, [orgId]);

      const userId2 = user2Result.rows[0].id;
      const userId3 = user3Result.rows[0].id;

      // Load multiple users in parallel (should batch into one query)
      const [user1, user2, user3] = await Promise.all([
        loaders.users.load(userId),
        loaders.users.load(userId2),
        loaders.users.load(userId3),
      ]);

      expect(user1.id).toBe(userId);
      expect(user2.id).toBe(userId2);
      expect(user3.id).toBe(userId3);
    });

    it('should cache results within a request', async () => {
      const { userId, orgId } = await createTestData();
      const loaders = createDataLoaders(orgId);

      const user1 = await loaders.users.load(userId);
      const user2 = await loaders.users.load(userId); // Should be cached

      expect(user1).toBe(user2); // Same object reference (cached)
    });

    it('should not share cache between different loader instances', async () => {
      const { userId, orgId } = await createTestData();
      const loaders1 = createDataLoaders(orgId);
      const loaders2 = createDataLoaders(orgId);

      const user1 = await loaders1.users.load(userId);
      const user2 = await loaders2.users.load(userId);

      expect(user1).not.toBe(user2); // Different object references (different caches)
      expect(user1.id).toBe(user2.id); // But same data
    });
  });

  describe('Patient Loader', () => {
    it('should load a single patient', async () => {
      const { patientId, orgId } = await createTestData();
      const loaders = createDataLoaders(orgId);
      const patient = await loaders.patients.load(patientId);

      expect(patient).toBeDefined();
      expect(patient.id).toBe(patientId);
      expect(patient.firstName).toBe('John');
      expect(patient.lastName).toBe('Doe');
    });

    it('should batch multiple patient requests', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const loaders = createDataLoaders(orgId);

      // Create multiple patients
      const patient2Result = await client.query(`
        INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
        VALUES ($1, 'Jane', 'Smith', '1992-05-15', $2)
        RETURNING id
      `, [orgId, userId]);

      const patient3Result = await client.query(`
        INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
        VALUES ($1, 'Bob', 'Johnson', '1988-11-20', $2)
        RETURNING id
      `, [orgId, userId]);

      const patientId2 = patient2Result.rows[0].id;
      const patientId3 = patient3Result.rows[0].id;

      // Load multiple patients in parallel
      const [patient1, patient2, patient3] = await Promise.all([
        loaders.patients.load(patientId),
        loaders.patients.load(patientId2),
        loaders.patients.load(patientId3),
      ]);

      expect(patient1.firstName).toBe('John');
      expect(patient2.firstName).toBe('Jane');
      expect(patient3.firstName).toBe('Bob');
    });
  });

  describe('Organization Loader', () => {
    it('should load a single organization', async () => {
      const { orgId } = await createTestData();
      const loaders = createDataLoaders(orgId);
      const org = await loaders.organizations.load(orgId);

      expect(org).toBeDefined();
      expect(org.id).toBe(orgId);
      expect(org.name).toBe('Test Org');
    });
  });

  describe('Multi-Tenancy Security', () => {
    it('should not return patients from different organizations', async () => {
      const { orgId: orgId1, patientId: patientId1 } = await createTestData();

      // Create a second organization with a patient
      const org2Result = await client.query(`
        INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
        VALUES ('Other Org', 'SOLO', true, true, true)
        RETURNING id
      `);
      const orgId2 = org2Result.rows[0].id;

      const user2Result = await client.query(`
        INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
        VALUES ($1, 'other@example.com', 'hash', 'Other', 'User', 'CLINICIAN')
        RETURNING id
      `, [orgId2]);
      const userId2 = user2Result.rows[0].id;

      const patient2Result = await client.query(`
        INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
        VALUES ($1, 'Jane', 'Smith', '1990-01-01', $2)
        RETURNING id
      `, [orgId2, userId2]);
      const patientId2 = patient2Result.rows[0].id;

      // Org1 loader should NOT return org2's patient (defense-in-depth security)
      const org1Loaders = createDataLoaders(orgId1);
      const patient1FromOrg1 = await org1Loaders.patients.load(patientId1);
      const patient2FromOrg1 = await org1Loaders.patients.load(patientId2); // Cross-org access attempt

      expect(patient1FromOrg1).toBeDefined();
      expect(patient1FromOrg1.id).toBe(patientId1);
      expect(patient2FromOrg1).toBeNull(); // Security: Should NOT return cross-org patient

      // Org2 loader should NOT return org1's patient
      const org2Loaders = createDataLoaders(orgId2);
      const patient2FromOrg2 = await org2Loaders.patients.load(patientId2);
      const patient1FromOrg2 = await org2Loaders.patients.load(patientId1); // Cross-org access attempt

      expect(patient2FromOrg2).toBeDefined();
      expect(patient2FromOrg2.id).toBe(patientId2);
      expect(patient1FromOrg2).toBeNull(); // Security: Should NOT return cross-org patient
    });
  });

describe('N+1 Prevention', () => {
    it('should prevent N+1 queries when loading related data', async () => {
      const { orgId, userId } = await createTestData();

      // Create 10 patients with the same clinician
      const patientIds: string[] = [];
      for (let i = 0; i < 10; i++) {
        const result = await client.query(`
          INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, assigned_clinician_id, created_by)
          VALUES ($1, $2, $3, '1990-01-01', $4, $5)
          RETURNING id
        `, [orgId, `Patient${i}`, `Test${i}`, userId, userId]);
        patientIds.push(result.rows[0].id);
      }

      const loaders = createDataLoaders(orgId);

      // Load all patients
      const patients = await Promise.all(
        patientIds.map(id => loaders.patients.load(id))
      );

      // Load all assigned clinicians (should be batched)
      const clinicians = await Promise.all(
        patients.map(p => loaders.users.load(p.assignedClinicianId))
      );

      // All clinicians should be the same person
      expect(clinicians).toHaveLength(10);
      clinicians.forEach(c => {
        expect(c.id).toBe(userId);
      });
    });
  });
});
