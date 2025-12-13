/**
 * Observation Repository Tests
 *
 * Tests the observation repository CRUD operations and ROM-specific functionality.
 * Covers multi-tenancy, batch operations, and query filters.
 */

import { ObservationRepository } from '../observation.repository';
import { query } from '../../../database/db';

describe('ObservationRepository', () => {
  let repository: ObservationRepository;

  beforeAll(() => {
    repository = new ObservationRepository();
  });

  /**
   * Helper to create test organization, user, and patient for each test
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, subdomain, email, phone)
       VALUES ('Test Observation Org ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-obs-' || gen_random_uuid(), 'test@example.com', '555-0100')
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

    return { orgId, userId, patientId };
  }

  describe('create', () => {
    it('should create a ROM observation with full data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'shoulder-flexion',
        valueQuantity: 165,
        valueUnit: 'deg',
        interpretation: 'normal' as const,
        bodySite: 'Shoulder',
        laterality: 'left' as const,
        observationDate: '2024-01-15T10:30:00.000Z',
        notes: 'Patient achieved full range with mild discomfort',
      };

      const observation = await repository.create(input, orgId, userId);

      expect(observation).toBeDefined();
      expect(observation.id).toBeDefined();
      expect(observation.patientId).toBe(patientId);
      expect(observation.category).toBe('therapy');
      expect(observation.observationType).toBe('rom-measurement');
      expect(observation.valueQuantity).toBe(165);
      expect(observation.valueUnit).toBe('deg');
      expect(observation.interpretation).toBe('normal');
      expect(observation.bodySite).toBe('Shoulder');
      expect(observation.laterality).toBe('left');
      expect(observation.status).toBe('final');
      expect(observation.organizationId).toBe(orgId);
    });

    it('should create an observation with minimal data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'knee-flexion',
        valueQuantity: 120,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      const observation = await repository.create(input, orgId, userId);

      expect(observation).toBeDefined();
      expect(observation.category).toBe('therapy');
      expect(observation.observationType).toBe('rom-measurement');
      expect(observation.textDescription).toBe('knee-flexion');
      expect(observation.valueQuantity).toBe(120);
      expect(observation.status).toBe('final');
      expect(observation.interpretation).toBeUndefined();
    });

    it('should create observation with SNOMED/LOINC codes', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'shoulder-flexion',
        loincCode: '41967-5',
        loincDisplay: 'Shoulder flexion ROM',
        snomedCode: '299308007',
        snomedDisplay: 'Examination of shoulder - loss of range of motion',
        valueQuantity: 90,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      const observation = await repository.create(input, orgId, userId);

      expect(observation.loincCode).toBe('41967-5');
      expect(observation.loincDisplay).toBe('Shoulder flexion ROM');
      expect(observation.snomedCode).toBe('299308007');
    });
  });

  describe('findById', () => {
    it('should find observation by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'elbow-flexion',
        valueQuantity: 140,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.observationType).toBe('rom-measurement');
      expect(found?.textDescription).toBe('elbow-flexion');
    });

    it('should return null for non-existent observation', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById(
        '00000000-0000-0000-0000-000000000001',
        orgId
      );
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'hip-flexion',
        valueQuantity: 110,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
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

  describe('findByPatient', () => {
    it('should find all observations for a patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 160,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:30:00.000Z',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-abduction',
          valueQuantity: 170,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:35:00.000Z',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'knee-flexion',
          valueQuantity: 135,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:40:00.000Z',
        },
        orgId,
        userId
      );

      const observations = await repository.findByPatient(patientId, orgId);

      expect(observations).toHaveLength(3);
      // Most recent first
      expect(observations[0].textDescription).toBe('knee-flexion');
    });

    it('should return empty array for patient with no observations', async () => {
      const { orgId, patientId } = await createTestData();

      const observations = await repository.findByPatient(patientId, orgId);

      expect(observations).toHaveLength(0);
    });

    it('should enforce multi-tenancy on findByPatient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 160,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:30:00.000Z',
        },
        orgId,
        userId
      );

      const observations = await repository.findByPatient(
        patientId,
        'ffffffff-ffff-ffff-ffff-ffffffffffff'
      );

      expect(observations).toHaveLength(0);
    });
  });

  describe('findByCategory', () => {
    it('should filter observations by category', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create ROM observations
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 160,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:30:00.000Z',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'knee-flexion',
          valueQuantity: 135,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:35:00.000Z',
        },
        orgId,
        userId
      );

      // Create vital signs observation (observation_type must be from valid list)
      await repository.create(
        {
          patientId,
          category: 'vital-signs',
          observationType: 'vital-signs', // Valid type per database constraint
          textDescription: 'blood-pressure',
          valueString: '120/80',
          observationDate: '2024-01-15T10:40:00.000Z',
        },
        orgId,
        userId
      );

      const romObservations = await repository.findByCategory(
        patientId,
        'therapy',
        orgId
      );

      expect(romObservations).toHaveLength(2);
      expect(
        romObservations.every((obs) => obs.category === 'therapy')
      ).toBe(true);
    });

    it('should return empty array when no observations match category', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 160,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:30:00.000Z',
        },
        orgId,
        userId
      );

      const vitalSigns = await repository.findByCategory(
        patientId,
        'vital-signs',
        orgId
      );

      expect(vitalSigns).toHaveLength(0);
    });
  });

  describe('findByDateRange', () => {
    it('should filter observations by date range', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create observations across multiple dates
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 160,
          valueUnit: 'deg',
          observationDate: '2024-01-10T10:00:00.000Z',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 165,
          valueUnit: 'deg',
          observationDate: '2024-01-15T10:00:00.000Z',
        },
        orgId,
        userId
      );
      await repository.create(
        {
          patientId,
          category: 'therapy',
          observationType: 'rom-measurement',
          textDescription: 'shoulder-flexion',
          valueQuantity: 170,
          valueUnit: 'deg',
          observationDate: '2024-01-20T10:00:00.000Z',
        },
        orgId,
        userId
      );

      const observations = await repository.findByDateRange(
        patientId,
        '2024-01-12',
        '2024-01-18',
        orgId
      );

      expect(observations).toHaveLength(1);
      expect(observations[0].valueQuantity).toBe(165);
    });
  });

  describe('createROMObservation', () => {
    it('should create a ROM observation with convenience method', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const observation = await repository.createROMObservation(
        {
          patientId,
          movementType: 'shoulder-flexion',
          angle: 165,
          interpretation: 'normal',
          bodySite: 'Shoulder',
          laterality: 'left',
          observationDate: '2024-01-15T10:30:00.000Z',
          notes: 'Good range achieved',
        },
        orgId,
        userId
      );

      expect(observation).toBeDefined();
      expect(observation.category).toBe('therapy');
      expect(observation.observationType).toBe('rom-measurement');
      expect(observation.textDescription).toBe('shoulder-flexion');
      expect(observation.valueQuantity).toBe(165);
      expect(observation.valueUnit).toBe('deg');
      expect(observation.interpretation).toBe('normal');
    });
  });

  describe('createROMAssessment (batch)', () => {
    it('should create multiple ROM observations in a batch', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const measurements = [
        {
          patientId,
          movementType: 'shoulder-flexion',
          angle: 165,
          interpretation: 'normal' as const,
          laterality: 'left' as const,
          observationDate: '2024-01-15T10:30:00.000Z',
        },
        {
          patientId,
          movementType: 'shoulder-abduction',
          angle: 170,
          interpretation: 'normal' as const,
          laterality: 'left' as const,
          observationDate: '2024-01-15T10:31:00.000Z',
        },
        {
          patientId,
          movementType: 'knee-flexion',
          angle: 90,
          interpretation: 'limited' as const,
          laterality: 'right' as const,
          observationDate: '2024-01-15T10:32:00.000Z',
        },
      ];

      const observations = await repository.createROMAssessment(
        { patientId, measurements },
        orgId,
        userId
      );

      expect(observations).toHaveLength(3);
      expect(observations[0].textDescription).toBe('shoulder-flexion');
      expect(observations[1].textDescription).toBe('shoulder-abduction');
      expect(observations[2].textDescription).toBe('knee-flexion');
      expect(observations[2].interpretation).toBe('limited');
    });

    it('should create batch with encounter association', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create an encounter (using correct column names per schema)
      const encounterResult = await query(
        `INSERT INTO encounters (
          organization_id, patient_id, encounter_class, encounter_type, status, period_start, created_by
        ) VALUES ($1, $2, 'outpatient', 'follow-up', 'in-progress', '2024-01-15T10:00:00.000Z', $3)
        RETURNING id`,
        [orgId, patientId, userId]
      );
      const encounterId = encounterResult.rows[0].id;

      const measurements = [
        {
          patientId,
          movementType: 'shoulder-flexion',
          angle: 165,
          observationDate: '2024-01-15T10:30:00.000Z',
        },
      ];

      const observations = await repository.createROMAssessment(
        { patientId, encounterId, measurements },
        orgId,
        userId
      );

      expect(observations).toHaveLength(1);
      expect(observations[0].encounterId).toBe(encounterId);
    });
  });

  describe('update', () => {
    it('should update observation data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'shoulder-flexion',
        valueQuantity: 160,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      const created = await repository.create(input, orgId, userId);

      const updated = await repository.updateObservation(
        created.id,
        {
          valueQuantity: 165,
          interpretation: 'normal',
          notes: 'Updated measurement after re-evaluation',
        },
        orgId,
        userId
      );

      expect(updated.id).toBe(created.id);
      expect(updated.valueQuantity).toBe(165);
      expect(updated.interpretation).toBe('normal');
      expect(updated.notes).toBe('Updated measurement after re-evaluation');
      expect(updated.observationType).toBe('rom-measurement'); // Unchanged
    });

    it('should update observation status', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'shoulder-flexion',
        valueQuantity: 160,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      const created = await repository.create(input, orgId, userId);
      expect(created.status).toBe('final');

      const updated = await repository.updateObservation(
        created.id,
        { status: 'amended' },
        orgId,
        userId
      );

      expect(updated.status).toBe('amended');
    });

    it('should enforce multi-tenancy on update', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'shoulder-flexion',
        valueQuantity: 160,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      const created = await repository.create(input, orgId, userId);

      await expect(
        repository.updateObservation(
          created.id,
          { valueQuantity: 170 },
          'ffffffff-ffff-ffff-ffff-ffffffffffff',
          userId
        )
      ).rejects.toThrow();
    });
  });

  describe('error cases', () => {
    it('should handle database errors gracefully', async () => {
      const { orgId, userId } = await createTestData();

      // Invalid patient ID (foreign key violation)
      const input = {
        patientId: '00000000-0000-0000-0000-000000000001',
        category: 'therapy',
        observationType: 'rom-measurement',
        textDescription: 'shoulder-flexion',
        valueQuantity: 160,
        valueUnit: 'deg',
        observationDate: '2024-01-15T10:30:00.000Z',
      };

      await expect(repository.create(input, orgId, userId)).rejects.toThrow();
    });
  });
});
