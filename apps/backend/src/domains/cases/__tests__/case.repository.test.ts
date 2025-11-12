/**
 * Case Repository Tests
 *
 * Tests the case repository CRUD operations and case management functionality.
 */

import { CaseRepository } from '../case.repository';
import { CaseStatus } from '../case.types';
import { query } from '../../../database/db';

describe('CaseRepository', () => {
  let repository: CaseRepository;

  beforeAll(() => {
    repository = new CaseRepository();
  });

  /**
   * Helper to create test organization, user, and patient for each test
   */
  async function createTestData() {
    // Create organization (5 columns, 5 values)
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
       VALUES ('Test Case Org ' || gen_random_uuid(), 'SMALL_CLINIC', true, true, true)
       RETURNING id`
    );
    const orgId = orgResult.rows[0].id;

    // Create clinician user
    const userResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
       VALUES ('clinician-' || gen_random_uuid() || '@test.com', 'hash', 'Test', 'Clinician', 'CLINICIAN', $1)
       RETURNING id`,
      [orgId]
    );
    const userId = userResult.rows[0].id;

    // Create patient
    const patientResult = await query(
      `INSERT INTO patients (first_name, last_name, date_of_birth, organization_id, created_by, updated_by)
       VALUES ('Test', 'Patient', '1990-01-01', $1, $2, $2)
       RETURNING id`,
      [orgId, userId]
    );
    const patientId = patientResult.rows[0].id;

    return { orgId, userId, patientId };
  }

  describe('create', () => {
    it('should create a new case with full data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        caseName: 'ACL Rehab Case',
        diagnosis: 'Post-op ACL repair',
        chiefComplaint: 'Knee pain and instability',
        startDate: '2024-02-01',
        authorizationNumber: 'AUTH-12345',
        authorizedVisits: 24,
        treatmentGoals: 'Return to sports with full ROM and strength',
      };

      const caseRecord = await repository.create(input, orgId, userId);

      expect(caseRecord).toBeDefined();
      expect(caseRecord.id).toBeDefined();
      expect(caseRecord.patientId).toBe(patientId);
      expect(caseRecord.caseName).toBe('ACL Rehab Case');
      expect(caseRecord.diagnosis).toBe('Post-op ACL repair');
      expect(caseRecord.status).toBe(CaseStatus.ACTIVE);
      expect(caseRecord.visitsUsed).toBe(0);
      expect(caseRecord.organizationId).toBe(orgId);
    });

    it('should create a case with minimal data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        caseName: 'Frozen Shoulder Case',
        startDate: '2024-03-01',
      };

      const caseRecord = await repository.create(input, orgId, userId);

      expect(caseRecord).toBeDefined();
      expect(caseRecord.caseName).toBe('Frozen Shoulder Case');
      expect(caseRecord.status).toBe(CaseStatus.ACTIVE);
      expect(caseRecord.diagnosis).toBeUndefined();
      expect(caseRecord.chiefComplaint).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should find case by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        caseName: 'Lower Back Pain Case',
        diagnosis: 'Lower back pain',
        startDate: '2024-04-01',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.caseName).toBe('Lower Back Pain Case');
      expect(found?.diagnosis).toBe('Lower back pain');
    });

    it('should return null for non-existent case', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById('00000000-0000-0000-0000-000000000001', orgId);
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        caseName: 'Shoulder Impingement Case',
        diagnosis: 'Shoulder impingement',
        startDate: '2024-05-01',
      };

      const created = await repository.create(input, orgId, userId);

      // Try to find with wrong org ID
      const found = await repository.findById(created.id, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update case data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        caseName: 'Tennis Elbow Case',
        diagnosis: 'Tennis elbow',
        startDate: '2024-06-01',
        authorizedVisits: 8,
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        authorizedVisits: 12,
        treatmentGoals: 'Pain-free activities with full grip strength',
      };

      const updated = await repository.update(created.id, updateInput, orgId, userId);

      expect(updated.authorizedVisits).toBe(12);
      expect(updated.treatmentGoals).toBe('Pain-free activities with full grip strength');
      expect(updated.diagnosis).toBe('Tennis elbow'); // unchanged
    });

    it('should update case status', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        caseName: 'Plantar Fasciitis Case',
        diagnosis: 'Plantar fasciitis',
        startDate: '2024-07-01',
      };

      const created = await repository.create(input, orgId, userId);

      const updated = await repository.update(
        created.id,
        { status: CaseStatus.ON_HOLD },
        orgId,
        userId
      );

      expect(updated.status).toBe(CaseStatus.ON_HOLD);
    });
  });

  describe('findByPatient', () => {
    it('should find all cases for a patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, caseName: 'Case 1', startDate: '2024-01-01' },
        orgId,
        userId
      );
      await repository.create(
        { patientId, caseName: 'Case 2', startDate: '2024-02-01' },
        orgId,
        userId
      );

      const cases = await repository.findByPatient(patientId, orgId);

      expect(cases.length).toBeGreaterThanOrEqual(2);
      cases.forEach(caseRecord => {
        expect(caseRecord.patientId).toBe(patientId);
      });
    });
  });

  describe.skip('findByClinician', () => {
    // Skipped: cases table no longer has assigned_clinician_id field
    // Cases are now linked to clinicians through encounters
    it('should find cases assigned to clinician', async () => {
      // Test removed - functionality not in new schema
    });
  });

  describe('findByStatus', () => {
    it('should find cases by status', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, caseName: 'Active Case', startDate: '2024-01-01' },
        orgId,
        userId
      );

      const cases = await repository.findByStatus(CaseStatus.ACTIVE, orgId);

      expect(cases.length).toBeGreaterThan(0);
      cases.forEach(caseRecord => {
        expect(caseRecord.status).toBe(CaseStatus.ACTIVE);
      });
    });
  });

  describe('findActiveByPatient', () => {
    it('should find only active cases for patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create active case
      await repository.create(
        { patientId, caseName: 'Active Case', startDate: '2024-01-01' },
        orgId,
        userId
      );

      // Create and close another case
      const closedCase = await repository.create(
        { patientId, caseName: 'To Close', startDate: '2024-02-01' },
        orgId,
        userId
      );
      await repository.close(closedCase.id, orgId, userId);

      const activeCases = await repository.findActiveByPatient(patientId, orgId);

      expect(activeCases.length).toBeGreaterThan(0);
      activeCases.forEach(caseRecord => {
        expect(caseRecord.status).toBe(CaseStatus.ACTIVE);
        expect(caseRecord.patientId).toBe(patientId);
      });
    });
  });

  describe('close', () => {
    it('should close a case', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const created = await repository.create(
        { patientId, caseName: 'To Close', startDate: '2024-01-01' },
        orgId,
        userId
      );

      const closed = await repository.close(
        created.id,
        orgId,
        userId
      );

      expect(closed.status).toBe(CaseStatus.COMPLETED);
      expect(closed.endDate).toBeDefined();
      expect(closed.updatedBy).toBe(userId);
    });
  });

  describe('incrementVisitsUsed', () => {
    it('should increment visits used', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const created = await repository.create(
        {
          patientId,
          caseName: 'Test Case',
          startDate: '2024-01-01',
          authorizedVisits: 10,
        },
        orgId,
        userId
      );

      expect(created.visitsUsed).toBe(0);

      const updated = await repository.incrementVisitsUsed(created.id, orgId, userId);

      expect(updated.visitsUsed).toBe(1);

      const updated2 = await repository.incrementVisitsUsed(created.id, orgId, userId);

      expect(updated2.visitsUsed).toBe(2);
    });
  });

  describe('count', () => {
    it('should count cases in organization', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, caseName: 'Count Test', startDate: '2024-01-01' },
        orgId,
        userId
      );

      const count = await repository.count(orgId);
      expect(count).toBeGreaterThan(0);
    });
  });
});
