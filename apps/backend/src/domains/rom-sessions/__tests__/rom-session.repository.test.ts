/**
 * ROM Session Repository Tests
 *
 * Tests the ROM session repository CRUD operations, filtering, and keyframe tracking.
 */

import { ROMSessionRepository } from '../rom-session.repository';
import { query } from '../../../database/db';

// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
describe.skip('ROMSessionRepository', () => {
  let repository: ROMSessionRepository;

  beforeAll(() => {
    repository = new ROMSessionRepository();
  });

  /**
   * Helper to create test organization, user, and patient for each test
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
       VALUES ('Test ROM Org ' || gen_random_uuid(), 'SMALL_CLINIC', true)
       RETURNING id`
    );
    const orgId = orgResult.rows[0].id;

    // Create clinician user
    const userResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id, mfa_enabled, is_active)
       VALUES ('clinician-' || gen_random_uuid() || '@test.com', 'hash', 'Test', 'Clinician', 'CLINICIAN', $1, false, true)
       RETURNING id`,
      [orgId]
    );
    const userId = userResult.rows[0].id;

    // Create patient
    const patientResult = await query(
      `INSERT INTO patients (first_name, last_name, date_of_birth, organization_id, is_active, created_by, updated_by)
       VALUES ('Test', 'Patient', '1985-05-15', $1, true, $2, $2)
       RETURNING id`,
      [orgId, userId]
    );
    const patientId = patientResult.rows[0].id;

    // Create case (optional, for case-related tests)
    const caseResult = await query(
      `INSERT INTO cases (organization_id, patient_id, diagnosis, status, start_date, created_by)
       VALUES ($1, $2, 'Shoulder Impingement', 'ACTIVE', CURRENT_DATE, $3)
       RETURNING id`,
      [orgId, patientId, userId]
    );
    const caseId = caseResult.rows[0].id;

    return { orgId, userId, patientId, caseId };
  }

  describe('create', () => {
    it('should create a new ROM session with full data', async () => {
      const { orgId, userId, patientId, caseId } = await createTestData();
      const input = {
        patientId,
        caseId,
        jointType: 'SHOULDER',
        flexionDegrees: 150.5,
        extensionDegrees: 45.0,
        abductionDegrees: 170.0,
        subjective: 'Patient reports reduced pain',
        objective: 'ROM improved 10 degrees',
        assessment: 'Good progress',
        plan: 'Continue exercises',
      };

      const session = await repository.create(input, orgId, userId);

      expect(session).toBeDefined();
      expect(session.id).toBeDefined();
      expect(session.patientId).toBe(patientId);
      expect(session.clinicianId).toBe(userId);
      expect(session.caseId).toBe(caseId);
      expect(session.jointType).toBe('SHOULDER');
      expect(session.flexionDegrees).toBe(150.5);
      expect(session.extensionDegrees).toBe(45.0);
      expect(session.abductionDegrees).toBe(170.0);
      expect(session.subjective).toBe('Patient reports reduced pain');
      expect(session.hasKeyframes).toBe(false);
      expect(session.keyframeCount).toBe(0);
      expect(session.organizationId).toBe(orgId);
      expect(session.createdBy).toBe(userId);
    });

    it('should create a ROM session with minimal data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'KNEE',
      };

      const session = await repository.create(input, orgId, userId);

      expect(session).toBeDefined();
      expect(session.patientId).toBe(patientId);
      expect(session.jointType).toBe('KNEE');
      expect(session.caseId).toBeUndefined();
      expect(session.flexionDegrees).toBeUndefined();
      expect(session.subjective).toBeUndefined();
    });

    it('should create session with ML analysis data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'ELBOW',
        keypoints: {
          frames: [{ timestamp: 0, landmarks: [] }],
        },
        mlAnalysis: {
          maxFlexion: 140,
          avgFlexion: 120,
        },
      };

      const session = await repository.create(input, orgId, userId);

      expect(session.keypoints).toBeDefined();
      expect(session.mlAnalysis).toBeDefined();
      expect(session.mlAnalysis).toHaveProperty('maxFlexion', 140);
    });
  });

  describe('findById', () => {
    it('should find ROM session by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'HIP',
        flexionDegrees: 110.0,
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.jointType).toBe('HIP');
      expect(found?.flexionDegrees).toBe(110.0);
    });

    it('should return null for non-existent session', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById('00000000-0000-0000-0000-000000000001', orgId);
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'ANKLE',
      };

      const created = await repository.create(input, orgId, userId);

      // Try to find with wrong org ID
      const found = await repository.findById(created.id, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update ROM measurements', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'SHOULDER',
        flexionDegrees: 140.0,
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        flexionDegrees: 150.0,
        extensionDegrees: 50.0,
      };

      const updated = await repository.update(created.id, updateInput, orgId, userId);

      expect(updated.flexionDegrees).toBe(150.0);
      expect(updated.extensionDegrees).toBe(50.0);
      expect(updated.jointType).toBe('SHOULDER'); // unchanged
    });

    it('should update SOAP notes', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'KNEE',
        subjective: 'Initial notes',
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        subjective: 'Updated subjective',
        objective: 'Updated objective',
        assessment: 'Updated assessment',
        plan: 'Updated plan',
      };

      const updated = await repository.update(created.id, updateInput, orgId, userId);

      expect(updated.subjective).toBe('Updated subjective');
      expect(updated.objective).toBe('Updated objective');
      expect(updated.assessment).toBe('Updated assessment');
      expect(updated.plan).toBe('Updated plan');
    });

    it('should throw error when updating non-existent session', async () => {
      const { orgId, userId } = await createTestData();
      const updateInput = {
        flexionDegrees: 100.0,
      };

      await expect(
        repository.update('00000000-0000-0000-0000-000000000001', updateInput, orgId, userId)
      ).rejects.toThrow();
    });

    it('should enforce multi-tenancy on update', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'ELBOW',
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        flexionDegrees: 130.0,
      };

      // Try to update with wrong org ID
      await expect(
        repository.update(created.id, updateInput, 'ffffffff-ffff-ffff-ffff-ffffffffffff', userId)
      ).rejects.toThrow();
    });
  });

  describe('findByPatient', () => {
    it('should find all sessions for a patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create multiple sessions
      await repository.create({ patientId, jointType: 'SHOULDER' }, orgId, userId);
      await repository.create({ patientId, jointType: 'KNEE' }, orgId, userId);
      await repository.create({ patientId, jointType: 'HIP' }, orgId, userId);

      const sessions = await repository.findByPatient(patientId, orgId);

      expect(sessions).toHaveLength(3);
      expect(sessions.every((s) => s.patientId === patientId)).toBe(true);
    });

    it('should return sessions ordered by date descending', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create sessions with different dates
      const session1 = await repository.create(
        { patientId, jointType: 'SHOULDER', sessionDate: '2024-01-01' },
        orgId,
        userId
      );
      const session2 = await repository.create(
        { patientId, jointType: 'KNEE', sessionDate: '2024-01-03' },
        orgId,
        userId
      );
      const session3 = await repository.create(
        { patientId, jointType: 'HIP', sessionDate: '2024-01-02' },
        orgId,
        userId
      );

      const sessions = await repository.findByPatient(patientId, orgId);

      expect(sessions).toHaveLength(3);
      // Should be ordered by date DESC: session2, session3, session1
      expect(sessions[0].id).toBe(session2.id);
      expect(sessions[1].id).toBe(session3.id);
      expect(sessions[2].id).toBe(session1.id);
    });

    it('should enforce multi-tenancy when finding by patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create({ patientId, jointType: 'SHOULDER' }, orgId, userId);

      // Try to find with wrong org ID
      const sessions = await repository.findByPatient(patientId, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(sessions).toHaveLength(0);
    });
  });

  describe('findByClinician', () => {
    it('should find all sessions for a clinician', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create multiple sessions
      await repository.create({ patientId, jointType: 'SHOULDER' }, orgId, userId);
      await repository.create({ patientId, jointType: 'KNEE' }, orgId, userId);

      const sessions = await repository.findByClinician(userId, orgId);

      expect(sessions.length).toBeGreaterThanOrEqual(2);
      expect(sessions.every((s) => s.clinicianId === userId)).toBe(true);
    });

    it('should enforce multi-tenancy when finding by clinician', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create({ patientId, jointType: 'SHOULDER' }, orgId, userId);

      // Try to find with wrong org ID
      const sessions = await repository.findByClinician(userId, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(sessions).toHaveLength(0);
    });
  });

  describe('findByCase', () => {
    it('should find all sessions for a case', async () => {
      const { orgId, userId, patientId, caseId } = await createTestData();

      // Create multiple sessions linked to the case
      await repository.create({ patientId, caseId, jointType: 'SHOULDER' }, orgId, userId);
      await repository.create({ patientId, caseId, jointType: 'ELBOW' }, orgId, userId);

      const sessions = await repository.findByCase(caseId, orgId);

      expect(sessions).toHaveLength(2);
      expect(sessions.every((s) => s.caseId === caseId)).toBe(true);
    });

    it('should enforce multi-tenancy when finding by case', async () => {
      const { orgId, userId, patientId, caseId } = await createTestData();

      await repository.create({ patientId, caseId, jointType: 'SHOULDER' }, orgId, userId);

      // Try to find with wrong org ID
      const sessions = await repository.findByCase(caseId, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(sessions).toHaveLength(0);
    });
  });

  describe('updateKeyframeMetadata', () => {
    it('should update keyframe metadata', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        jointType: 'SHOULDER',
      };

      const session = await repository.create(input, orgId, userId);

      // Verify initial state
      expect(session.hasKeyframes).toBe(false);
      expect(session.keyframeCount).toBe(0);

      // Update keyframe metadata
      await repository.updateKeyframeMetadata(session.id, orgId, 150);

      // Verify updated state
      const updated = await repository.findById(session.id, orgId);
      expect(updated?.hasKeyframes).toBe(true);
      expect(updated?.keyframeCount).toBe(150);
    });
  });

  describe('findByOrganization', () => {
    it('should find all sessions in organization', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create sessions
      await repository.create({ patientId, jointType: 'SHOULDER' }, orgId, userId);
      await repository.create({ patientId, jointType: 'KNEE' }, orgId, userId);

      const sessions = await repository.findByOrganization(orgId);

      expect(sessions.length).toBeGreaterThanOrEqual(2);
      expect(sessions.every((s) => s.organizationId === orgId)).toBe(true);
    });
  });
});
