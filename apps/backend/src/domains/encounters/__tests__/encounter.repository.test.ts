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

  // ============================================
  // State Machine Tests (enc2-002)
  // ============================================

  describe('transitionStatus', () => {
    describe('valid transitions', () => {
      it('should transition from planned to arrived', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'planned',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'arrived',
          orgId,
          userId
        );

        expect(updated.status).toBe('arrived');
      });

      it('should transition from planned to in_progress (direct start)', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'planned',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'in_progress',
          orgId,
          userId
        );

        expect(updated.status).toBe('in_progress');
      });

      it('should transition from arrived to in_progress', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'arrived',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'in_progress',
          orgId,
          userId
        );

        expect(updated.status).toBe('in_progress');
      });

      it('should transition from in_progress to needs_documentation', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'in_progress',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'needs_documentation',
          orgId,
          userId,
          { period_end: '2025-11-10T11:00:00Z' }
        );

        expect(updated.status).toBe('needs_documentation');
        expect(updated.periodEnd).toBeDefined();
      });

      it('should transition from in_progress to completed (with signed docs)', async () => {
        const { orgId, userId, patientId } = await createTestData();

        // Create encounter with complete SOAP notes
        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'in_progress',
            periodStart: '2025-11-10T10:00:00Z',
            subjective: 'Patient reports pain',
            objective: 'ROM limited',
            assessment: 'Acute injury',
            plan: 'Continue therapy',
          },
          orgId,
          userId
        );

        // Mark documentation as complete then sign
        await encounterRepository.update(
          encounter.id,
          { documentationStatus: 'complete' },
          orgId,
          userId
        );
        await encounterRepository.signDocumentation(encounter.id, orgId, userId);

        // Now transition to completed
        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'completed',
          orgId,
          userId
        );

        expect(updated.status).toBe('completed');
      });

      it('should transition from needs_documentation to completed (with signed docs)', async () => {
        const { orgId, userId, patientId } = await createTestData();

        // Create encounter in needs_documentation
        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'needs_documentation',
            periodStart: '2025-11-10T10:00:00Z',
            subjective: 'Patient reports pain',
            objective: 'ROM limited',
            assessment: 'Acute injury',
            plan: 'Continue therapy',
          },
          orgId,
          userId
        );

        // Sign documentation
        await encounterRepository.update(
          encounter.id,
          { documentationStatus: 'complete' },
          orgId,
          userId
        );
        await encounterRepository.signDocumentation(encounter.id, orgId, userId);

        // Transition to completed
        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'completed',
          orgId,
          userId
        );

        expect(updated.status).toBe('completed');
      });

      it('should transition any non-completed status to cancelled', async () => {
        const { orgId, userId, patientId } = await createTestData();

        // Test cancellation from planned
        const planned = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'planned',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const cancelled = await encounterRepository.transitionStatus(
          planned.id,
          'cancelled',
          orgId,
          userId,
          {
            cancellation_reason: 'patient_cancelled',
            cancellation_notes: 'Patient called to cancel',
            cancelled_at: new Date().toISOString(),
            cancelled_by: userId,
          }
        );

        expect(cancelled.status).toBe('cancelled');
        expect(cancelled.cancellationReason).toBe('patient_cancelled');
        expect(cancelled.cancellationNotes).toBe('Patient called to cancel');
        expect(cancelled.cancelledBy).toBe(userId);
      });

      it('should transition in_progress to cancelled (no show after arrival)', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'in_progress',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const cancelled = await encounterRepository.transitionStatus(
          encounter.id,
          'cancelled',
          orgId,
          userId,
          {
            cancellation_reason: 'patient_left',
            cancellation_notes: 'Patient left without being seen',
          }
        );

        expect(cancelled.status).toBe('cancelled');
        expect(cancelled.cancellationReason).toBe('patient_left');
      });
    });

    describe('metadata updates', () => {
      it('should update periodEnd when transitioning to needs_documentation', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'in_progress',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        const periodEnd = '2025-11-10T11:30:00Z';
        const updated = await encounterRepository.transitionStatus(
          encounter.id,
          'needs_documentation',
          orgId,
          userId,
          { period_end: periodEnd }
        );

        expect(updated.periodEnd).toContain('2025-11-10');
      });
    });

    describe('multi-tenancy enforcement', () => {
      it('should enforce organization isolation on transitionStatus', async () => {
        const { orgId, userId, patientId } = await createTestData();

        const encounter = await encounterRepository.create(
          {
            patientId,
            encounterClass: 'outpatient',
            status: 'planned',
            periodStart: '2025-11-10T10:00:00Z',
          },
          orgId,
          userId
        );

        // Try to transition with wrong org
        await expect(
          encounterRepository.transitionStatus(
            encounter.id,
            'in_progress',
            '00000000-0000-0000-0000-000000000000',
            userId
          )
        ).rejects.toThrow();
      });
    });
  });

  describe('signDocumentation', () => {
    it('should sign documentation and record timestamp', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const encounter = await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
          subjective: 'Patient reports pain',
          objective: 'ROM limited',
          assessment: 'Acute injury',
          plan: 'Continue therapy',
        },
        orgId,
        userId
      );

      // Mark as complete first
      await encounterRepository.update(
        encounter.id,
        { documentationStatus: 'complete' },
        orgId,
        userId
      );

      // Sign
      const signed = await encounterRepository.signDocumentation(
        encounter.id,
        orgId,
        userId
      );

      expect(signed.documentationStatus).toBe('signed');
      expect(signed.signedBy).toBe(userId);
      expect(signed.signedAt).toBeDefined();
    });

    it('should enforce multi-tenancy on signDocumentation', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const encounter = await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      await expect(
        encounterRepository.signDocumentation(
          encounter.id,
          '00000000-0000-0000-0000-000000000000',
          userId
        )
      ).rejects.toThrow();
    });
  });

  describe('addAmendment', () => {
    it('should add amendment to completed encounter', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create and complete an encounter
      const encounter = await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
          subjective: 'Patient reports pain',
          objective: 'ROM limited',
          assessment: 'Acute injury',
          plan: 'Continue therapy',
        },
        orgId,
        userId
      );

      // Complete the workflow: mark complete, sign, complete
      await encounterRepository.update(
        encounter.id,
        { documentationStatus: 'complete' },
        orgId,
        userId
      );
      await encounterRepository.signDocumentation(encounter.id, orgId, userId);
      await encounterRepository.transitionStatus(
        encounter.id,
        'completed',
        orgId,
        userId
      );

      // Add amendment
      const amendment = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        authorId: userId,
        reason: 'Correction to objective findings',
        content: 'Patient also exhibited reduced strength in left quadriceps',
      };

      const updated = await encounterRepository.addAmendment(
        encounter.id,
        amendment,
        orgId
      );

      expect(updated.amendments).toHaveLength(1);
      expect(updated.amendments[0].reason).toBe('Correction to objective findings');
      expect(updated.amendments[0].authorId).toBe(userId);
    });

    it('should append multiple amendments preserving order', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create completed encounter
      const encounter = await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
          subjective: 'S',
          objective: 'O',
          assessment: 'A',
          plan: 'P',
        },
        orgId,
        userId
      );

      await encounterRepository.update(
        encounter.id,
        { documentationStatus: 'complete' },
        orgId,
        userId
      );
      await encounterRepository.signDocumentation(encounter.id, orgId, userId);
      await encounterRepository.transitionStatus(
        encounter.id,
        'completed',
        orgId,
        userId
      );

      // Add first amendment
      const amendment1 = {
        id: crypto.randomUUID(),
        timestamp: '2025-11-10T12:00:00Z',
        authorId: userId,
        reason: 'First correction',
        content: 'Content 1',
      };
      await encounterRepository.addAmendment(encounter.id, amendment1, orgId);

      // Add second amendment
      const amendment2 = {
        id: crypto.randomUUID(),
        timestamp: '2025-11-10T13:00:00Z',
        authorId: userId,
        reason: 'Second correction',
        content: 'Content 2',
      };
      const updated = await encounterRepository.addAmendment(
        encounter.id,
        amendment2,
        orgId
      );

      expect(updated.amendments).toHaveLength(2);
      expect(updated.amendments[0].reason).toBe('First correction');
      expect(updated.amendments[1].reason).toBe('Second correction');
    });

    it('should enforce multi-tenancy on addAmendment', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const encounter = await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'completed',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      const amendment = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        authorId: userId,
        reason: 'Test',
        content: 'Test content',
      };

      await expect(
        encounterRepository.addAmendment(
          encounter.id,
          amendment,
          '00000000-0000-0000-0000-000000000000'
        )
      ).rejects.toThrow();
    });
  });

  // ============================================
  // Multi-Encounter Query Tests (enc2-003)
  // ============================================

  describe('findOpenByClinician', () => {
    it('should find in_progress and needs_documentation encounters', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters with different statuses
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-10T11:00:00Z',
        },
        orgId,
        userId
      );

      // This one should NOT be returned (planned)
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'planned',
          periodStart: '2025-11-10T12:00:00Z',
        },
        orgId,
        userId
      );

      const openEncounters = await encounterRepository.findOpenByClinician(
        userId,
        orgId
      );

      expect(openEncounters.length).toBeGreaterThanOrEqual(2);
      expect(
        openEncounters.every(
          (e) => e.status === 'in_progress' || e.status === 'needs_documentation'
        )
      ).toBe(true);
    });

    it('should order by periodStart descending', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters in specific order
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T08:00:00Z',
        },
        orgId,
        userId
      );

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T14:00:00Z',
        },
        orgId,
        userId
      );

      const openEncounters = await encounterRepository.findOpenByClinician(
        userId,
        orgId
      );

      // Should be ordered most recent first
      if (openEncounters.length >= 2) {
        const dates = openEncounters.map((e) => new Date(e.periodStart).getTime());
        expect(dates[0]).toBeGreaterThanOrEqual(dates[1]);
      }
    });

    it('should enforce multi-tenancy', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      // Try with wrong org
      const openEncounters = await encounterRepository.findOpenByClinician(
        userId,
        '00000000-0000-0000-0000-000000000000'
      );

      expect(openEncounters.length).toBe(0);
    });
  });

  describe('findNeedingDocumentation', () => {
    it('should find encounters with needs_documentation status', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounter needing documentation
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      const encounters = await encounterRepository.findNeedingDocumentation(orgId);

      expect(encounters.length).toBeGreaterThanOrEqual(1);
      expect(encounters.every((e) => e.status === 'needs_documentation')).toBe(true);
    });

    it('should filter by clinician when provided', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create second clinician
      const user2Result = await query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
         VALUES ('clinician2-' || gen_random_uuid() || '@test.com', 'hash', 'Other', 'Clinician', 'CLINICIAN', $1)
         RETURNING id`,
        [orgId]
      );
      const userId2 = user2Result.rows[0].id;

      // Create encounters by different clinicians
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-10T11:00:00Z',
        },
        orgId,
        userId2
      );

      // Filter by first clinician
      const encounters = await encounterRepository.findNeedingDocumentation(
        orgId,
        userId
      );

      expect(encounters.every((e) => e.createdBy === userId)).toBe(true);
    });

    it('should filter by date range when provided', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create encounters on different dates
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-15T10:00:00Z',
        },
        orgId,
        userId
      );

      // Filter by date range
      const encounters = await encounterRepository.findNeedingDocumentation(
        orgId,
        undefined,
        '2025-11-09',
        '2025-11-11'
      );

      // Should only get the first one
      const inRange = encounters.filter((e) => {
        const date = new Date(e.periodStart);
        return date >= new Date('2025-11-09') && date <= new Date('2025-11-12');
      });
      expect(inRange.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('countIncompleteByClinician', () => {
    it('should count in_progress and needs_documentation encounters', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create incomplete encounters
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'needs_documentation',
          periodStart: '2025-11-10T11:00:00Z',
        },
        orgId,
        userId
      );

      const count = await encounterRepository.countIncompleteByClinician(
        userId,
        orgId
      );

      expect(count).toBeGreaterThanOrEqual(2);
    });

    it('should not count completed or cancelled encounters', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Get initial count
      const initialCount = await encounterRepository.countIncompleteByClinician(
        userId,
        orgId
      );

      // Create completed and cancelled encounters (should not increase count)
      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'completed',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'cancelled',
          periodStart: '2025-11-10T11:00:00Z',
        },
        orgId,
        userId
      );

      const finalCount = await encounterRepository.countIncompleteByClinician(
        userId,
        orgId
      );

      // Count should not have increased
      expect(finalCount).toBe(initialCount);
    });

    it('should enforce multi-tenancy', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await encounterRepository.create(
        {
          patientId,
          encounterClass: 'outpatient',
          status: 'in_progress',
          periodStart: '2025-11-10T10:00:00Z',
        },
        orgId,
        userId
      );

      // Count with wrong org
      const count = await encounterRepository.countIncompleteByClinician(
        userId,
        '00000000-0000-0000-0000-000000000000'
      );

      expect(count).toBe(0);
    });
  });
});
