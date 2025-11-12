/**
 * AllergyIntolerance Repository Tests
 *
 * Tests the allergy intolerance repository CRUD operations and filtering.
 * CRITICAL: Tests patient safety features (findByCriticality).
 */

import { AllergyIntoleranceRepository } from '../allergy-intolerances.repository';
import { query } from '../../../database/db';
import {
  Criticality,
  AllergyCategory,
  ClinicalStatus,
} from '../allergy-intolerances.types';

describe('AllergyIntoleranceRepository', () => {
  let repository: AllergyIntoleranceRepository;

  beforeAll(() => {
    repository = new AllergyIntoleranceRepository();
  });

  /**
   * Helper to create test organization, user, and patient for each test
   */
  async function createTestData() {
    // Create organization (using new schema fields)
    const orgResult = await query(
      `INSERT INTO organizations (name, type, subdomain, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant)
       VALUES ('Test Allergy Org ' || gen_random_uuid(), 'SMALL_CLINIC', 'test-allergy-' || gen_random_uuid(), true, true)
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
      `INSERT INTO patients (organization_id, first_name, last_name, date_of_birth, created_by, updated_by)
       VALUES ($1, 'Test', 'Patient', '1980-01-01', $2, $2)
       RETURNING id`,
      [orgId, userId]
    );
    const patientId = patientResult.rows[0].id;

    return { orgId, userId, patientId };
  }

  describe('create', () => {
    it('should create a new allergy intolerance', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'Penicillin',
        rxnormCode: '7980',
        rxnormDisplay: 'Penicillin',
        reactionManifestation: ['rash', 'hives'],
        reactionSeverity: 'moderate',
        reactionDescription: 'Developed rash and hives after taking penicillin',
      };

      const allergy = await repository.create(input, orgId, userId);

      expect(allergy).toBeDefined();
      expect(allergy.id).toBeDefined();
      expect(allergy.patientId).toBe(patientId);
      expect(allergy.category).toBe(AllergyCategory.MEDICATION);
      expect(allergy.criticality).toBe(Criticality.HIGH);
      expect(allergy.textDescription).toBe('Penicillin');
      expect(allergy.rxnormCode).toBe('7980');
      expect(allergy.reactionManifestation).toEqual(['rash', 'hives']);
      expect(allergy.clinicalStatus).toBe(ClinicalStatus.ACTIVE);
      expect(allergy.organizationId).toBe(orgId);
    });

    it('should create allergy with minimal data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.FOOD,
        criticality: Criticality.LOW,
        textDescription: 'Peanuts',
      };

      const allergy = await repository.create(input, orgId, userId);

      expect(allergy).toBeDefined();
      expect(allergy.textDescription).toBe('Peanuts');
      expect(allergy.category).toBe(AllergyCategory.FOOD);
      expect(allergy.criticality).toBe(Criticality.LOW);
      expect(allergy.rxnormCode).toBeUndefined();
      expect(allergy.reactionManifestation).toBeUndefined();
    });

    it('should create allergy with unable-to-assess criticality', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.ENVIRONMENT,
        criticality: Criticality.UNABLE_TO_ASSESS,
        textDescription: 'Dust',
      };

      const allergy = await repository.create(input, orgId, userId);

      expect(allergy.criticality).toBe(Criticality.UNABLE_TO_ASSESS);
    });
  });

  describe('findById', () => {
    it('should find allergy by ID', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'Aspirin',
      };

      const created = await repository.create(input, orgId, userId);
      const found = await repository.findById(created.id, orgId);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created.id);
      expect(found?.textDescription).toBe('Aspirin');
    });

    it('should return null for non-existent allergy', async () => {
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
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'Ibuprofen',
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
    it('should update allergy data', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'Codeine',
      };

      const created = await repository.create(input, orgId, userId);

      const updateInput = {
        reactionManifestation: ['nausea', 'vomiting'],
        reactionSeverity: 'mild' as 'mild' | 'moderate' | 'severe',
        reactionDescription: 'Updated after consultation',
      };

      const updated = await repository.update(created.id, updateInput, orgId, userId);

      expect(updated.reactionManifestation).toEqual(['nausea', 'vomiting']);
      expect(updated.reactionSeverity).toBe('mild');
      expect(updated.reactionDescription).toBe('Updated after consultation');
      expect(updated.textDescription).toBe('Codeine'); // unchanged
    });

    it('should update criticality level', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.LOW,
        textDescription: 'Latex',
      };

      const created = await repository.create(input, orgId, userId);

      const updated = await repository.update(
        created.id,
        { criticality: Criticality.HIGH },
        orgId,
        userId
      );

      expect(updated.criticality).toBe(Criticality.HIGH);
    });
  });

  describe('findByPatient', () => {
    it('should find all allergies for a patient', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create multiple allergies
      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Penicillin',
        },
        orgId,
        userId
      );

      await repository.create(
        {
          patientId,
          category: AllergyCategory.FOOD,
          criticality: Criticality.LOW,
          textDescription: 'Shellfish',
        },
        orgId,
        userId
      );

      const allergies = await repository.findByPatient(patientId, orgId);

      expect(allergies.length).toBeGreaterThanOrEqual(2);
      allergies.forEach((allergy) => {
        expect(allergy.patientId).toBe(patientId);
        expect(allergy.organizationId).toBe(orgId);
      });
    });

    it('should return allergies ordered by criticality (high first)', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.LOW,
          textDescription: 'Low criticality allergy',
        },
        orgId,
        userId
      );

      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'High criticality allergy',
        },
        orgId,
        userId
      );

      const allergies = await repository.findByPatient(patientId, orgId);

      // High criticality should come first
      expect(allergies.length).toBeGreaterThanOrEqual(2);
      const firstHigh = allergies.findIndex(a => a.criticality === Criticality.HIGH);
      const firstLow = allergies.findIndex(a => a.criticality === Criticality.LOW);
      expect(firstHigh).toBeLessThan(firstLow);
    });
  });

  describe('findActive', () => {
    it('should find only active allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create active allergy
      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Active allergy',
        },
        orgId,
        userId
      );

      // Create resolved allergy
      const resolved = await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Resolved allergy',
        },
        orgId,
        userId
      );
      await repository.updateClinicalStatus(
        resolved.id,
        ClinicalStatus.RESOLVED,
        orgId,
        userId
      );

      const activeAllergies = await repository.findActive(patientId, orgId);

      expect(activeAllergies.length).toBeGreaterThan(0);
      activeAllergies.forEach((allergy) => {
        expect(allergy.clinicalStatus).toBe(ClinicalStatus.ACTIVE);
      });
    });
  });

  describe('findByCriticality (PATIENT SAFETY CRITICAL)', () => {
    it('should find high criticality allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create high criticality allergy
      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'High criticality drug',
        },
        orgId,
        userId
      );

      // Create low criticality allergy
      await repository.create(
        {
          patientId,
          category: AllergyCategory.FOOD,
          criticality: Criticality.LOW,
          textDescription: 'Low criticality food',
        },
        orgId,
        userId
      );

      const highAllergies = await repository.findByCriticality(
        patientId,
        Criticality.HIGH,
        orgId
      );

      expect(highAllergies.length).toBeGreaterThan(0);
      highAllergies.forEach((allergy) => {
        expect(allergy.criticality).toBe(Criticality.HIGH);
        expect(allergy.clinicalStatus).toBe(ClinicalStatus.ACTIVE);
      });
    });

    it('should find low criticality allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.FOOD,
          criticality: Criticality.LOW,
          textDescription: 'Mild food allergy',
        },
        orgId,
        userId
      );

      const lowAllergies = await repository.findByCriticality(
        patientId,
        Criticality.LOW,
        orgId
      );

      expect(lowAllergies.length).toBeGreaterThan(0);
      lowAllergies.forEach((allergy) => {
        expect(allergy.criticality).toBe(Criticality.LOW);
      });
    });

    it('should find unable-to-assess criticality allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.ENVIRONMENT,
          criticality: Criticality.UNABLE_TO_ASSESS,
          textDescription: 'Unknown substance',
        },
        orgId,
        userId
      );

      const unknownAllergies = await repository.findByCriticality(
        patientId,
        Criticality.UNABLE_TO_ASSESS,
        orgId
      );

      expect(unknownAllergies.length).toBeGreaterThan(0);
      unknownAllergies.forEach((allergy) => {
        expect(allergy.criticality).toBe(Criticality.UNABLE_TO_ASSESS);
      });
    });

    it('should only return active allergies by criticality', async () => {
      const { orgId, userId, patientId } = await createTestData();

      // Create active high criticality allergy
      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Active high criticality',
        },
        orgId,
        userId
      );

      // Create resolved high criticality allergy
      const resolved = await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Resolved high criticality',
        },
        orgId,
        userId
      );
      await repository.updateClinicalStatus(
        resolved.id,
        ClinicalStatus.RESOLVED,
        orgId,
        userId
      );

      const highAllergies = await repository.findByCriticality(
        patientId,
        Criticality.HIGH,
        orgId
      );

      // Should only return active allergies
      highAllergies.forEach((allergy) => {
        expect(allergy.clinicalStatus).toBe(ClinicalStatus.ACTIVE);
      });
    });
  });

  describe('findByCategory', () => {
    it('should find medication allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Medication allergy',
        },
        orgId,
        userId
      );

      await repository.create(
        {
          patientId,
          category: AllergyCategory.FOOD,
          criticality: Criticality.LOW,
          textDescription: 'Food allergy',
        },
        orgId,
        userId
      );

      const medicationAllergies = await repository.findByCategory(
        patientId,
        AllergyCategory.MEDICATION,
        orgId
      );

      expect(medicationAllergies.length).toBeGreaterThan(0);
      medicationAllergies.forEach((allergy) => {
        expect(allergy.category).toBe(AllergyCategory.MEDICATION);
        expect(allergy.clinicalStatus).toBe(ClinicalStatus.ACTIVE);
      });
    });

    it('should find food allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.FOOD,
          criticality: Criticality.LOW,
          textDescription: 'Peanuts',
        },
        orgId,
        userId
      );

      const foodAllergies = await repository.findByCategory(
        patientId,
        AllergyCategory.FOOD,
        orgId
      );

      expect(foodAllergies.length).toBeGreaterThan(0);
      foodAllergies.forEach((allergy) => {
        expect(allergy.category).toBe(AllergyCategory.FOOD);
      });
    });

    it('should find environment allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.ENVIRONMENT,
          criticality: Criticality.LOW,
          textDescription: 'Pollen',
        },
        orgId,
        userId
      );

      const envAllergies = await repository.findByCategory(
        patientId,
        AllergyCategory.ENVIRONMENT,
        orgId
      );

      expect(envAllergies.length).toBeGreaterThan(0);
      envAllergies.forEach((allergy) => {
        expect(allergy.category).toBe(AllergyCategory.ENVIRONMENT);
      });
    });

    it('should find biologic allergies', async () => {
      const { orgId, userId, patientId } = await createTestData();

      await repository.create(
        {
          patientId,
          category: AllergyCategory.BIOLOGIC,
          criticality: Criticality.HIGH,
          textDescription: 'Bee venom',
        },
        orgId,
        userId
      );

      const biologicAllergies = await repository.findByCategory(
        patientId,
        AllergyCategory.BIOLOGIC,
        orgId
      );

      expect(biologicAllergies.length).toBeGreaterThan(0);
      biologicAllergies.forEach((allergy) => {
        expect(allergy.category).toBe(AllergyCategory.BIOLOGIC);
      });
    });
  });

  describe('updateClinicalStatus', () => {
    it('should update clinical status to resolved', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'To be resolved',
      };

      const created = await repository.create(input, orgId, userId);

      const updated = await repository.updateClinicalStatus(
        created.id,
        ClinicalStatus.RESOLVED,
        orgId,
        userId
      );

      expect(updated.clinicalStatus).toBe(ClinicalStatus.RESOLVED);
    });

    it('should update clinical status to inactive', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'To be inactivated',
      };

      const created = await repository.create(input, orgId, userId);

      const updated = await repository.updateClinicalStatus(
        created.id,
        ClinicalStatus.INACTIVE,
        orgId,
        userId
      );

      expect(updated.clinicalStatus).toBe(ClinicalStatus.INACTIVE);
    });
  });

  describe('resolve', () => {
    it('should resolve an allergy', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'To be resolved',
      };

      const created = await repository.create(input, orgId, userId);

      const resolved = await repository.resolve(
        created.id,
        orgId,
        userId
      );

      expect(resolved.clinicalStatus).toBe(ClinicalStatus.RESOLVED);
    });

    it('should resolve allergy using updateClinicalStatus', async () => {
      const { orgId, userId, patientId } = await createTestData();
      const input = {
        patientId,
        category: AllergyCategory.MEDICATION,
        criticality: Criticality.HIGH,
        textDescription: 'To be resolved 2',
      };

      const created = await repository.create(input, orgId, userId);

      const resolved = await repository.updateClinicalStatus(
        created.id,
        ClinicalStatus.RESOLVED,
        orgId,
        userId
      );

      expect(resolved.clinicalStatus).toBe(ClinicalStatus.RESOLVED);
    });
  });

  describe('count', () => {
    it('should count allergies in organization', async () => {
      const { orgId, userId, patientId } = await createTestData();
      await repository.create(
        {
          patientId,
          category: AllergyCategory.MEDICATION,
          criticality: Criticality.HIGH,
          textDescription: 'Count test',
        },
        orgId,
        userId
      );

      const count = await repository.count(orgId);
      expect(count).toBeGreaterThan(0);
    });
  });
});
