/**
 * ROM Keyframe Repository Tests
 *
 * Tests the ROM keyframe repository with encryption handling.
 * CRITICAL: Tests verify that backend stores encrypted data without decryption.
 */

import { ROMKeyframeRepository } from '../rom-keyframe.repository';
import { query } from '../../../database/db';

// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
describe.skip('ROMKeyframeRepository', () => {
  let repository: ROMKeyframeRepository;

  beforeAll(() => {
    repository = new ROMKeyframeRepository();
  });

  /**
   * Helper to create test organization, user, patient, and ROM session
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
       VALUES ('Test ROM Keyframe Org ' || gen_random_uuid(), 'SMALL_CLINIC', true)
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

    // Create ROM session
    const sessionResult = await query(
      `INSERT INTO rom_sessions (organization_id, patient_id, clinician_id, joint_type, session_date, created_by)
       VALUES ($1, $2, $3, 'SHOULDER', CURRENT_TIMESTAMP, $3)
       RETURNING id`,
      [orgId, patientId, userId]
    );
    const romSessionId = sessionResult.rows[0].id;

    return { orgId, userId, patientId, romSessionId };
  }

  describe('create', () => {
    it('should create ROM keyframe with encrypted payload', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      // Simulate client-encrypted payload
      const encryptedPayload = {
        encrypted: 'base64-encoded-encrypted-data',
        iv: 'initialization-vector',
        authTag: 'authentication-tag',
      };

      const input = {
        romSessionId,
        encryptedPayload,
        frameCount: 150,
        durationMs: 5000,
        movementType: 'SHOULDER_FLEXION',
        peakAngle: 165.5,
        avgConfidence: 0.95,
        qualityScore: 'EXCELLENT',
        encryptionVersion: 'AES-256-GCM-v1',
      };

      const keyframe = await repository.create(input, orgId, userId);

      expect(keyframe).toBeDefined();
      expect(keyframe.id).toBeDefined();
      expect(keyframe.romSessionId).toBe(romSessionId);
      expect(keyframe.organizationId).toBe(orgId);
      expect(keyframe.encryptedPayload).toEqual(encryptedPayload);
      expect(keyframe.frameCount).toBe(150);
      expect(keyframe.durationMs).toBe(5000);
      expect(keyframe.movementType).toBe('SHOULDER_FLEXION');
      expect(keyframe.peakAngle).toBe(165.5);
      expect(keyframe.avgConfidence).toBe(0.95);
      expect(keyframe.qualityScore).toBe('EXCELLENT');
      expect(keyframe.encryptionVersion).toBe('AES-256-GCM-v1');
      expect(keyframe.createdBy).toBe(userId);
    });

    it('should create keyframe with minimal metadata', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      const input = {
        romSessionId,
        encryptedPayload: { encrypted: 'minimal-data' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'KNEE_EXTENSION',
      };

      const keyframe = await repository.create(input, orgId, userId);

      expect(keyframe).toBeDefined();
      expect(keyframe.frameCount).toBe(100);
      expect(keyframe.peakAngle).toBeUndefined();
      expect(keyframe.avgConfidence).toBeUndefined();
      expect(keyframe.qualityScore).toBeUndefined();
    });

    it('should reject keyframe for non-existent ROM session', async () => {
      const { orgId, userId } = await createTestData();

      const input = {
        romSessionId: '00000000-0000-0000-0000-000000000001',
        encryptedPayload: { encrypted: 'data' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST',
      };

      await expect(
        repository.create(input, orgId, userId)
      ).rejects.toThrow();
    });

    it('should enforce multi-tenancy on create', async () => {
      const { userId, romSessionId } = await createTestData();

      const input = {
        romSessionId,
        encryptedPayload: { encrypted: 'data' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST',
      };

      // Try to create with wrong org ID
      await expect(
        repository.create(input, 'ffffffff-ffff-ffff-ffff-ffffffffffff', userId)
      ).rejects.toThrow();
    });

    it('should verify encrypted payload is stored as-is (not decrypted)', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      // Create a complex encrypted payload
      const encryptedPayload = {
        version: 1,
        algorithm: 'AES-256-GCM',
        ciphertext: 'U2FsdGVkX1/R+WzJcxgvX',
        iv: 'abc123',
        authTag: 'def456',
        keyId: 'key-2024-01',
      };

      const input = {
        romSessionId,
        encryptedPayload,
        frameCount: 200,
        durationMs: 6000,
        movementType: 'HIP_ROTATION',
      };

      const keyframe = await repository.create(input, orgId, userId);

      // Verify the encrypted payload is stored exactly as provided
      expect(keyframe.encryptedPayload).toEqual(encryptedPayload);
      expect(keyframe.encryptedPayload.ciphertext).toBe('U2FsdGVkX1/R+WzJcxgvX');

      // Fetch directly from database to verify storage
      const dbResult = await query(
        'SELECT encrypted_payload FROM rom_keyframes WHERE id = $1',
        [keyframe.id]
      );
      expect(dbResult.rows[0].encrypted_payload).toEqual(encryptedPayload);
    });
  });

  describe('findById', () => {
    it('should find keyframe by ID', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      const input = {
        romSessionId,
        encryptedPayload: { encrypted: 'test-data' },
        frameCount: 120,
        durationMs: 4000,
        movementType: 'ELBOW_FLEXION',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.romSessionId).toBe(romSessionId);
    });

    it('should return null for non-existent keyframe', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById('00000000-0000-0000-0000-000000000001', orgId);
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy on findById', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      const input = {
        romSessionId,
        encryptedPayload: { encrypted: 'data' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST',
      };

      const created = await repository.create(input, orgId, userId);

      // Try to find with wrong org ID
      const found = await repository.findById(created.id, 'ffffffff-ffff-ffff-ffff-ffffffffffff');
      expect(found).toBeNull();
    });
  });

  describe('findByROMSession', () => {
    it('should find keyframes by ROM session', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      // Create multiple keyframes for same session
      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data1' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST1',
      }, orgId, userId);

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data2' },
        frameCount: 150,
        durationMs: 4000,
        movementType: 'TEST2',
      }, orgId, userId);

      const keyframes = await repository.findByROMSession(romSessionId, orgId, 10);

      expect(keyframes).toHaveLength(2);
      expect(keyframes.every((k) => k.romSessionId === romSessionId)).toBe(true);
    });

    it('should return keyframes ordered by creation date descending', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      const keyframe1 = await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'first' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'FIRST',
      }, orgId, userId);

      // Small delay to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 10));

      const keyframe2 = await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'second' },
        frameCount: 150,
        durationMs: 4000,
        movementType: 'SECOND',
      }, orgId, userId);

      const keyframes = await repository.findByROMSession(romSessionId, orgId, 10);

      // Most recent first
      expect(keyframes[0].id).toBe(keyframe2.id);
      expect(keyframes[1].id).toBe(keyframe1.id);
    });

    it('should respect limit parameter', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      // Create 3 keyframes
      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data1' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST1',
      }, orgId, userId);

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data2' },
        frameCount: 150,
        durationMs: 4000,
        movementType: 'TEST2',
      }, orgId, userId);

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data3' },
        frameCount: 200,
        durationMs: 5000,
        movementType: 'TEST3',
      }, orgId, userId);

      const keyframes = await repository.findByROMSession(romSessionId, orgId, 2);

      expect(keyframes).toHaveLength(2);
    });
  });

  describe('findLatestByROMSession', () => {
    it('should return latest keyframe for ROM session', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'older' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'OLD',
      }, orgId, userId);

      await new Promise((resolve) => setTimeout(resolve, 10));

      const latest = await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'newest' },
        frameCount: 150,
        durationMs: 4000,
        movementType: 'NEW',
      }, orgId, userId);

      const found = await repository.findLatestByROMSession(romSessionId, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(latest.id);
      expect(found?.movementType).toBe('NEW');
    });

    it('should return null if no keyframes exist', async () => {
      const { orgId, romSessionId } = await createTestData();
      const found = await repository.findLatestByROMSession(romSessionId, orgId);
      expect(found).toBeNull();
    });
  });

  describe('findByMovementType', () => {
    it('should find keyframes by movement type', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data1' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'SHOULDER_FLEXION',
      }, orgId, userId);

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data2' },
        frameCount: 150,
        durationMs: 4000,
        movementType: 'SHOULDER_FLEXION',
      }, orgId, userId);

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data3' },
        frameCount: 200,
        durationMs: 5000,
        movementType: 'KNEE_EXTENSION',
      }, orgId, userId);

      const keyframes = await repository.findByMovementType('SHOULDER_FLEXION', orgId, 10);

      expect(keyframes).toHaveLength(2);
      expect(keyframes.every((k) => k.movementType === 'SHOULDER_FLEXION')).toBe(true);
    });

    it('should enforce multi-tenancy when finding by movement type', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST_MOVEMENT',
      }, orgId, userId);

      // Try to find with wrong org ID
      const keyframes = await repository.findByMovementType('TEST_MOVEMENT', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 10);
      expect(keyframes).toHaveLength(0);
    });
  });

  describe('countByROMSession', () => {
    it('should count keyframes for ROM session', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data1' },
        frameCount: 100,
        durationMs: 3000,
        movementType: 'TEST1',
      }, orgId, userId);

      await repository.create({
        romSessionId,
        encryptedPayload: { encrypted: 'data2' },
        frameCount: 150,
        durationMs: 4000,
        movementType: 'TEST2',
      }, orgId, userId);

      const count = await repository.countByROMSession(romSessionId, orgId);

      expect(count).toBe(2);
    });

    it('should return 0 if no keyframes exist', async () => {
      const { orgId, romSessionId } = await createTestData();
      const count = await repository.countByROMSession(romSessionId, orgId);
      expect(count).toBe(0);
    });
  });

  describe('encryption security', () => {
    it('should never store plaintext pose data', async () => {
      const { orgId, userId, romSessionId } = await createTestData();

      // Simulate what should be encrypted data (but verify backend doesn't see plaintext)
      const encryptedPayload = {
        // This would be the encrypted version of pose landmarks
        ciphertext: 'encrypted-pose-data-here',
        iv: 'random-iv',
      };

      const input = {
        romSessionId,
        encryptedPayload,
        frameCount: 180,
        durationMs: 6000,
        movementType: 'SECURITY_TEST',
      };

      const keyframe = await repository.create(input, orgId, userId);

      // Verify backend stored encrypted data as-is
      expect(keyframe.encryptedPayload.ciphertext).toBe('encrypted-pose-data-here');

      // Fetch from database and verify it's still encrypted
      const dbResult = await query(
        'SELECT encrypted_payload FROM rom_keyframes WHERE id = $1',
        [keyframe.id]
      );

      expect(dbResult.rows[0].encrypted_payload).toHaveProperty('ciphertext');
      expect(dbResult.rows[0].encrypted_payload).toHaveProperty('iv');
      expect(dbResult.rows[0].encrypted_payload.ciphertext).toBe('encrypted-pose-data-here');
    });
  });
});
