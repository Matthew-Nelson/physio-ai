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
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_agreed)
       VALUES ('Test Case Org ' || gen_random_uuid(), 'SMALL_CLINIC', true)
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
        assignedClinicianId: userId,
        caseNumber: 'ACL-2024-001',
        diagnosis: 'Post-op ACL repair',
        icd10Code: 'S83.511A',
        chiefComplaint: 'Knee pain and instability',
        injuryDate: '2024-01-15',
        startDate: '2024-02-01',
        expectedDurationWeeks: 12,
        patientGoals: 'Return to sports',
        functionalGoals: 'Full ROM and strength',
        insuranceAuthorization: 'AUTH-12345',
        authorizedVisits: 24,
        insuranceCaseId: 'INS-98765',
      };

      const caseRecord = await repository.create(input, orgId, userId);

      expect(caseRecord).toBeDefined();
      expect(caseRecord.id).toBeDefined();
      expect(caseRecord.patientId).toBe(patientId);
      expect(caseRecord.diagnosis).toBe('Post-op ACL repair');
      expect(caseRecord.status).toBe(CaseStatus.ACTIVE);
      expect(caseRecord.visitsUsed).toBe(0);
      expect(caseRecord.organizationId).toBe(orgId);
    });

    it('should create a case with minimal data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        diagnosis: 'Frozen shoulder',
        startDate: '2024-03-01',
      };

      const caseRecord = await repository.create(input, orgId, userId);

      expect(caseRecord).toBeDefined();
      expect(caseRecord.diagnosis).toBe('Frozen shoulder');
      expect(caseRecord.status).toBe(CaseStatus.ACTIVE);
      expect(caseRecord.assignedClinicianId).toBeUndefined();
      expect(caseRecord.caseNumber).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should find case by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        diagnosis: 'Lower back pain',
        startDate: '2024-04-01',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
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
        diagnosis: 'Tennis elbow',
        startDate: '2024-06-01',
        expectedDurationWeeks: 8,
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        expectedDurationWeeks: 12,
        patientGoals: 'Pain-free activities',
        functionalGoals: 'Full grip strength',
      };

      const updated = await repository.update(created.id, updateInput, orgId, userId);

      expect(updated.expectedDurationWeeks).toBe(12);
      expect(updated.patientGoals).toBe('Pain-free activities');
      expect(updated.diagnosis).toBe('Tennis elbow'); // unchanged
    });

    it('should update case status', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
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
        { patientId, diagnosis: 'Case 1', startDate: '2024-01-01' },
        orgId,
        userId
      );
      await repository.create(
        { patientId, diagnosis: 'Case 2', startDate: '2024-02-01' },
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

  describe('findByClinician', () => {
    it('should find cases assigned to clinician', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          assignedClinicianId: userId,
          diagnosis: 'Assigned Case 1',
          startDate: '2024-01-01',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          assignedClinicianId: userId,
          diagnosis: 'Assigned Case 2',
          startDate: '2024-02-01',
        },
        orgId,
        userId
      );

      const cases = await repository.findByClinician(userId, orgId);

      expect(cases.length).toBeGreaterThanOrEqual(2);
      cases.forEach(caseRecord => {
        expect(caseRecord.assignedClinicianId).toBe(userId);
      });
    });
  });

  describe('findByStatus', () => {
    it('should find cases by status', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, diagnosis: 'Active Case', startDate: '2024-01-01' },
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
        { patientId, diagnosis: 'Active', startDate: '2024-01-01' },
        orgId,
        userId
      );

      // Create and close another case
      const closedCase = await repository.create(
        { patientId, diagnosis: 'To Close', startDate: '2024-02-01' },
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
        { patientId, diagnosis: 'To Close', startDate: '2024-01-01' },
        orgId,
        userId
      );

      const closed = await repository.close(
        created.id,
        orgId,
        userId,
        'Patient met all goals',
        'GOALS_MET'
      );

      expect(closed.status).toBe(CaseStatus.CLOSED);
      expect(closed.endDate).toBeDefined();
      expect(closed.closedBy).toBe(userId);
      expect(closed.closedAt).toBeDefined();
      expect(closed.dischargeSummary).toBe('Patient met all goals');
      expect(closed.outcomeStatus).toBe('GOALS_MET');
    });
  });

  describe('incrementVisitsUsed', () => {
    it('should increment visits used', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const created = await repository.create(
        {
          patientId,
          diagnosis: 'Test Case',
          startDate: '2024-01-01',
          authorizedVisits: 10,
        },
        orgId,
        userId
      );

      expect(created.visitsUsed).toBe(0);

      const updated = await repository.incrementVisitsUsed(created.id, orgId);

      expect(updated.visitsUsed).toBe(1);

      const updated2 = await repository.incrementVisitsUsed(created.id, orgId);

      expect(updated2.visitsUsed).toBe(2);
    });
  });

  describe('count', () => {
    it('should count cases in organization', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, diagnosis: 'Count Test', startDate: '2024-01-01' },
        orgId,
        userId
      );

      const count = await repository.count(orgId);
      expect(count).toBeGreaterThan(0);
    });
  });
});
