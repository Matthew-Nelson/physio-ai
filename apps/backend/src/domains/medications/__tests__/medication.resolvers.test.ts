/**
 * Medication Resolvers Integration Tests
 *
 * Tests authentication, authorization, organization isolation, and audit logging
 * for medication resolvers.
 */

import { medicationResolvers } from '../medication.resolvers';
import { medicationRepository } from '../medication.repository';
import { query } from '../../../database/db';
import { MedicationStatus } from '../medication.types';
import { GuardContext } from '../../shared/organization-guard';

describe('Medication Resolvers', () => {
  let testOrgId: string;
  let testUserId: string;
  let testPatientId: string;
  let secondOrgId: string;
  let secondPatientId: string;

  /**
   * Setup test data before each test
   * Note: Using beforeEach because global afterEach cleans database after every test
   */
  beforeEach(async () => {
    // Create primary test organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, subdomain, email, phone)
       VALUES ('Test Med Org Resolvers ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-med-res-' || gen_random_uuid(), 'test@example.com', '555-0100')
       RETURNING id`
    );
    testOrgId = orgResult.rows[0].id;

    // Create test user (clinician)
    const userResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
       VALUES ('med-resolver-test-' || gen_random_uuid() || '@test.com', 'hash', 'Test', 'Clinician', 'CLINICIAN', $1)
       RETURNING id`,
      [testOrgId]
    );
    testUserId = userResult.rows[0].id;

    // Create test patient in primary org
    const patientResult = await query(
      `INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
       VALUES ($1, 'Med', 'Patient', '1980-01-01', $2)
       RETURNING id`,
      [testOrgId, testUserId]
    );
    testPatientId = patientResult.rows[0].id;

    // Create second organization for isolation testing
    const org2Result = await query(
      `INSERT INTO organizations (name, type, subdomain, email, phone)
       VALUES ('Second Med Org ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-med-res2-' || gen_random_uuid(), 'test2@example.com', '555-0200')
       RETURNING id`
    );
    secondOrgId = org2Result.rows[0].id;

    // Create patient in second org
    const patient2Result = await query(
      `INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
       VALUES ($1, 'Second', 'MedPatient', '1990-01-01', $2)
       RETURNING id`,
      [secondOrgId, testUserId]
    );
    secondPatientId = patient2Result.rows[0].id;
  });

  describe('Authentication & Authorization', () => {
    it('should require authentication for medications query', async () => {
      const context: GuardContext = { user: null };

      await expect(
        medicationResolvers.Query.medications(
          {},
          { patientId: testPatientId },
          context
        )
      ).rejects.toThrow('You must be logged in to perform this action');
    });

    it('should require staff role for createMedication', async () => {
      const patientUser = {
        id: testUserId,
        email: 'patient@test.com',
        role: 'PATIENT' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: patientUser };

      await expect(
        medicationResolvers.Mutation.createMedication(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: 'Lisinopril 10mg',
            },
          },
          context
        )
      ).rejects.toThrow('This action requires one of the following roles: CLINICIAN, CLINIC_ADMIN');
    });

    it('should allow clinician to create medication', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      const result = await medicationResolvers.Mutation.createMedication(
        {},
        {
          input: {
            patientId: testPatientId,
            textDescription: 'Lisinopril 10mg',
            dosageText: 'Take 1 tablet by mouth daily',
          },
        },
        context
      );

      expect(result).toHaveProperty('id');
      expect(result.textDescription).toBe('Lisinopril 10mg');
      expect(result.status).toBe(MedicationStatus.ACTIVE);
    });
  });

  describe('Organization Isolation', () => {
    it('should not return medications from different organization', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create medication in second org
      await query(
        `INSERT INTO medications (
          organization_id, patient_id, status, text_description, recorded_by
        ) VALUES ($1, $2, $3, $4, $5)`,
        [secondOrgId, secondPatientId, 'active', 'Aspirin 81mg', testUserId]
      );

      // Try to query patient in second org (should return empty)
      const medications = await medicationResolvers.Query.medications(
        {},
        { patientId: secondPatientId },
        context
      );

      // Should return empty because user is from different org
      expect(medications).toEqual([]);
    });

    it('should only return medications for same organization', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create medication in primary org
      const medication = await medicationRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Metformin 500mg',
          dosageText: 'Take 1 tablet twice daily with meals',
        },
        testOrgId,
        testUserId
      );

      // Query medications for patient in same org
      const medications = await medicationResolvers.Query.medications(
        {},
        { patientId: testPatientId },
        context
      );

      expect(medications.length).toBeGreaterThan(0);
      expect(medications.some((m) => m.id === medication.id)).toBe(true);
    });

    it('should enforce org isolation when updating medication', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create medication in second org
      const result = await query(
        `INSERT INTO medications (
          organization_id, patient_id, status, text_description, recorded_by
        ) VALUES ($1, $2, $3, $4, $5)
        RETURNING id`,
        [secondOrgId, secondPatientId, 'active', 'Ibuprofen 200mg', testUserId]
      );
      const medicationId = result.rows[0].id;

      // Try to update medication from different org (should fail)
      await expect(
        medicationResolvers.Mutation.updateMedication(
          {},
          {
            id: medicationId,
            input: {
              dosageText: 'Updated dosage',
            },
          },
          context
        )
      ).rejects.toThrow();
    });
  });

  describe('Audit Logging', () => {
    it('should log medication access', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Query medications
      await medicationResolvers.Query.medications(
        {},
        { patientId: testPatientId },
        context
      );

      // Check audit log
      const auditLogs = await query(
        `SELECT * FROM audit_logs
         WHERE user_id = $1
         AND action = 'LIST'
         ORDER BY created_at DESC
         LIMIT 1`,
        [testUserId]
      );

      expect(auditLogs.rows.length).toBeGreaterThan(0);
      const log = auditLogs.rows[0];
      expect(log.user_id).toBe(testUserId);
      expect(log.action).toBe('LIST');
    });

    it('should log medication creation', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      const medication = await medicationResolvers.Mutation.createMedication(
        {},
        {
          input: {
            patientId: testPatientId,
            textDescription: 'Atorvastatin 40mg',
            dosageText: 'Take 1 tablet at bedtime',
          },
        },
        context
      );

      // Check audit log
      const auditLogs = await query(
        `SELECT * FROM audit_logs
         WHERE user_id = $1
         AND action = 'CREATE'
         ORDER BY created_at DESC
         LIMIT 1`,
        [testUserId]
      );

      expect(auditLogs.rows.length).toBeGreaterThan(0);
      const log = auditLogs.rows[0];
      expect(log.user_id).toBe(testUserId);
      expect(log.action).toBe('CREATE');
      expect(log.resource_id).toBe(medication.id);
    });

    it('should log medication updates', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create medication
      const medication = await medicationRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Amlodipine 5mg',
          dosageText: 'Take 1 tablet daily',
        },
        testOrgId,
        testUserId
      );

      // Update medication
      await medicationResolvers.Mutation.updateMedication(
        {},
        {
          id: medication.id,
          input: {
            dosageText: 'Take 1 tablet in the morning',
          },
        },
        context
      );

      // Check audit log
      const auditLogs = await query(
        `SELECT * FROM audit_logs
         WHERE user_id = $1
         AND action = 'UPDATE'
         AND resource_id = $2
         ORDER BY created_at DESC
         LIMIT 1`,
        [testUserId, medication.id]
      );

      expect(auditLogs.rows.length).toBeGreaterThan(0);
      const log = auditLogs.rows[0];
      expect(log.user_id).toBe(testUserId);
      expect(log.action).toBe('UPDATE');
    });

    it('should log medication status changes', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create medication
      const medication = await medicationRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Levothyroxine 100mcg',
        },
        testOrgId,
        testUserId
      );

      // Stop medication
      await medicationResolvers.Mutation.stopMedication(
        {},
        {
          id: medication.id,
          input: {
            effectiveEndDate: '2025-11-10',
          },
        },
        context
      );

      // Check audit log
      const auditLogs = await query(
        `SELECT * FROM audit_logs
         WHERE user_id = $1
         AND action = 'UPDATE'
         AND resource_id = $2
         ORDER BY created_at DESC
         LIMIT 1`,
        [testUserId, medication.id]
      );

      expect(auditLogs.rows.length).toBeGreaterThan(0);
      const log = auditLogs.rows[0];
      expect(log.user_id).toBe(testUserId);
      expect(log.action).toBe('UPDATE');
    });
  });

  describe('Input Validation', () => {
    it('should validate required fields', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Missing required field (textDescription)
      await expect(
        medicationResolvers.Mutation.createMedication(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: '', // Empty string should fail validation
            },
          },
          context
        )
      ).rejects.toThrow();
    });

    it('should validate RxNorm code format', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Invalid RxNorm code (must be numeric)
      await expect(
        medicationResolvers.Mutation.createMedication(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: 'Lisinopril 10mg',
              rxnormCode: 'ABC123', // Non-numeric should fail
            },
          },
          context
        )
      ).rejects.toThrow();
    });

    it('should validate numeric fields are positive', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Negative dose value should fail
      await expect(
        medicationResolvers.Mutation.createMedication(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: 'Test Med',
              doseValue: -10, // Negative should fail
              doseUnit: 'mg',
            },
          },
          context
        )
      ).rejects.toThrow();
    });
  });

  describe('Active Medications Query', () => {
    it('should only return active medications', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create active medication
      const activeMed = await medicationRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Active Medication',
        },
        testOrgId,
        testUserId
      );

      // Create stopped medication
      const stoppedMed = await medicationRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Stopped Medication',
        },
        testOrgId,
        testUserId
      );
      await medicationRepository.updateStatus(
        stoppedMed.id,
        MedicationStatus.STOPPED,
        '2025-11-01',
        testOrgId
      );

      // Query active medications only
      const activeMeds = await medicationResolvers.Query.activeMedications(
        {},
        { patientId: testPatientId },
        context
      );

      expect(activeMeds.some((m) => m.id === activeMed.id)).toBe(true);
      expect(activeMeds.some((m) => m.id === stoppedMed.id)).toBe(false);
    });
  });
});
