/**
 * Medication Repository Tests
 *
 * Tests the medication repository CRUD operations and medication management functionality.
 */

import { MedicationRepository } from '../medication.repository';
import { MedicationStatus } from '../medication.types';
import { query } from '../../../database/db';

describe('MedicationRepository', () => {
  let repository: MedicationRepository;

  beforeAll(() => {
    repository = new MedicationRepository();
  });

  /**
   * Helper to create test organization, user, and patient for each test
   */
  async function createTestData() {
    // Create organization (5 columns required)
    const orgResult = await query(
      `INSERT INTO organizations (name, type, subdomain, email, phone)
       VALUES ('Test Medication Org ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-med-' || gen_random_uuid(), 'test@example.com', '555-0100')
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

    // Create patient (minimal required fields)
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
    it('should create a new medication with full data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Ibuprofen 600mg',
        rxnormCode: '310965',
        rxnormDisplay: 'Ibuprofen 600 MG Oral Tablet',
        dosageText: 'Take 1 tablet by mouth every 6 hours as needed for pain',
        doseValue: 1,
        doseUnit: 'tablet',
        frequencyValue: 1,
        frequencyPeriod: 6,
        frequencyPeriodUnit: 'h',
        route: 'oral',
        effectiveStartDate: '2024-01-15',
      };

      const medication = await repository.create(input, orgId, userId);

      expect(medication).toBeDefined();
      expect(medication.id).toBeDefined();
      expect(medication.patientId).toBe(patientId);
      expect(medication.textDescription).toBe('Ibuprofen 600mg');
      expect(medication.rxnormCode).toBe('310965');
      expect(medication.status).toBe(MedicationStatus.ACTIVE);
      expect(medication.doseValue).toBe(1);
      expect(medication.doseUnit).toBe('tablet');
      expect(medication.organizationId).toBe(orgId);
      expect(medication.recordedBy).toBe(userId);
    });

    it('should create a medication with minimal data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Aspirin 81mg daily',
      };

      const medication = await repository.create(input, orgId, userId);

      expect(medication).toBeDefined();
      expect(medication.textDescription).toBe('Aspirin 81mg daily');
      expect(medication.status).toBe(MedicationStatus.ACTIVE);
      expect(medication.rxnormCode).toBeUndefined();
      expect(medication.dosageText).toBeUndefined();
    });

    it('should create medication with PT-relevant drugs (NSAIDs, muscle relaxants)', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Cyclobenzaprine 10mg',
        rxnormCode: '197591',
        dosageText: 'Take 1 tablet by mouth at bedtime',
        route: 'oral',
      };

      const medication = await repository.create(input, orgId, userId);

      expect(medication.textDescription).toBe('Cyclobenzaprine 10mg');
      expect(medication.route).toBe('oral');
    });
  });

  describe('findById', () => {
    it('should find medication by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Lisinopril 10mg',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.textDescription).toBe('Lisinopril 10mg');
    });

    it('should return null for non-existent medication', async () => {
      const { orgId } = await createTestData();
      const found = await repository.findById('00000000-0000-0000-0000-000000000001', orgId);
      expect(found).toBeNull();
    });

    it('should enforce multi-tenancy (wrong org)', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Metformin 500mg',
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

  describe('update', () => {
    it('should update medication data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Atorvastatin 20mg',
        doseValue: 20,
        doseUnit: 'mg',
      };

      const created = await repository.create(input, orgId, userId);

      const updateData = {
        doseValue: 40,
        dosageText: 'Take 1 tablet by mouth daily at bedtime',
      };

      const updated = await repository.updateMedication(created.id, updateData, orgId, userId);

      expect(updated.id).toBe(created.id);
      expect(updated.doseValue).toBe(40);
      expect(updated.dosageText).toBe('Take 1 tablet by mouth daily at bedtime');
      expect(updated.textDescription).toBe('Atorvastatin 20mg'); // Unchanged
    });

    it('should enforce multi-tenancy on update', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        textDescription: 'Gabapentin 300mg',
      };

      const created = await repository.create(input, orgId, userId);

      const updateData = { doseValue: 600 };

      await expect(
        repository.updateMedication(created.id, updateData, 'ffffffff-ffff-ffff-ffff-ffffffffffff', userId)
      ).rejects.toThrow();
    });
  });

  describe('findByPatient', () => {
    it('should find all medications for a patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, textDescription: 'Medication 1' },
        orgId,
        userId
      );
      await repository.create(
        { patientId, textDescription: 'Medication 2' },
        orgId,
        userId
      );
      await repository.create(
        { patientId, textDescription: 'Medication 3' },
        orgId,
        userId
      );

      const medications = await repository.findByPatient(patientId, orgId);

      expect(medications).toHaveLength(3);
      expect(medications[0].textDescription).toBe('Medication 3'); // Most recent first
    });

    it('should return empty array for patient with no medications', async () => {
      const { orgId, patientId } = await createTestData();

      const medications = await repository.findByPatient(patientId, orgId);

      expect(medications).toHaveLength(0);
    });

    it('should enforce multi-tenancy on findByPatient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        { patientId, textDescription: 'Test Medication' },
        orgId,
        userId
      );

      const medications = await repository.findByPatient(
        patientId,
        'ffffffff-ffff-ffff-ffff-ffffffffffff'
      );

      expect(medications).toHaveLength(0);
    });
  });

  describe('findActive', () => {
    it('should find only active medications', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create active medication
      await repository.create(
        { patientId, textDescription: 'Active Med 1' },
        orgId,
        userId
      );

      // Create another active medication
      await repository.create(
        { patientId, textDescription: 'Active Med 2' },
        orgId,
        userId
      );

      // Create stopped medication
      const stopped = await repository.create(
        { patientId, textDescription: 'Stopped Med' },
        orgId,
        userId
      );
      await repository.updateStatus(
        stopped.id,
        MedicationStatus.STOPPED,
        '2024-01-15',
        orgId
      );

      // Create completed medication
      const completed = await repository.create(
        { patientId, textDescription: 'Completed Med' },
        orgId,
        userId
      );
      await repository.updateStatus(
        completed.id,
        MedicationStatus.COMPLETED,
        '2024-01-20',
        orgId
      );

      const activeMedications = await repository.findActive(patientId, orgId);

      expect(activeMedications).toHaveLength(2);
      expect(activeMedications.every((med) => med.status === MedicationStatus.ACTIVE)).toBe(
        true
      );
    });

    it('should return empty array if no active medications', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create only stopped medication
      const stopped = await repository.create(
        { patientId, textDescription: 'Stopped Med' },
        orgId,
        userId
      );
      await repository.updateStatus(
        stopped.id,
        MedicationStatus.STOPPED,
        '2024-01-15',
        orgId
      );

      const activeMedications = await repository.findActive(patientId, orgId);

      expect(activeMedications).toHaveLength(0);
    });
  });

  describe('findByStatus', () => {
    it('should filter medications by status', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create active medication
      await repository.create(
        { patientId, textDescription: 'Active Med' },
        orgId,
        userId
      );

      // Create stopped medications
      const stopped1 = await repository.create(
        { patientId, textDescription: 'Stopped Med 1' },
        orgId,
        userId
      );
      await repository.updateStatus(
        stopped1.id,
        MedicationStatus.STOPPED,
        '2024-01-15',
        orgId
      );

      const stopped2 = await repository.create(
        { patientId, textDescription: 'Stopped Med 2' },
        orgId,
        userId
      );
      await repository.updateStatus(
        stopped2.id,
        MedicationStatus.STOPPED,
        '2024-01-20',
        orgId
      );

      const stoppedMedications = await repository.findByStatus(
        patientId,
        MedicationStatus.STOPPED,
        orgId
      );

      expect(stoppedMedications).toHaveLength(2);
      expect(stoppedMedications.every((med) => med.status === MedicationStatus.STOPPED)).toBe(
        true
      );
    });

    it('should test all status values', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create medications with different statuses
      await repository.create(
        { patientId, textDescription: 'Active Med' },
        orgId,
        userId
      );

      const stopped = await repository.create(
        { patientId, textDescription: 'Stopped Med' },
        orgId,
        userId
      );
      await repository.updateStatus(
        stopped.id,
        MedicationStatus.STOPPED,
        '2024-01-15',
        orgId
      );

      const completed = await repository.create(
        { patientId, textDescription: 'Completed Med' },
        orgId,
        userId
      );
      await repository.updateStatus(
        completed.id,
        MedicationStatus.COMPLETED,
        '2024-01-20',
        orgId
      );

      const onHold = await repository.create(
        { patientId, textDescription: 'On Hold Med' },
        orgId,
        userId
      );
      await repository.updateStatus(onHold.id, MedicationStatus.ON_HOLD, null, orgId);

      // Test each status
      const active = await repository.findByStatus(
        patientId,
        MedicationStatus.ACTIVE,
        orgId
      );
      expect(active).toHaveLength(1);

      const stoppedList = await repository.findByStatus(
        patientId,
        MedicationStatus.STOPPED,
        orgId
      );
      expect(stoppedList).toHaveLength(1);

      const completedList = await repository.findByStatus(
        patientId,
        MedicationStatus.COMPLETED,
        orgId
      );
      expect(completedList).toHaveLength(1);

      const onHoldList = await repository.findByStatus(
        patientId,
        MedicationStatus.ON_HOLD,
        orgId
      );
      expect(onHoldList).toHaveLength(1);
    });
  });

  describe('updateStatus', () => {
    it('should update medication status to stopped with end date', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const medication = await repository.create(
        { patientId, textDescription: 'Test Med' },
        orgId,
        userId
      );

      expect(medication.status).toBe(MedicationStatus.ACTIVE);
      expect(medication.effectiveEndDate).toBeUndefined();

      const updated = await repository.updateStatus(
        medication.id,
        MedicationStatus.STOPPED,
        '2024-01-15',
        orgId
      );

      expect(updated.status).toBe(MedicationStatus.STOPPED);
      expect(updated.effectiveEndDate).toBe('2024-01-15');
    });

    it('should update status to on_hold without end date', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const medication = await repository.create(
        { patientId, textDescription: 'Test Med' },
        orgId,
        userId
      );

      const updated = await repository.updateStatus(
        medication.id,
        MedicationStatus.ON_HOLD,
        null,
        orgId
      );

      expect(updated.status).toBe(MedicationStatus.ON_HOLD);
    });

    it('should throw error for non-existent medication', async () => {
      const { orgId } = await createTestData();

      await expect(
        repository.updateStatus(
          '00000000-0000-0000-0000-000000000001',
          MedicationStatus.STOPPED,
          '2024-01-15',
          orgId
        )
      ).rejects.toThrow();
    });

    it('should enforce multi-tenancy on updateStatus', async () => {
      const { orgId, userId, patientId } = await createTestData();

      const medication = await repository.create(
        { patientId, textDescription: 'Test Med' },
        orgId,
        userId
      );

      await expect(
        repository.updateStatus(
          medication.id,
          MedicationStatus.STOPPED,
          '2024-01-15',
          'ffffffff-ffff-ffff-ffff-ffffffffffff'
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
        textDescription: 'Test Med',
      };

      await expect(repository.create(input, orgId, userId)).rejects.toThrow();
    });
  });
});
