/**
 * Encounter Repository Tests
 *
 * Tests for encounter repository with multi-tenancy isolation.
 */

import { encounterRepository } from '../encounter.repository';
import { query } from '../../../database/db';
import { CreateEncounterInput, UpdateEncounterInput } from '../encounter.types';

describe('EncounterRepository', () => {
  /**
   * Helper to create complete test data for encounters
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
       VALUES ('Test Clinic ' || gen_random_uuid(), 'SMALL_CLINIC', true, true, true)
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
       VALUES ('John', 'Doe', '1990-01-01', $1, $2, $2)
       RETURNING id`,
      [orgId, userId]
    );
    const patientId = patientResult.rows[0].id;

    // Create location
    const locationResult = await query(
      `INSERT INTO locations (organization_id, name, location_type, created_by)
       VALUES ($1, 'Main Clinic', 'outpatient-clinic', $2) RETURNING id`,
      [orgId, userId]
    );
    const locationId = locationResult.rows[0].id;

    // Create case
    const caseResult = await query(
      `INSERT INTO cases (organization_id, patient_id, case_name, status, start_date, created_by, updated_by)
       VALUES ($1, $2, 'Lower Back Pain', 'active', '2025-01-01', $3, $3) RETURNING id`,
      [orgId, patientId, userId]
    );
    const caseId = caseResult.rows[0].id;

    return { orgId, userId, patientId, locationId, caseId };
  }

  describe('create', () => {
    it('should create a new encounter', async () => {
      const { orgId, userId, patientId, locationId, caseId } = await createTestData();

      const input: CreateEncounterInput = {
        patientId: patientId,
        encounterClass: 'outpatient',
        encounterType: 'initial-evaluation',
        status: 'planned',
        periodStart: '2025-11-10T10:00:00Z',
        locationId: locationId,
        serviceType: 'PT',
        caseId: caseId,
        subjective: 'Patient reports lower back pain for 2 weeks.',
        objective: 'ROM: Limited lumbar flexion. Pain 7/10.',
        assessment: 'Acute lower back pain, likely muscular.',
        plan: 'Manual therapy, HEP, follow-up in 1 week.',
      };

      const encounter = await encounterRepository.create(input, orgId, userId);

      expect(encounter).toBeDefined();
      expect(encounter.id).toBeDefined();
      expect(encounter.organizationId).toBe(orgId);
      expect(encounter.patientId).toBe(patientId);
      expect(encounter.encounterClass).toBe('outpatient');
      expect(encounter.encounterType).toBe('initial-evaluation');
      expect(encounter.status).toBe('planned');
      expect(encounter.locationId).toBe(locationId);
      expect(encounter.serviceType).toBe('PT');
      expect(encounter.caseId).toBe(caseId);
      expect(encounter.subjective).toBe('Patient reports lower back pain for 2 weeks.');
      expect(encounter.objective).toBe('ROM: Limited lumbar flexion. Pain 7/10.');
      expect(encounter.assessment).toBe('Acute lower back pain, likely muscular.');
      expect(encounter.plan).toBe('Manual therapy, HEP, follow-up in 1 week.');
      expect(encounter.createdBy).toBe(userId);
    });

    it('should create encounter with minimal fields', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const input: CreateEncounterInput = {
        patientId: patientId,
        encounterClass: 'telehealth',
        periodStart: '2025-11-11T14:00:00Z',
      };

      const encounter = await encounterRepository.create(input, orgId, userId);

      expect(encounter).toBeDefined();
      expect(encounter.encounterClass).toBe('telehealth');
      expect(encounter.status).toBe('planned'); // Default status
      expect(encounter.encounterType).toBeUndefined();
      expect(encounter.subjective).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should find encounter by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      const input: CreateEncounterInput = {
        patientId,
        encounterClass: 'outpatient',
        periodStart: '2025-11-10T10:00:00Z',
      };
      const created = await encounterRepository.create(input, orgId, userId);

      // Find it
      const encounter = await encounterRepository.findById(created.id, orgId);

      expect(encounter).toBeDefined();
      expect(encounter?.id).toBe(created.id);
      expect(encounter?.patientId).toBe(patientId);
    });

    it('should return null for non-existent encounter', async () => {
      const { orgId } = await createTestData();

      const encounter = await encounterRepository.findById(
        '00000000-0000-0000-0000-000000000000',
        orgId
      );

      expect(encounter).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      const input: CreateEncounterInput = {
        patientId,
        encounterClass: 'outpatient',
        periodStart: '2025-11-10T10:00:00Z',
      };
      const created = await encounterRepository.create(input, orgId, userId);

      // Try to find with wrong org
      const encounter = await encounterRepository.findById(
        created.id,
        '00000000-0000-0000-0000-000000000000'
      );

      expect(encounter).toBeNull();
    });
  });

  describe('update', () => {
    it('should update encounter fields', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      const input: CreateEncounterInput = {
        patientId,
        encounterClass: 'outpatient',
        status: 'planned',
        periodStart: '2025-11-10T10:00:00Z',
        subjective: 'Original subjective',
        objective: 'Original objective',
      };
      const created = await encounterRepository.create(input, orgId, userId);

      // Update it
      const updateInput: UpdateEncounterInput = {
        status: 'in-progress',
        subjective: 'Updated: Patient now reports pain 5/10.',
        objective: 'Updated: ROM improving.',
      };
      const encounter = await encounterRepository.update(
        created.id,
        updateInput,
        orgId,
        userId
      );

      expect(encounter.status).toBe('in-progress');
      expect(encounter.subjective).toBe('Updated: Patient now reports pain 5/10.');
      expect(encounter.objective).toBe('Updated: ROM improving.');
    });

    it('should throw NotFoundError for non-existent encounter', async () => {
      const { orgId, userId } = await createTestData();

      const input: UpdateEncounterInput = { status: 'finished' };

      await expect(
        encounterRepository.update(
          '00000000-0000-0000-0000-000000000000',
          input,
          orgId,
          userId
        )
      ).rejects.toThrow('Encounter with id 00000000-0000-0000-0000-000000000000 not found');
    });

    it('should enforce multi-tenancy on update', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      const input: CreateEncounterInput = {
        patientId,
        encounterClass: 'outpatient',
        periodStart: '2025-11-10T10:00:00Z',
      };
      const created = await encounterRepository.create(input, orgId, userId);

      // Try to update with wrong org
      const updateInput: UpdateEncounterInput = { status: 'finished' };
      await expect(
        encounterRepository.update(
          created.id,
          updateInput,
          '00000000-0000-0000-0000-000000000000',
          userId
        )
      ).rejects.toThrow('not found');
    });
  });

  describe('findByPatient', () => {
    it('should find encounters for a patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create 2 encounters for the patient
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'telehealth',
          periodStart: '2025-11-11T14:00:00Z',
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByPatient(
        patientId,
        orgId
      );

      expect(encounters.length).toBeGreaterThan(0);
      expect(encounters.every((e) => e.patientId === patientId)).toBe(true);
      expect(encounters.every((e) => e.organizationId === orgId)).toBe(true);
    });

    it('should filter by status', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters with different statuses
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in-progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'finished',
          periodStart: '2025-11-11T10:00:00Z',
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByPatient(
        patientId,
        orgId,
        { status: 'in-progress' }
      );

      expect(encounters.every((e) => e.status === 'in-progress')).toBe(true);
    });

    it('should filter by encounter class', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters with different classes
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'telehealth',
          periodStart: '2025-11-11T10:00:00Z',
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByPatient(
        patientId,
        orgId,
        { encounterClass: 'telehealth' }
      );

      expect(encounters.every((e) => e.encounterClass === 'telehealth')).toBe(true);
    });

    it('should enforce multi-tenancy', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      // Try to find with wrong org
      const encounters = await encounterRepository.findByPatient(
        patientId,
        '00000000-0000-0000-0000-000000000000'
      );

      expect(encounters.length).toBe(0);
    });
  });

  describe('findByOrganization', () => {
    it('should find all encounters for organization', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByOrganization(orgId);

      expect(encounters.length).toBeGreaterThan(0);
      expect(encounters.every((e) => e.organizationId === orgId)).toBe(true);
    });

    it('should filter by case', async () => {
      const { orgId, userId, patientId, caseId } = await createTestData();

      // Create encounter with case
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
          caseId,
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByOrganization(orgId, {
        caseId: caseId,
      });

      expect(encounters.every((e) => e.caseId === caseId)).toBe(true);
    });

    it('should filter by location', async () => {
      const { orgId, userId, patientId, locationId } = await createTestData();

      // Create encounter with location
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
          locationId,
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByOrganization(orgId, {
        locationId: locationId,
      });

      expect(encounters.every((e) => e.locationId === locationId)).toBe(true);
    });
  });

  describe('findByCase', () => {
    it('should find encounters for a case', async () => {
      const { orgId, userId, patientId, caseId } = await createTestData();

      // Create encounters for the case
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
          caseId,
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByCase(
        caseId,
        orgId
      );

      expect(encounters.length).toBeGreaterThan(0);
      expect(encounters.every((e) => e.caseId === caseId)).toBe(true);
    });
  });

  describe('findByLocation', () => {
    it('should find encounters for a location', async () => {
      const { orgId, userId, patientId, locationId } = await createTestData();

      // Create encounters for the location
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
          locationId,
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByLocation(
        locationId,
        orgId
      );

      expect(encounters.length).toBeGreaterThan(0);
      expect(encounters.every((e) => e.locationId === locationId)).toBe(true);
    });
  });

  describe('findByClinician', () => {
    it('should find encounters created by clinician', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters by this clinician
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findByClinician(
        userId,
        orgId
      );

      expect(encounters.length).toBeGreaterThan(0);
      expect(encounters.every((e) => e.createdBy === userId)).toBe(true);
    });
  });

  describe('count', () => {
    it('should count all encounters', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      const count = await encounterRepository.countWithFilters(orgId);

      expect(count).toBeGreaterThan(0);
    });

    it('should count with filters', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters with different statuses
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in-progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      const count = await encounterRepository.countWithFilters(orgId, {
        status: 'in-progress',
      });

      expect(count).toBeGreaterThanOrEqual(0);
    });
  });

  describe('delete', () => {
    it('should delete encounter', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      const input: CreateEncounterInput = {
        patientId: patientId,
        encounterClass: 'outpatient',
        periodStart: '2025-11-12T09:00:00Z',
      };
      const encounter = await encounterRepository.create(input, orgId, userId);
      const encounterId = encounter.id;

      // Delete it
      await encounterRepository.hardDelete(encounterId, orgId, 'Encounter');

      // Verify it's gone
      const found = await encounterRepository.findById(encounterId, orgId);
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy on delete', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter
      const input: CreateEncounterInput = {
        patientId,
        encounterClass: 'outpatient',
        periodStart: '2025-11-12T09:00:00Z',
      };
      const encounter = await encounterRepository.create(input, orgId, userId);

      // Try to delete with wrong org ID
      await expect(
        encounterRepository.hardDelete(
          encounter.id,
          '00000000-0000-0000-0000-000000000000',
          'Encounter'
        )
      ).rejects.toThrow('not found');
    });
  });
});
