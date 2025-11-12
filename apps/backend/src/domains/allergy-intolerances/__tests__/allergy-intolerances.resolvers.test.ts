/**
 * AllergyIntolerance Resolvers Integration Tests
 *
 * Tests authentication, authorization, organization isolation, and audit logging
 * for allergy intolerance resolvers.
 */

import { allergyIntoleranceResolvers } from '../allergy-intolerances.resolvers';
import { allergyIntoleranceRepository } from '../allergy-intolerances.repository';
import { query } from '../../../database/db';
import {
  Criticality,
  AllergyCategory,
} from '../allergy-intolerances.types';
import { GuardContext } from '../../shared/organization-guard';

describe('AllergyIntolerance Resolvers', () => {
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
      `INSERT INTO organizations (name, type, subdomain, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant)
       VALUES ('Test Allergy Org Resolvers ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-resolver-' || gen_random_uuid(), true, true)
       RETURNING id`
    );
    testOrgId = orgResult.rows[0].id;

    // Create test user (clinician)
    const userResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
       VALUES ('resolver-test-' || gen_random_uuid() || '@test.com', 'hash', 'Test', 'Clinician', 'CLINICIAN', $1)
       RETURNING id`,
      [testOrgId]
    );
    testUserId = userResult.rows[0].id;

    // Create test patient in primary org
    const patientResult = await query(
      `INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by, updated_by)
       VALUES ($1, 'Test', 'Patient', '1980-01-01', $2, $2)
       RETURNING id`,
      [testOrgId, testUserId]
    );
    testPatientId = patientResult.rows[0].id;

    // Create second organization for isolation testing
    const org2Result = await query(
      `INSERT INTO organizations (name, type, subdomain, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant)
       VALUES ('Second Org ' || gen_random_uuid(), 'SMALL_CLINIC', 'second-org-' || gen_random_uuid(), true, true)
       RETURNING id`
    );
    secondOrgId = org2Result.rows[0].id;

    // Create patient in second org
    const patient2Result = await query(
      `INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by, updated_by)
       VALUES ($1, 'Second', 'Patient', '1990-01-01', $2, $2)
       RETURNING id`,
      [secondOrgId, testUserId]
    );
    secondPatientId = patient2Result.rows[0].id;
  });

  describe('Authentication & Authorization', () => {
    it('should require authentication for getAllergies', async () => {
      const context: GuardContext = { user: null };

      await expect(
        allergyIntoleranceResolvers.Query.getAllergies(
          {},
          { patientId: testPatientId },
          context
        )
      ).rejects.toThrow('You must be logged in to perform this action');
    });

    it('should require staff role for createAllergy', async () => {
      const patientUser = {
        id: testUserId,
        email: 'patient@test.com',
        role: 'PATIENT' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: patientUser };

      await expect(
        allergyIntoleranceResolvers.Mutation.createAllergy(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: 'Penicillin',
              category: AllergyCategory.MEDICATION,
              criticality: Criticality.HIGH,
            },
          },
          context
        )
      ).rejects.toThrow('This action requires one of the following roles: CLINICIAN, CLINIC_ADMIN');
    });

    it('should allow clinician to create allergy', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      const result = await allergyIntoleranceResolvers.Mutation.createAllergy(
        {},
        {
          input: {
            patientId: testPatientId,
            textDescription: 'Penicillin',
            category: AllergyCategory.MEDICATION,
            criticality: Criticality.HIGH,
          },
        },
        context
      );

      expect(result).toHaveProperty('id');
      expect(result.textDescription).toBe('Penicillin');
      expect(result.criticality).toBe(Criticality.HIGH);
    });
  });

  describe('Organization Isolation', () => {
    it('should not return allergies from different organization', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create allergy in second org
      await query(
        `INSERT INTO allergy_intolerances (
          organization_id, patient_id, clinical_status, verification_status,
          type, category, criticality, text_description, recorded_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          secondOrgId,
          secondPatientId,
          'active',
          'confirmed',
          'allergy',
          'medication',
          'high',
          'Aspirin',
          testUserId,
        ]
      );

      // Try to query patient in second org (should return empty or fail)
      const allergies = await allergyIntoleranceResolvers.Query.getAllergies(
        {},
        { patientId: secondPatientId },
        context
      );

      // Should return empty because user is from different org
      expect(allergies).toEqual([]);
    });

    it('should only return allergies for same organization', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create allergy in primary org
      const allergy = await allergyIntoleranceRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Latex',
          category: AllergyCategory.ENVIRONMENT,
          criticality: Criticality.LOW,
        },
        testOrgId,
        testUserId
      );

      // Query allergies for patient in same org
      const allergies = await allergyIntoleranceResolvers.Query.getAllergies(
        {},
        { patientId: testPatientId },
        context
      );

      expect(allergies.length).toBeGreaterThan(0);
      expect(allergies.some((a) => a.id === allergy.id)).toBe(true);
    });

    it('should enforce org isolation when updating allergy', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create allergy in second org
      const result = await query(
        `INSERT INTO allergy_intolerances (
          organization_id, patient_id, clinical_status, verification_status,
          type, category, criticality, text_description, recorded_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id`,
        [
          secondOrgId,
          secondPatientId,
          'active',
          'confirmed',
          'allergy',
          'medication',
          'low',
          'Ibuprofen',
          testUserId,
        ]
      );
      const allergyId = result.rows[0].id;

      // Try to update allergy from different org (should fail)
      await expect(
        allergyIntoleranceResolvers.Mutation.updateAllergy(
          {},
          {
            id: allergyId,
            input: {
              criticality: Criticality.HIGH,
            },
          },
          context
        )
      ).rejects.toThrow();
    });
  });

  describe('Audit Logging', () => {
    it('should log allergy access', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Query allergies
      await allergyIntoleranceResolvers.Query.getAllergies(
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

    it('should log allergy creation', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      const allergy = await allergyIntoleranceResolvers.Mutation.createAllergy(
        {},
        {
          input: {
            patientId: testPatientId,
            textDescription: 'Shellfish',
            category: AllergyCategory.FOOD,
            criticality: Criticality.HIGH,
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
      expect(log.resource_id).toBe(allergy.id);
    });

    it('should log allergy updates', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create allergy
      const allergy = await allergyIntoleranceRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Dust',
          category: AllergyCategory.ENVIRONMENT,
          criticality: Criticality.LOW,
        },
        testOrgId,
        testUserId
      );

      // Update allergy
      await allergyIntoleranceResolvers.Mutation.updateAllergy(
        {},
        {
          id: allergy.id,
          input: {
            criticality: Criticality.HIGH,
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
        [testUserId, allergy.id]
      );

      expect(auditLogs.rows.length).toBeGreaterThan(0);
      const log = auditLogs.rows[0];
      expect(log.user_id).toBe(testUserId);
      expect(log.action).toBe('UPDATE');
    });

    it('should log allergy deletion', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Create allergy
      const allergy = await allergyIntoleranceRepository.create(
        {
          patientId: testPatientId,
          textDescription: 'Pollen',
          category: AllergyCategory.ENVIRONMENT,
          criticality: Criticality.LOW,
        },
        testOrgId,
        testUserId
      );

      // Delete allergy (soft delete)
      await allergyIntoleranceResolvers.Mutation.deleteAllergy(
        {},
        { id: allergy.id },
        context
      );

      // Check audit log
      const auditLogs = await query(
        `SELECT * FROM audit_logs
         WHERE user_id = $1
         AND action = 'DELETE'
         AND resource_id = $2
         ORDER BY created_at DESC
         LIMIT 1`,
        [testUserId, allergy.id]
      );

      expect(auditLogs.rows.length).toBeGreaterThan(0);
      const log = auditLogs.rows[0];
      expect(log.user_id).toBe(testUserId);
      expect(log.action).toBe('DELETE');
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
        allergyIntoleranceResolvers.Mutation.createAllergy(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: '', // Empty string should fail validation
              category: AllergyCategory.MEDICATION,
              criticality: Criticality.HIGH,
            },
          },
          context
        )
      ).rejects.toThrow();
    });

    it('should validate enum values', async () => {
      const clinicianUser = {
        id: testUserId,
        email: 'clinician@test.com',
        role: 'CLINICIAN' as const,
        organization_id: testOrgId,
      };
      const context: GuardContext = { user: clinicianUser };

      // Invalid criticality value
      await expect(
        allergyIntoleranceResolvers.Mutation.createAllergy(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: 'Test Allergy',
              category: AllergyCategory.MEDICATION,
              criticality: 'invalid' as unknown as 'low' | 'high' | 'unable-to-assess',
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
        allergyIntoleranceResolvers.Mutation.createAllergy(
          {},
          {
            input: {
              patientId: testPatientId,
              textDescription: 'Penicillin',
              category: AllergyCategory.MEDICATION,
              criticality: Criticality.HIGH,
              rxnormCode: 'ABC123', // Non-numeric should fail
            },
          },
          context
        )
      ).rejects.toThrow();
    });
  });
});
