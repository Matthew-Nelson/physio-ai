/**
 * Patient Repository Tests
 *
 * Tests the patient repository CRUD operations and search functionality.
 */

import { PatientRepository } from '../patient.repository';
import { query } from '../../../database/db';

describe('PatientRepository', () => {
  let repository: PatientRepository;

  beforeAll(() => {
    repository = new PatientRepository();
  });

  /**
   * Helper to create test organization and user for each test
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_agreed)
       VALUES ('Test Patient Org ' || gen_random_uuid(), 'SMALL_CLINIC', true)
       RETURNING id`
    );
    const orgId = orgResult.rows[0].id;

    // Create clinician user
    const userResult = await query(
      `INSERT INTO users (email, password_hash, name, role, organization_id)
       VALUES ('clinician-' || gen_random_uuid() || '@test.com', 'hash', 'Test Clinician', 'CLINICIAN', $1)
       RETURNING id`,
      [orgId]
    );
    const userId = userResult.rows[0].id;

    return { orgId, userId };
  }

  describe('create', () => {
    it('should create a new patient', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1980-01-15',
        email: 'john.doe@example.com',
        phone: '555-1234',
        gender: 'Male',
        medicalRecordNumber: 'MRN001',
        assignedClinicianId: userId,
      };

      const patient = await repository.create(input, orgId, userId);

      expect(patient).toBeDefined();
      expect(patient.id).toBeDefined();
      expect(patient.firstName).toBe('John');
      expect(patient.lastName).toBe('Doe');
      expect(patient.email).toBe('john.doe@example.com');
      expect(patient.organizationId).toBe(orgId);
      expect(patient.isActive).toBe(true);
    });

    it('should create a patient with minimal data', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: '1990-05-20',
      };

      const patient = await repository.create(input, orgId, userId);

      expect(patient).toBeDefined();
      expect(patient.firstName).toBe('Jane');
      expect(patient.lastName).toBe('Smith');
      expect(patient.email).toBeUndefined();
      expect(patient.phone).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should find patient by ID', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'Bob',
        lastName: 'Johnson',
        dateOfBirth: '1975-03-10',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.firstName).toBe('Bob');
    });

    it('should return null for non-existent patient', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById('00000000-0000-0000-0000-000000000001', orgId);
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'Alice',
        lastName: 'Williams',
        dateOfBirth: '1985-07-12',
      };

      const created = await repository.create(input, orgId, userId);

      // Try to find with wrong org ID
      const found = await repository.findById(created.id, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update patient data', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'Charlie',
        lastName: 'Brown',
        dateOfBirth: '1970-09-25',
        email: 'charlie@example.com',
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        email: 'charlie.brown@example.com',
        phone: '555-5678',
      };

      const updated = await repository.update(created.id, updateInput, orgId, userId);

      expect(updated.email).toBe('charlie.brown@example.com');
      expect(updated.phone).toBe('555-5678');
      expect(updated.firstName).toBe('Charlie'); // unchanged
    });

    it('should update patient status', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'David',
        lastName: 'Miller',
        dateOfBirth: '1982-11-30',
      };

      const created = await repository.create(input, orgId, userId);

      const updated = await repository.update(
        created.id,
        { isActive: false },
        orgId,
        userId
      );

      expect(updated.isActive).toBe(false);
    });
  });

  describe('findByOrganization', () => {
    it('should find all patients for organization', async () => {
      const { orgId, userId } = await createTestData();
      // Create multiple patients
      await repository.create(
        { firstName: 'Test1', lastName: 'Patient1', dateOfBirth: '1980-01-01' },
        orgId,
        userId
      );
      await repository.create(
        { firstName: 'Test2', lastName: 'Patient2', dateOfBirth: '1981-01-01' },
        orgId,
        userId
      );

      const patients = await repository.findByOrganization(orgId);

      expect(patients.length).toBeGreaterThanOrEqual(2);
      patients.forEach(patient => {
        expect(patient.organizationId).toBe(orgId);
      });
    });
  });

  describe('findByClinicianId', () => {
    it('should find patients assigned to clinician', async () => {
      const { orgId, userId } = await createTestData();
      await repository.create(
        {
          firstName: 'Assigned1',
          lastName: 'Patient1',
          dateOfBirth: '1985-01-01',
          assignedClinicianId: userId,
        },
        orgId,
        userId
      );

      await repository.create(
        {
          firstName: 'Assigned2',
          lastName: 'Patient2',
          dateOfBirth: '1986-01-01',
          assignedClinicianId: userId,
        },
        orgId,
        userId
      );

      const patients = await repository.findByClinicianId(userId, orgId);

      expect(patients.length).toBeGreaterThanOrEqual(2);
      patients.forEach(patient => {
        expect(patient.assignedClinicianId).toBe(userId);
      });
    });
  });

  describe('findActive', () => {
    it('should find only active patients', async () => {
      const { orgId, userId } = await createTestData();
      // Create active patient
      await repository.create(
        { firstName: 'Active', lastName: 'Patient', dateOfBirth: '1990-01-01' },
        orgId,
        userId
      );

      // Create inactive patient
      const inactive = await repository.create(
        { firstName: 'Inactive', lastName: 'Patient', dateOfBirth: '1991-01-01' },
        orgId,
        userId
      );
      await repository.update(inactive.id, { isActive: false }, orgId, userId);

      const activePatients = await repository.findActive(orgId);

      expect(activePatients.length).toBeGreaterThan(0);
      activePatients.forEach(patient => {
        expect(patient.isActive).toBe(true);
      });
    });
  });

  describe('searchByName', () => {
    it('should search by first name', async () => {
      const { orgId, userId } = await createTestData();
      await repository.create(
        { firstName: 'Emma', lastName: 'Watson', dateOfBirth: '1990-04-15' },
        orgId,
        userId
      );

      const results = await repository.searchByName('Emma', orgId);

      expect(results.length).toBeGreaterThan(0);
      expect(results.some(p => p.firstName === 'Emma')).toBe(true);
    });

    it('should search by last name', async () => {
      const { orgId, userId } = await createTestData();
      await repository.create(
        { firstName: 'Emma', lastName: 'Watson', dateOfBirth: '1990-04-15' },
        orgId,
        userId
      );

      const results = await repository.searchByName('Watson', orgId);

      expect(results.length).toBeGreaterThan(0);
      expect(results.some(p => p.lastName === 'Watson')).toBe(true);
    });

    it('should search by partial name', async () => {
      const { orgId, userId } = await createTestData();
      await repository.create(
        { firstName: 'Emily', lastName: 'Wilson', dateOfBirth: '1988-06-20' },
        orgId,
        userId
      );

      const results = await repository.searchByName('Em', orgId);

      expect(results.length).toBeGreaterThan(0);
      expect(results.some(p => p.firstName.startsWith('Em'))).toBe(true);
    });

    it('should search by full name', async () => {
      const { orgId, userId } = await createTestData();
      await repository.create(
        { firstName: 'Emma', lastName: 'Watson', dateOfBirth: '1990-04-15' },
        orgId,
        userId
      );

      const results = await repository.searchByName('Emma Watson', orgId);

      expect(results.length).toBeGreaterThan(0);
      expect(results.some(p => p.firstName === 'Emma' && p.lastName === 'Watson')).toBe(true);
    });
  });

  describe('softDelete', () => {
    it('should soft delete patient', async () => {
      const { orgId, userId } = await createTestData();
      const input = {
        firstName: 'ToDelete',
        lastName: 'Patient',
        dateOfBirth: '1995-01-01',
      };

      const created = await repository.create(input, orgId, userId);
      await repository.softDelete(created.id, orgId, userId);

      // Should be marked as inactive after soft delete
      const found = await repository.findById(created.id, orgId);
      expect(found).toBeDefined();
      expect(found?.isActive).toBe(false);
    });
  });

  describe('count', () => {
    it('should count patients in organization', async () => {
      const { orgId, userId } = await createTestData();
      await repository.create(
        { firstName: 'Count', lastName: 'Test', dateOfBirth: '1990-01-01' },
        orgId,
        userId
      );

      const count = await repository.count(orgId);
      expect(count).toBeGreaterThan(0);
    });
  });
});
