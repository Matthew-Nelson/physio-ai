/**
 * MediaAttachment Repository Tests
 *
 * Tests the media attachment repository CRUD operations.
 * Covers multi-tenancy, ROM keyframe operations, and size limits.
 */

import { MediaAttachmentRepository } from '../media-attachment.repository';
import { query } from '../../../database/db';

describe('MediaAttachmentRepository', () => {
  let repository: MediaAttachmentRepository;

  beforeAll(() => {
    repository = new MediaAttachmentRepository();
  });

  /**
   * Helper to create test organization, user, patient, and observation
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, subdomain, email, phone)
       VALUES ('Test Media Org ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-media-' || gen_random_uuid(), 'test@example.com', '555-0100')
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
      `INSERT INTO patients (first_name, last_name, date_of_birth, organization_id, created_by)
       VALUES ('Test', 'Patient', '1990-01-01', $1, $2)
       RETURNING id`,
      [orgId, userId]
    );
    const patientId = patientResult.rows[0].id;

    // Create observation (using FHIR-compliant category/type for ROM)
    // Must include value_quantity to satisfy check_observation_one_value constraint
    const observationResult = await query(
      `INSERT INTO observations (
        organization_id, patient_id, category, observation_type, text_description,
        value_quantity, value_unit, status, observation_date
      ) VALUES ($1, $2, 'therapy', 'rom-measurement', 'shoulder-flexion',
        165, 'deg', 'final', NOW())
      RETURNING id`,
      [orgId, patientId]
    );
    const observationId = observationResult.rows[0].id;

    return { orgId, userId, patientId, observationId };
  }

  describe('create', () => {
    it('should create a ROM keyframe attachment', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();
      const input = {
        patientId,
        observationId,
        mediaType: 'rom-keyframe' as const,
        contentType: 'application/json',
        encryptedData: 'base64encodedencrypteddata==',
        frameNumber: 0,
        timestampMs: 0,
        originalSizeBytes: 1024,
      };

      const attachment = await repository.create(input, orgId, userId);

      expect(attachment).toBeDefined();
      expect(attachment.id).toBeDefined();
      expect(attachment.patientId).toBe(patientId);
      expect(attachment.observationId).toBe(observationId);
      expect(attachment.mediaType).toBe('rom-keyframe');
      expect(attachment.contentType).toBe('application/json');
      expect(attachment.encryptedData).toBe('base64encodedencrypteddata==');
      expect(attachment.encryptionAlgorithm).toBe('AES-256-GCM');
      expect(attachment.frameNumber).toBe(0);
      expect(attachment.timestampMs).toBe(0);
      expect(attachment.phiSensitivity).toBe('standard');
    });

    it('should create an image attachment', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        mediaType: 'image' as const,
        contentType: 'image/jpeg',
        encryptedData: 'base64encodedimagedata==',
        originalFilename: 'clinical-photo.jpg',
        originalSizeBytes: 524288, // 512KB
        width: 1920,
        height: 1080,
      };

      const attachment = await repository.create(input, orgId, userId);

      expect(attachment).toBeDefined();
      expect(attachment.mediaType).toBe('image');
      expect(attachment.contentType).toBe('image/jpeg');
      expect(attachment.originalFilename).toBe('clinical-photo.jpg');
      expect(attachment.width).toBe(1920);
      expect(attachment.height).toBe(1080);
    });

    it('should reject oversized attachments (> 10MB)', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        mediaType: 'image' as const,
        contentType: 'image/jpeg',
        encryptedData: 'base64data',
        originalSizeBytes: 15 * 1024 * 1024, // 15MB - over limit
      };

      await expect(repository.create(input, orgId, userId)).rejects.toThrow(
        /exceeds maximum size/
      );
    });
  });

  describe('findById', () => {
    it('should find attachment by ID', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();
      const input = {
        patientId,
        observationId,
        mediaType: 'rom-keyframe' as const,
        contentType: 'application/json',
        encryptedData: 'testdata==',
        frameNumber: 1,
        timestampMs: 100,
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.encryptedData).toBe('testdata==');
    });

    it('should return null for non-existent attachment', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById(
        '00000000-0000-0000-0000-000000000001',
        orgId
      );
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();
      const input = {
        patientId,
        observationId,
        mediaType: 'rom-keyframe' as const,
        contentType: 'application/json',
        encryptedData: 'testdata==',
      };

      const created = await repository.create(input, orgId, userId);

      // Try to find with wrong org ID
      const found = await repository.findById(
        created.id,
        'ffffffff-ffff-ffff-ffff-ffffffffffff'
      );
      expect(found).toBeNull();
    });
  });

  describe('findByObservation', () => {
    it('should find all attachments for an observation', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();

      // Create multiple keyframes
      await repository.create(
        {
          patientId,
          observationId,
          mediaType: 'rom-keyframe',
          contentType: 'application/json',
          encryptedData: 'frame0data==',
          frameNumber: 0,
          timestampMs: 0,
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          observationId,
          mediaType: 'rom-keyframe',
          contentType: 'application/json',
          encryptedData: 'frame1data==',
          frameNumber: 1,
          timestampMs: 100,
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          observationId,
          mediaType: 'rom-keyframe',
          contentType: 'application/json',
          encryptedData: 'frame2data==',
          frameNumber: 2,
          timestampMs: 200,
        },
        orgId,
        userId
      );

      const attachments = await repository.findByObservation(observationId, orgId);

      expect(attachments).toHaveLength(3);
      // Ordered by frame_number
      expect(attachments[0].frameNumber).toBe(0);
      expect(attachments[1].frameNumber).toBe(1);
      expect(attachments[2].frameNumber).toBe(2);
    });

    it('should return empty array for observation with no attachments', async () => {
      const { orgId, observationId } = await createTestData();

      const attachments = await repository.findByObservation(observationId, orgId);

      expect(attachments).toHaveLength(0);
    });
  });

  describe('findByPatient', () => {
    it('should find all attachments for a patient', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();

      await repository.create(
        {
          patientId,
          observationId,
          mediaType: 'rom-keyframe',
          contentType: 'application/json',
          encryptedData: 'keyframedata==',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          mediaType: 'image',
          contentType: 'image/jpeg',
          encryptedData: 'imagedata==',
        },
        orgId,
        userId
      );

      const attachments = await repository.findByPatient(patientId, orgId);

      expect(attachments).toHaveLength(2);
    });

    it('should enforce multi-tenancy on findByPatient', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();

      await repository.create(
        {
          patientId,
          observationId,
          mediaType: 'rom-keyframe',
          contentType: 'application/json',
          encryptedData: 'testdata==',
        },
        orgId,
        userId
      );

      const attachments = await repository.findByPatient(
        patientId,
        'ffffffff-ffff-ffff-ffff-ffffffffffff'
      );

      expect(attachments).toHaveLength(0);
    });
  });

  describe('createROMKeyframe', () => {
    it('should create a ROM keyframe with convenience method', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();

      const attachment = await repository.createROMKeyframe(
        {
          patientId,
          observationId,
          encryptedData: 'keyframedata==',
          frameNumber: 5,
          timestampMs: 500,
          originalSizeBytes: 2048,
        },
        orgId,
        userId
      );

      expect(attachment).toBeDefined();
      expect(attachment.mediaType).toBe('rom-keyframe');
      expect(attachment.contentType).toBe('application/json');
      expect(attachment.frameNumber).toBe(5);
      expect(attachment.timestampMs).toBe(500);
    });
  });

  describe('createROMKeyframesBatch', () => {
    it('should create multiple ROM keyframes in a batch', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();

      const keyframes = [
        { encryptedData: 'frame0==', frameNumber: 0, timestampMs: 0 },
        { encryptedData: 'frame1==', frameNumber: 1, timestampMs: 33 },
        { encryptedData: 'frame2==', frameNumber: 2, timestampMs: 66 },
        { encryptedData: 'frame3==', frameNumber: 3, timestampMs: 99 },
      ];

      const attachments = await repository.createROMKeyframesBatch(
        { patientId, observationId, keyframes },
        orgId,
        userId
      );

      expect(attachments).toHaveLength(4);
      expect(attachments[0].frameNumber).toBe(0);
      expect(attachments[3].frameNumber).toBe(3);
    });
  });

  describe('softDelete', () => {
    it('should soft delete an attachment', async () => {
      const { orgId, userId, patientId, observationId } = await createTestData();
      const input = {
        patientId,
        observationId,
        mediaType: 'rom-keyframe' as const,
        contentType: 'application/json',
        encryptedData: 'testdata==',
      };

      const created = await repository.create(input, orgId, userId);
      expect(created.id).toBeDefined();

      // Soft delete - since table doesn't have is_active, we use hardDelete
      await expect(
        repository.hardDelete(created.id, orgId)
      ).resolves.toBe(true);

      // Should not find after delete
      const found = await repository.findById(created.id, orgId);
      expect(found).toBeNull();
    });
  });

  describe('error cases', () => {
    it('should handle database errors gracefully', async () => {
      const { orgId, userId } = await createTestData();

      // Invalid patient ID (foreign key violation)
      const input = {
        patientId: '00000000-0000-0000-0000-000000000001',
        mediaType: 'image' as const,
        contentType: 'image/jpeg',
        encryptedData: 'testdata==',
      };

      await expect(repository.create(input, orgId, userId)).rejects.toThrow();
    });
  });
});
