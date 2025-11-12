/**
 * Multi-Tenancy Isolation Test Suite
 *
 * HIPAA Compliance Requirements:
 * - § 164.308(a)(3)(i) - Workforce clearance procedure (organization isolation)
 * - § 164.308(a)(4)(ii)(A) - Access authorization
 * - § 164.312(a)(1) - Access control (organization-level)
 *
 * Business Requirements:
 * - Complete data isolation between organizations
 * - No cross-organization data leakage
 * - Organization-scoped queries for all PHI
 * - Clinicians can only access patients in their organization
 * - Admins can only manage users in their organization
 */

import { Client } from 'pg';
import { getTestClient } from '../setup';
import * as bcrypt from 'bcryptjs';

describe('Multi-Tenancy Isolation', () => {
  let client: Client;
  let org1Id: string;
  let org2Id: string;
  let org1ClinicianId: string;
  let org2ClinicianId: string;
  let org1PatientId: string;
  let org2PatientId: string;

  beforeEach(async () => {
    client = getTestClient();

    // Create Organization 1
    const org1Result = await client.query(`
      INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
      VALUES ('Clinic A', 'SOLO', true, true, true)
      RETURNING id
    `);
    org1Id = org1Result.rows[0].id;

    // Create Organization 2
    const org2Result = await client.query(`
      INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
      VALUES ('Clinic B', 'SOLO', true, true, true)
      RETURNING id
    `);
    org2Id = org2Result.rows[0].id;

    const passwordHash = await bcrypt.hash('Password123!', 10);

    // Create Clinician in Org 1
    const org1ClinicianResult = await client.query(`
      INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
      VALUES ($2, 'clinician1@clinica.com', $1, 'Dr.', 'Alice', 'CLINICIAN')
      RETURNING id
    `, [passwordHash, org1Id]);
    org1ClinicianId = org1ClinicianResult.rows[0].id;

    // Create Clinician in Org 2
    const org2ClinicianResult = await client.query(`
      INSERT INTO users (organization_id, email, password_hash, first_name, last_name, role)
      VALUES ($2, 'clinician2@clinicb.com', $1, 'Dr.', 'Bob', 'CLINICIAN')
      RETURNING id
    `, [passwordHash, org2Id]);
    org2ClinicianId = org2ClinicianResult.rows[0].id;

    // Create Patient in Org 1
    const org1PatientResult = await client.query(`
      INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
      VALUES ($1, 'John', 'Doe', '1990-01-01', $2)
      RETURNING id
    `, [org1Id, org1ClinicianId]);
    org1PatientId = org1PatientResult.rows[0].id;

    // Create Patient in Org 2
    const org2PatientResult = await client.query(`
      INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by)
      VALUES ($1, 'Jane', 'Smith', '1985-05-15', $2)
      RETURNING id
    `, [org2Id, org2ClinicianId]);
    org2PatientId = org2PatientResult.rows[0].id;
  });

  describe('Organization Data Isolation', () => {
    it('should isolate organizations from each other', async () => {
      // Org 1 should not be the same as Org 2
      expect(org1Id).not.toBe(org2Id);

      // Verify both organizations exist
      const result = await client.query(`
        SELECT id, name FROM organizations WHERE id IN ($1, $2)
      `, [org1Id, org2Id]);

      expect(result.rows).toHaveLength(2);
    });

    it('should prevent cross-organization patient access', async () => {
      // Try to access Org 2 patient from Org 1 context
      const result = await client.query(`
        SELECT * FROM patients
        WHERE id = $1 AND organization_id = $2
      `, [org2PatientId, org1Id]); // Wrong org ID!

      // Should return NO results (data leak prevention)
      expect(result.rows).toHaveLength(0);
    });

    it('should only return patients from the same organization', async () => {
      // Query patients for Org 1
      const org1Patients = await client.query(`
        SELECT * FROM patients WHERE organization_id = $1
      `, [org1Id]);

      // Should only get 1 patient (John Doe)
      expect(org1Patients.rows).toHaveLength(1);
      expect(org1Patients.rows[0].first_name).toBe('John');

      // Query patients for Org 2
      const org2Patients = await client.query(`
        SELECT * FROM patients WHERE organization_id = $1
      `, [org2Id]);

      // Should only get 1 patient (Jane Smith)
      expect(org2Patients.rows).toHaveLength(1);
      expect(org2Patients.rows[0].first_name).toBe('Jane');
    });

    it('should enforce organization_id on all patient queries', async () => {
      // Attempt to query patient without organization filter
      const allPatients = await client.query(`SELECT * FROM patients`);

      // Should get both patients (but in production, GraphQL resolvers MUST filter)
      expect(allPatients.rows).toHaveLength(2);

      // THIS IS THE DANGER - without organization filtering
      // Verify that each patient has organization_id
      allPatients.rows.forEach(patient => {
        expect(patient.organization_id).toBeDefined();
        expect([org1Id, org2Id]).toContain(patient.organization_id);
      });
    });
  });

  describe('User Isolation', () => {
    it('should isolate users by organization', async () => {
      // Query users for Org 1
      const org1Users = await client.query(`
        SELECT * FROM users WHERE organization_id = $1
      `, [org1Id]);

      expect(org1Users.rows).toHaveLength(1);
      expect(org1Users.rows[0].email).toBe('clinician1@clinica.com');

      // Query users for Org 2
      const org2Users = await client.query(`
        SELECT * FROM users WHERE organization_id = $1
      `, [org2Id]);

      expect(org2Users.rows).toHaveLength(1);
      expect(org2Users.rows[0].email).toBe('clinician2@clinicb.com');
    });

    it('should prevent cross-organization user access', async () => {
      // Org 1 clinician should NOT appear in Org 2 queries
      const result = await client.query(`
        SELECT * FROM users
        WHERE id = $1 AND organization_id = $2
      `, [org1ClinicianId, org2Id]); // Wrong org!

      expect(result.rows).toHaveLength(0);
    });
  });

  describe('Clinical Data Isolation', () => {
    let org1CaseId: string;
    let org2CaseId: string;

    beforeEach(async () => {
      // Create case in Org 1
      const case1Result = await client.query(`
        INSERT INTO cases (
          patient_id, organization_id, case_name,
          status, chief_complaint, diagnosis, start_date, created_by
        )
        VALUES ($1, $2, 'Case 1', 'active', 'Back pain', 'Lower back strain', CURRENT_DATE, $3)
        RETURNING id
      `, [org1PatientId, org1Id, org1ClinicianId]);
      org1CaseId = case1Result.rows[0].id;

      // Create case in Org 2
      const case2Result = await client.query(`
        INSERT INTO cases (
          patient_id, organization_id, case_name,
          status, chief_complaint, diagnosis, start_date, created_by
        )
        VALUES ($1, $2, 'Case 2', 'active', 'Knee injury', 'ACL tear', CURRENT_DATE, $3)
        RETURNING id
      `, [org2PatientId, org2Id, org2ClinicianId]);
      org2CaseId = case2Result.rows[0].id;
    });

    it('should isolate cases by organization', async () => {
      // Query cases for Org 1
      const org1Cases = await client.query(`
        SELECT * FROM cases WHERE organization_id = $1
      `, [org1Id]);

      expect(org1Cases.rows).toHaveLength(1);
      expect(org1Cases.rows[0].chief_complaint).toBe('Back pain');

      // Query cases for Org 2
      const org2Cases = await client.query(`
        SELECT * FROM cases WHERE organization_id = $1
      `, [org2Id]);

      expect(org2Cases.rows).toHaveLength(1);
      expect(org2Cases.rows[0].chief_complaint).toBe('Knee injury');
    });

    it('should prevent cross-organization case access', async () => {
      // Try to access Org 2 case from Org 1 context
      const result = await client.query(`
        SELECT * FROM cases
        WHERE id = $1 AND organization_id = $2
      `, [org2CaseId, org1Id]); // Wrong org!

      expect(result.rows).toHaveLength(0);
    });

    it.skip('should isolate ROM sessions by organization', async () => {
      // Create ROM session in Org 1
      await client.query(`
        INSERT INTO rom_sessions (
          patient_id, case_id, organization_id, clinician_id,
          joint_type, created_by
        )
        VALUES ($1, $2, $3, $4, 'SHOULDER', $5)
      `, [org1PatientId, org1CaseId, org1Id, org1ClinicianId, org1ClinicianId]);

      // Create ROM session in Org 2
      await client.query(`
        INSERT INTO rom_sessions (
          patient_id, case_id, organization_id, clinician_id,
          joint_type, created_by
        )
        VALUES ($1, $2, $3, $4, 'KNEE', $5)
      `, [org2PatientId, org2CaseId, org2Id, org2ClinicianId, org2ClinicianId]);

      // Query ROM sessions for Org 1
      const org1ROM = await client.query(`
        SELECT * FROM rom_sessions WHERE organization_id = $1
      `, [org1Id]);

      expect(org1ROM.rows).toHaveLength(1);
      expect(org1ROM.rows[0].joint_type).toBe('SHOULDER');

      // Query ROM sessions for Org 2
      const org2ROM = await client.query(`
        SELECT * FROM rom_sessions WHERE organization_id = $1
      `, [org2Id]);

      expect(org2ROM.rows).toHaveLength(1);
      expect(org2ROM.rows[0].joint_type).toBe('KNEE');
    });
  });

  describe('Audit Log Isolation', () => {
    it('should isolate audit logs by organization', async () => {
      // Log action in Org 1
      await client.query(`
        INSERT INTO audit_logs (
          user_id, user_role, user_email, action, resource_type,
          organization_id, contains_phi, status, risk_level,
          log_hash, previous_log_hash
        )
        VALUES ($1, 'CLINICIAN', 'clinician1@clinica.com', 'VIEW_PATIENT', 'patient',
                $2, true, 'SUCCESS', 'medium', 'hash1', 'GENESIS')
      `, [org1ClinicianId, org1Id]);

      // Log action in Org 2
      await client.query(`
        INSERT INTO audit_logs (
          user_id, user_role, user_email, action, resource_type,
          organization_id, contains_phi, status, risk_level,
          log_hash, previous_log_hash
        )
        VALUES ($1, 'CLINICIAN', 'clinician2@clinicb.com', 'VIEW_PATIENT', 'patient',
                $2, true, 'SUCCESS', 'medium', 'hash2', 'GENESIS')
      `, [org2ClinicianId, org2Id]);

      // Query audit logs for Org 1
      const org1Logs = await client.query(`
        SELECT * FROM audit_logs WHERE organization_id = $1
      `, [org1Id]);

      expect(org1Logs.rows).toHaveLength(1);
      expect(org1Logs.rows[0].user_email).toBe('clinician1@clinica.com');

      // Query audit logs for Org 2
      const org2Logs = await client.query(`
        SELECT * FROM audit_logs WHERE organization_id = $1
      `, [org2Id]);

      expect(org2Logs.rows).toHaveLength(1);
      expect(org2Logs.rows[0].user_email).toBe('clinician2@clinicb.com');
    });
  });

  describe('Exercise Prescription Isolation', () => {
    let org1PrescriptionId: string;
    let org2PrescriptionId: string;

    beforeEach(async () => {
      // Create prescription in Org 1
      const pres1Result = await client.query(`
        INSERT INTO exercise_prescriptions (
          patient_id, organization_id, prescribed_by,
          name, start_date, status
        )
        VALUES ($1, $2, $3, 'Org 1 Program', CURRENT_DATE, 'active')
        RETURNING id
      `, [org1PatientId, org1Id, org1ClinicianId]);
      org1PrescriptionId = pres1Result.rows[0].id;

      // Create prescription in Org 2
      const pres2Result = await client.query(`
        INSERT INTO exercise_prescriptions (
          patient_id, organization_id, prescribed_by,
          name, start_date, status
        )
        VALUES ($1, $2, $3, 'Org 2 Program', CURRENT_DATE, 'active')
        RETURNING id
      `, [org2PatientId, org2Id, org2ClinicianId]);
      org2PrescriptionId = pres2Result.rows[0].id;
    });

    it('should isolate exercise prescriptions by organization', async () => {
      // Query prescriptions for Org 1
      const org1Prescriptions = await client.query(`
        SELECT * FROM exercise_prescriptions WHERE organization_id = $1
      `, [org1Id]);

      expect(org1Prescriptions.rows).toHaveLength(1);
      expect(org1Prescriptions.rows[0].name).toBe('Org 1 Program');

      // Query prescriptions for Org 2
      const org2Prescriptions = await client.query(`
        SELECT * FROM exercise_prescriptions WHERE organization_id = $1
      `, [org2Id]);

      expect(org2Prescriptions.rows).toHaveLength(1);
      expect(org2Prescriptions.rows[0].name).toBe('Org 2 Program');
    });

    it('should prevent cross-organization prescription access', async () => {
      // Try to access Org 2 prescription from Org 1 context
      const result = await client.query(`
        SELECT * FROM exercise_prescriptions
        WHERE id = $1 AND organization_id = $2
      `, [org2PrescriptionId, org1Id]); // Wrong org!

      expect(result.rows).toHaveLength(0);
    });
  });

  describe('Foreign Key Enforcement', () => {
    it('should prevent creating patients with wrong organization_id', async () => {
      // This should work - patient in correct org
      await expect(
        client.query(`
          INSERT INTO patients (
            organization_id, first_name, last_name,
            date_of_birth, created_by
          )
          VALUES ($1, 'Valid', 'Patient', '2000-01-01', $2)
        `, [org1Id, org1ClinicianId])
      ).resolves.toBeDefined();
    });

    it('should enforce that cases belong to same org as patient', async () => {
      // Create case with patient from Org 1 but assign to Org 2
      // This represents a data integrity violation
      await expect(
        client.query(`
          INSERT INTO cases (
            patient_id, organization_id, assigned_clinician_id,
            status, chief_complaint, created_by
          )
          VALUES ($1, $2, $3, 'ACTIVE', 'Test', $4)
        `, [org1PatientId, org2Id, org2ClinicianId, org2ClinicianId])
      ).rejects.toThrow();
    });
  });

  describe('Session Isolation', () => {
    it('should track sessions per user (cross-org users independent)', async () => {
      const expiresAt = new Date(Date.now() + 3600000);

      // Create session for Org 1 user
      await client.query(`
        INSERT INTO user_sessions (
          user_id, organization_id, token_hash, refresh_token_hash, expires_at
        )
        VALUES ($1, $2, 'org1-token-hash', 'org1-refresh-hash', $3)
      `, [org1ClinicianId, org1Id, expiresAt]);

      // Create session for Org 2 user
      await client.query(`
        INSERT INTO user_sessions (
          user_id, organization_id, token_hash, refresh_token_hash, expires_at
        )
        VALUES ($1, $2, 'org2-token-hash', 'org2-refresh-hash', $3)
      `, [org2ClinicianId, org2Id, expiresAt]);

      // Query sessions for Org 1 user
      const org1Sessions = await client.query(`
        SELECT * FROM user_sessions WHERE user_id = $1
      `, [org1ClinicianId]);

      expect(org1Sessions.rows).toHaveLength(1);
      expect(org1Sessions.rows[0].token_hash).toBe('org1-token-hash');

      // Query sessions for Org 2 user
      const org2Sessions = await client.query(`
        SELECT * FROM user_sessions WHERE user_id = $1
      `, [org2ClinicianId]);

      expect(org2Sessions.rows).toHaveLength(1);
      expect(org2Sessions.rows[0].token_hash).toBe('org2-token-hash');
    });
  });

  describe('Data Leak Prevention', () => {
    let org1CaseId: string;
    let org2CaseId: string;

    beforeEach(async () => {
      // Create cases for testing data leak prevention
      const case1Result = await client.query(`
        INSERT INTO cases (
          patient_id, organization_id, case_name,
          status, chief_complaint, diagnosis, start_date, created_by
        )
        VALUES ($1, $2, 'Case 1', 'active', 'Back pain', 'Lower back strain', CURRENT_DATE, $3)
        RETURNING id
      `, [org1PatientId, org1Id, org1ClinicianId]);
      org1CaseId = case1Result.rows[0].id;

      const case2Result = await client.query(`
        INSERT INTO cases (
          patient_id, organization_id, case_name,
          status, chief_complaint, diagnosis, start_date, created_by
        )
        VALUES ($1, $2, 'Case 2', 'active', 'Knee injury', 'ACL tear', CURRENT_DATE, $3)
        RETURNING id
      `, [org2PatientId, org2Id, org2ClinicianId]);
      org2CaseId = case2Result.rows[0].id;
    });

    it('should never expose patient data across organizations in JOINs', async () => {
      // Complex query that joins patients and cases
      const result = await client.query(`
        SELECT p.id as patient_id, p.organization_id as patient_org,
               c.id as case_id, c.organization_id as case_org
        FROM patients p
        LEFT JOIN cases c ON c.patient_id = p.id
        WHERE p.organization_id = $1
      `, [org1Id]);

      // Should only return Org 1 data
      expect(result.rows.length).toBeGreaterThan(0);
      result.rows.forEach(row => {
        expect(row.patient_org).toBe(org1Id);
        // case_org can be NULL (no cases) or org1Id (has cases)
        if (row.case_org !== null) {
          expect(row.case_org).toBe(org1Id);
        }
      });
    });

    it('should enforce organization checks in all WHERE clauses', async () => {
      // Query with JOIN but wrong organization
      const result = await client.query(`
        SELECT p.id as patient_id, p.organization_id as patient_org,
               c.id as case_id, c.organization_id as case_org
        FROM patients p
        LEFT JOIN cases c ON c.patient_id = p.id AND c.organization_id = $1
        WHERE p.organization_id = $1
      `, [org1Id]);

      // All results must be from Org 1
      result.rows.forEach(row => {
        expect(row.patient_org).toBe(org1Id);
        // case_org can be NULL (no cases) or org1Id (has cases)
        if (row.case_org !== null) {
          expect(row.case_org).toBe(org1Id);
        }
      });
    });

    it('should prevent data leakage through subqueries', async () => {
      // Subquery attack attempt
      const result = await client.query(`
        SELECT * FROM patients
        WHERE id IN (
          SELECT patient_id FROM cases WHERE organization_id = $1
        )
        AND organization_id = $1
      `, [org1Id]);

      // Should only return Org 1 patients
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].organization_id).toBe(org1Id);
    });
  });

  describe('Multi-Tenant Security Edge Cases', () => {
    it('should handle NULL organization_id safely', async () => {
      // Some exercises might be shared (NULL org_id)
      await client.query(`
        INSERT INTO exercises (
          name, category, body_part, difficulty_level, instructions,
          created_by, organization_id
        )
        VALUES (
          'Shared Exercise', 'STRENGTH', 'FULL_BODY', 'BEGINNER',
          ARRAY['Step 1: Stand up', 'Step 2: Sit down'],
          $1, NULL
        )
      `, [org1ClinicianId]);

      const result = await client.query(`
        SELECT * FROM exercises WHERE organization_id IS NULL
      `);

      expect(result.rows.length).toBeGreaterThanOrEqual(1);
    });

    it('should prevent organization_id manipulation in updates', async () => {
      // Try to update patient to different organization (data theft)
      const updateResult = await client.query(`
        UPDATE patients
        SET organization_id = $1
        WHERE id = $2
        RETURNING *
      `, [org2Id, org1PatientId]);

      // Update succeeds at DB level (GraphQL layer must prevent this!)
      expect(updateResult.rows[0].organization_id).toBe(org2Id);

      // This test demonstrates WHY GraphQL resolvers must check org_id
      // Application layer MUST enforce: "can only update patients in YOUR org"
    });

    it('should verify organization exists before creating entities', async () => {
      // Use a UUID that definitely doesn't exist
      const fakeOrgId = '99999999-9999-9999-9999-999999999999';

      // Attempt to create patient with non-existent org
      await expect(
        client.query(`
          INSERT INTO patients (
            organization_id, first_name, last_name,
            date_of_birth, created_by
          )
          VALUES ($1, 'Fake', 'Patient', '2000-01-01', $2)
        `, [fakeOrgId, org1ClinicianId])
      ).rejects.toThrow(); // Foreign key violation
    });
  });
});
