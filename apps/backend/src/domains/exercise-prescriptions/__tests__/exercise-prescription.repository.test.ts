/**
 * Exercise Prescription Repository Tests
 */

import {
  ExercisePrescriptionRepository,
  PrescribedExerciseRepository,
} from '../exercise-prescription.repository';
import { PrescriptionStatus, ExerciseIntensity } from '../exercise-prescription.types';
import { query } from '../../../database/db';

describe('ExercisePrescriptionRepository', () => {
  let repository: ExercisePrescriptionRepository;
  let prescribedRepository: PrescribedExerciseRepository;

  // Test data
  let testOrgId: string;
  let testUserId: string;
  let testPatientId: string;
  let testCaseId: string;
  let testExerciseId: string;

  beforeAll(() => {
    repository = new ExercisePrescriptionRepository();
    prescribedRepository = new PrescribedExerciseRepository();
  });

  beforeEach(async () => {
    // Create test organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_agreed)
       VALUES ($1, $2, $3) RETURNING id`,
      ['Test Clinic', 'SMALL_CLINIC', true]
    );
    testOrgId = orgResult.rows[0].id;

    // Create test user
    const userResult = await query(
      `INSERT INTO users (
        organization_id, email, password_hash, name, role,
        mfa_enabled, hipaa_training_completed, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        testOrgId,
        'clinician@test.com',
        'hash',
        'Test Clinician',
        'CLINICIAN',
        false,
        true,
        true,
      ]
    );
    testUserId = userResult.rows[0].id;

    // Create test patient
    const patientResult = await query(
      `INSERT INTO patients (
        organization_id, first_name, last_name, date_of_birth, gender,
        assigned_clinician_id, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        testOrgId,
        'Test',
        'Patient',
        '1990-01-01',
        'male',
        testUserId,
        testUserId,
      ]
    );
    testPatientId = patientResult.rows[0].id;

    // Create test case
    const caseResult = await query(
      `INSERT INTO cases (
        organization_id, patient_id, assigned_clinician_id,
        diagnosis, status, start_date, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        testOrgId,
        testPatientId,
        testUserId,
        'Test Diagnosis',
        'ACTIVE',
        '2024-01-01',
        testUserId,
      ]
    );
    testCaseId = caseResult.rows[0].id;

    // Create test exercise
    const exerciseResult = await query(
      `INSERT INTO exercises (
        organization_id, name, category, body_part, difficulty_level,
        instructions, created_by, is_shared
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        testOrgId,
        'Test Exercise',
        'strength',
        'Lower Back',
        'beginner',
        ['Step 1', 'Step 2'],
        testUserId,
        false,
      ]
    );
    testExerciseId = exerciseResult.rows[0].id;
  });

  afterEach(async () => {
    // Clean up in reverse order of dependencies
    await query('DELETE FROM prescribed_exercises WHERE 1=1');
    await query('DELETE FROM exercise_prescriptions WHERE 1=1');
    await query('DELETE FROM exercises WHERE organization_id = $1', [testOrgId]);
    await query('DELETE FROM cases WHERE organization_id = $1', [testOrgId]);
    await query('DELETE FROM patients WHERE organization_id = $1', [testOrgId]);
    await query('DELETE FROM users WHERE organization_id = $1', [testOrgId]);
    await query('DELETE FROM organizations WHERE id = $1', [testOrgId]);
  });

  describe('ExercisePrescriptionRepository', () => {
    describe('create', () => {
      it('should create a new exercise prescription', async () => {
        const input = {
          patientId: testPatientId,
          caseId: testCaseId,
          prescriptionName: 'Lower Back Strengthening',
          startDate: '2024-01-01',
          frequencyPerWeek: 3,
          notes: 'Focus on form',
        };

        const result = await repository.create(input, testOrgId, testUserId);

        expect(result).toBeDefined();
        expect(result.id).toBeDefined();
        expect(result.organizationId).toBe(testOrgId);
        expect(result.patientId).toBe(testPatientId);
        expect(result.clinicianId).toBe(testUserId);
        expect(result.caseId).toBe(testCaseId);
        expect(result.prescriptionName).toBe('Lower Back Strengthening');
        expect(result.status).toBe(PrescriptionStatus.ACTIVE);
        expect(result.frequencyPerWeek).toBe(3);
        expect(result.notes).toBe('Focus on form');
      });

      it('should create prescription without case ID', async () => {
        const input = {
          patientId: testPatientId,
          prescriptionName: 'General Exercise',
          startDate: '2024-01-01',
          frequencyPerWeek: 2,
        };

        const result = await repository.create(input, testOrgId, testUserId);

        expect(result.caseId).toBeUndefined();
      });
    });

    describe('findById', () => {
      it('should find prescription by ID', async () => {
        const created = await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Test Prescription',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        const found = await repository.findById(created.id, testOrgId);

        expect(found).toBeDefined();
        expect(found?.id).toBe(created.id);
        expect(found?.prescriptionName).toBe('Test Prescription');
      });

      it('should return null for non-existent ID', async () => {
        const found = await repository.findById(
          '00000000-0000-0000-0000-000000000000',
          testOrgId
        );
        expect(found).toBeNull();
      });
    });

    describe('findByPatient', () => {
      it('should find all prescriptions for a patient', async () => {
        await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Prescription 1',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Prescription 2',
            startDate: '2024-01-02',
            frequencyPerWeek: 2,
          },
          testOrgId,
          testUserId
        );

        const results = await repository.findByPatient(testPatientId, testOrgId);

        expect(results).toHaveLength(2);
        expect(results[0].patientId).toBe(testPatientId);
        expect(results[1].patientId).toBe(testPatientId);
      });

      it('should filter by status', async () => {
        const created = await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Active Prescription',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        await repository.cancel(created.id, testOrgId);

        const activeResults = await repository.findByPatient(
          testPatientId,
          testOrgId,
          PrescriptionStatus.ACTIVE
        );
        expect(activeResults).toHaveLength(0);

        const cancelledResults = await repository.findByPatient(
          testPatientId,
          testOrgId,
          PrescriptionStatus.CANCELLED
        );
        expect(cancelledResults).toHaveLength(1);
      });
    });

    describe('findByCase', () => {
      it('should find prescriptions by case ID', async () => {
        await repository.create(
          {
            patientId: testPatientId,
            caseId: testCaseId,
            prescriptionName: 'Case Prescription',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        const results = await repository.findByCase(testCaseId, testOrgId);

        expect(results).toHaveLength(1);
        expect(results[0].caseId).toBe(testCaseId);
      });
    });

    describe('update', () => {
      it('should update prescription fields', async () => {
        const created = await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Original Name',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        const updated = await repository.update(
          created.id,
          {
            prescriptionName: 'Updated Name',
            frequencyPerWeek: 5,
            notes: 'New notes',
          },
          testOrgId
        );

        expect(updated.prescriptionName).toBe('Updated Name');
        expect(updated.frequencyPerWeek).toBe(5);
        expect(updated.notes).toBe('New notes');
      });

      it('should throw error for non-existent prescription', async () => {
        await expect(
          repository.update(
            '00000000-0000-0000-0000-000000000000',
            { prescriptionName: 'Test' },
            testOrgId
          )
        ).rejects.toThrow();
      });
    });

    describe('cancel', () => {
      it('should cancel a prescription', async () => {
        const created = await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'To Cancel',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        const cancelled = await repository.cancel(created.id, testOrgId);

        expect(cancelled.status).toBe(PrescriptionStatus.CANCELLED);
      });
    });

    describe('complete', () => {
      it('should complete a prescription', async () => {
        const created = await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'To Complete',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        const completed = await repository.complete(created.id, testOrgId);

        expect(completed.status).toBe(PrescriptionStatus.COMPLETED);
      });
    });

    describe('delete', () => {
      it('should delete a prescription', async () => {
        const created = await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'To Delete',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        await repository.delete(created.id, testOrgId);

        const found = await repository.findById(created.id);
        expect(found).toBeNull();
      });
    });

    describe('count', () => {
      it('should count prescriptions for organization', async () => {
        await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Prescription 1',
            startDate: '2024-01-01',
            frequencyPerWeek: 3,
          },
          testOrgId,
          testUserId
        );

        await repository.create(
          {
            patientId: testPatientId,
            prescriptionName: 'Prescription 2',
            startDate: '2024-01-02',
            frequencyPerWeek: 2,
          },
          testOrgId,
          testUserId
        );

        const count = await repository.count(testOrgId);
        expect(count).toBe(2);
      });
    });
  });

  describe('PrescribedExerciseRepository', () => {
    let testPrescriptionId: string;

    beforeEach(async () => {
      // Create a prescription for prescribed exercises
      const prescription = await repository.create(
        {
          patientId: testPatientId,
          prescriptionName: 'Test Prescription',
          startDate: '2024-01-01',
          frequencyPerWeek: 3,
        },
        testOrgId,
        testUserId
      );
      testPrescriptionId = prescription.id;
    });

    describe('create', () => {
      it('should create prescribed exercise with library exercise', async () => {
        const input = {
          prescriptionId: testPrescriptionId,
          exerciseId: testExerciseId,
          sets: 3,
          reps: 10,
          intensity: ExerciseIntensity.MODERATE,
          clinicianNotes: 'Focus on breathing',
          orderIndex: 1,
        };

        const result = await prescribedRepository.create(input, testUserId);

        expect(result).toBeDefined();
        expect(result.id).toBeDefined();
        expect(result.prescriptionId).toBe(testPrescriptionId);
        expect(result.exerciseId).toBe(testExerciseId);
        expect(result.sets).toBe(3);
        expect(result.reps).toBe(10);
        expect(result.intensity).toBe(ExerciseIntensity.MODERATE);
        expect(result.clinicianNotes).toBe('Focus on breathing');
        expect(result.orderIndex).toBe(1);
      });

      it('should create free-form prescribed exercise', async () => {
        const input = {
          prescriptionId: testPrescriptionId,
          customExerciseName: 'Custom Stretch',
          customExerciseDescription: 'A custom stretching routine',
          customExerciseInstructions: ['Hold for 30 seconds', 'Breathe deeply'],
          durationSeconds: 60,
          orderIndex: 2,
        };

        const result = await prescribedRepository.create(input, testUserId);

        expect(result.customExerciseName).toBe('Custom Stretch');
        expect(result.customExerciseDescription).toBe(
          'A custom stretching routine'
        );
        expect(result.customExerciseInstructions).toEqual([
          'Hold for 30 seconds',
          'Breathe deeply',
        ]);
        expect(result.durationSeconds).toBe(60);
      });
    });

    describe('findByPrescription', () => {
      it('should find all prescribed exercises for a prescription', async () => {
        await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            exerciseId: testExerciseId,
            sets: 3,
            reps: 10,
            orderIndex: 1,
          },
          testUserId
        );

        await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            customExerciseName: 'Custom Exercise',
            customExerciseInstructions: ['Step 1'],
            orderIndex: 2,
          },
          testUserId
        );

        const results = await prescribedRepository.findByPrescription(
          testPrescriptionId
        );

        expect(results).toHaveLength(2);
        expect(results[0].orderIndex).toBe(1);
        expect(results[1].orderIndex).toBe(2);
      });

      it('should return ordered results', async () => {
        await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            customExerciseName: 'Exercise 3',
            customExerciseInstructions: ['Step 1'],
            orderIndex: 3,
          },
          testUserId
        );

        await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            customExerciseName: 'Exercise 1',
            customExerciseInstructions: ['Step 1'],
            orderIndex: 1,
          },
          testUserId
        );

        const results = await prescribedRepository.findByPrescription(
          testPrescriptionId
        );

        expect(results[0].orderIndex).toBe(1);
        expect(results[1].orderIndex).toBe(3);
      });
    });

    describe('findByIdWithOrgCheck', () => {
      it('should find prescribed exercise with org check', async () => {
        const created = await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            exerciseId: testExerciseId,
            sets: 3,
            reps: 10,
            orderIndex: 1,
          },
          testUserId
        );

        const found = await prescribedRepository.findByIdWithOrgCheck(
          created.id,
          testOrgId
        );

        expect(found).toBeDefined();
        expect(found?.id).toBe(created.id);
      });

      it('should return null for wrong organization', async () => {
        const created = await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            exerciseId: testExerciseId,
            sets: 3,
            reps: 10,
            orderIndex: 1,
          },
          testUserId
        );

        const found = await prescribedRepository.findByIdWithOrgCheck(
          created.id,
          '00000000-0000-0000-0000-000000000000'
        );

        expect(found).toBeNull();
      });
    });

    describe('update', () => {
      it('should update prescribed exercise', async () => {
        const created = await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            exerciseId: testExerciseId,
            sets: 3,
            reps: 10,
            orderIndex: 1,
          },
          testUserId
        );

        const updated = await prescribedRepository.update(
          created.id,
          {
            sets: 5,
            reps: 15,
            clinicianNotes: 'Increased difficulty',
          },
          testUserId,
          testOrgId
        );

        expect(updated.sets).toBe(5);
        expect(updated.reps).toBe(15);
        expect(updated.clinicianNotes).toBe('Increased difficulty');
      });
    });

    describe('delete', () => {
      it('should delete prescribed exercise', async () => {
        const created = await prescribedRepository.create(
          {
            prescriptionId: testPrescriptionId,
            exerciseId: testExerciseId,
            sets: 3,
            reps: 10,
            orderIndex: 1,
          },
          testUserId
        );

        await prescribedRepository.delete(created.id, testOrgId);

        const found = await prescribedRepository.findByIdWithOrgCheck(
          created.id,
          testOrgId
        );
        expect(found).toBeNull();
      });
    });
  });
});
