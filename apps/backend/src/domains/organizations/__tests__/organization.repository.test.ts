/**
 * Organization Repository Tests
 *
 * Tests the organization data access layer.
 */

import { OrganizationRepository } from '../organization.repository';
import { OrganizationType } from '../organization.types';
import { NotFoundError } from '../../shared/errors';

describe('OrganizationRepository', () => {
  let repository: OrganizationRepository;

  beforeAll(() => {
    repository = new OrganizationRepository();
  });

  // Helper to create test organization
  async function createTestOrg(name: string, type: OrganizationType = OrganizationType.SOLO) {
    return repository.create({
      name,
      type,
      email: `${name.toLowerCase().replace(/\s/g, '')}@test.com`,
      phone: '+1234567890',
    });
  }

  // Note: No cleanup needed - test database resets between runs
  // Test organizations don't interfere with each other due to unique names

  describe('create', () => {
    it('should create organization with all fields', async () => {
      const org = await repository.create({
        name: 'Test Clinic',
        type: OrganizationType.SMALL_CLINIC,
        email: 'contact@testclinic.com',
        phone: '+1234567890',
      });

      expect(org.id).toBeDefined();
      expect(org.name).toBe('Test Clinic');
      expect(org.type).toBe(OrganizationType.SMALL_CLINIC);
      expect(org.email).toBe('contact@testclinic.com');
      expect(org.phone).toBe('+1234567890');
      expect(org.hipaaPrivacyRuleAgreed).toBe(false);
      expect(org.hipaaSecurityRuleCompliant).toBe(false);
      expect(org.baaSigned).toBe(false);
      expect(org.hipaaPrivacyRuleAgreedDate).toBeUndefined();
      expect(org.createdAt).toBeDefined();
      expect(org.updatedAt).toBeDefined();
    });

    it('should create organization without email and phone', async () => {
      const org = await repository.create({
        name: 'Test Solo',
        type: OrganizationType.SOLO,
      });

      expect(org.name).toBe('Test Solo');
      expect(org.email).toBeUndefined();
      expect(org.phone).toBeUndefined();
    });

    it('should default HIPAA flags to false', async () => {
      const org = await createTestOrg('Test HIPAA');

      expect(org.hipaaPrivacyRuleAgreed).toBe(false);
      expect(org.hipaaSecurityRuleCompliant).toBe(false);
      expect(org.baaSigned).toBe(false);
      expect(org.hipaaPrivacyRuleAgreedDate).toBeUndefined();
      expect(org.baaSignedDate).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should return organization if exists', async () => {
      const created = await createTestOrg('Test Find');

      const found = await repository.findById(created.id);

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.name).toBe('Test Find');
    });

    it('should return null if organization does not exist', async () => {
      const found = await repository.findById('non-existent-id');

      expect(found).toBeNull();
    });
  });

  describe('findByIdOrFail', () => {
    it('should return organization if exists', async () => {
      const created = await createTestOrg('Test FindOrFail');

      const found = await repository.findByIdOrFail(created.id);

      expect(found.id).toBe(created.id);
      expect(found.name).toBe('Test FindOrFail');
    });

    it('should throw NotFoundError if organization does not exist', async () => {
      await expect(repository.findByIdOrFail('non-existent-id')).rejects.toThrow(
        NotFoundError
      );

      await expect(repository.findByIdOrFail('non-existent-id')).rejects.toThrow(
        "Organization with id 'non-existent-id' not found"
      );
    });
  });

  describe('findAll', () => {
    it('should return all organizations', async () => {
      await createTestOrg('Test All 1');
      await createTestOrg('Test All 2');

      const organizations = await repository.findAll();

      expect(organizations.length).toBeGreaterThanOrEqual(2);
      expect(organizations.some((org) => org.name === 'Test All 1')).toBe(true);
      expect(organizations.some((org) => org.name === 'Test All 2')).toBe(true);
    });

    it('should respect limit parameter', async () => {
      await createTestOrg('Test Limit 1');
      await createTestOrg('Test Limit 2');
      await createTestOrg('Test Limit 3');

      const organizations = await repository.findAll(2);

      expect(organizations.length).toBeLessThanOrEqual(2);
    });

    it('should return organizations sorted by name', async () => {
      await createTestOrg('Test Z');
      await createTestOrg('Test A');

      const organizations = await repository.findAll();

      // Find our test orgs
      const testOrgs = organizations.filter((org) => org.name.startsWith('Test'));

      // Should be sorted alphabetically
      for (let i = 1; i < testOrgs.length; i++) {
        expect(testOrgs[i - 1].name.localeCompare(testOrgs[i].name)).toBeLessThanOrEqual(0);
      }
    });
  });

  describe('update', () => {
    it('should update organization name', async () => {
      const org = await createTestOrg('Test Update');
      const userId = org.id; // Use valid UUID

      // Add delay to ensure timestamp changes
      await new Promise(resolve => setTimeout(resolve, 10));

      const updated = await repository.update(org.id, { name: 'Updated Name' }, userId);

      expect(updated.name).toBe('Updated Name');
      expect(updated.type).toBe(org.type); // Unchanged
      expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(new Date(org.updatedAt).getTime());
    });

    it('should update organization type', async () => {
      const org = await createTestOrg('Test Type');
      const userId = org.id;

      const updated = await repository.update(
        org.id,
        { type: OrganizationType.LARGE_CLINIC },
        userId
      );

      expect(updated.type).toBe(OrganizationType.LARGE_CLINIC);
      expect(updated.name).toBe('Test Type'); // Unchanged
    });

    it('should update email and phone', async () => {
      const org = await createTestOrg('Test Contact');
      const userId = org.id;

      const updated = await repository.update(
        org.id,
        {
          email: 'newemail@test.com',
          phone: '+9876543210',
        },
        userId
      );

      expect(updated.email).toBe('newemail@test.com');
      expect(updated.phone).toBe('+9876543210');
    });

    it('should update only provided fields', async () => {
      const org = await createTestOrg('Test Partial');
      const userId = org.id;

      const updated = await repository.update(org.id, { name: 'Partial Update' }, userId);

      expect(updated.name).toBe('Partial Update');
      expect(updated.type).toBe(org.type);
      expect(updated.email).toBe(org.email);
      expect(updated.phone).toBe(org.phone);
    });

    it('should throw NotFoundError if organization does not exist', async () => {
      // Use a random UUID that definitely doesn't exist
      const fakeUuid = 'ffffffff-ffff-ffff-ffff-ffffffffffff';
      await expect(
        repository.update(fakeUuid, { name: 'Test' }, fakeUuid)
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('acceptHipaaPrivacyRule', () => {
    it('should accept HIPAA Privacy Rule', async () => {
      const org = await createTestOrg('Test HIPAA Accept');

      const updated = await repository.acceptHipaaPrivacyRule(org.id);

      expect(updated.hipaaPrivacyRuleAgreed).toBe(true);
      expect(updated.hipaaPrivacyRuleAgreedDate).toBeDefined();
    });

    it('should throw NotFoundError if organization does not exist', async () => {
      // Use a random UUID that definitely doesn't exist
      const fakeUuid = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
      await expect(
        repository.acceptHipaaPrivacyRule(fakeUuid)
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('signBaa', () => {
    it('should sign BAA', async () => {
      const org = await createTestOrg('Test BAA Sign');

      const updated = await repository.signBaa(org.id, 'https://example.com/baa.pdf');

      expect(updated.baaSigned).toBe(true);
      expect(updated.baaSignedDate).toBeDefined();
      expect(updated.baaDocumentLocation).toBe('https://example.com/baa.pdf');
    });

    it('should throw NotFoundError if organization does not exist', async () => {
      const fakeUuid = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
      await expect(repository.signBaa(fakeUuid)).rejects.toThrow(NotFoundError);
    });
  });

  describe('isHipaaCompliant', () => {
    it('should return false for new organization', async () => {
      const org = await createTestOrg('Test HIPAA Status');

      const isCompliant = await repository.isHipaaCompliant(org.id);

      expect(isCompliant).toBe(false);
    });

    it('should return true after all HIPAA requirements met', async () => {
      const org = await createTestOrg('Test HIPAA Complete');

      // Accept Privacy Rule
      await repository.acceptHipaaPrivacyRule(org.id);

      // Sign BAA
      await repository.signBaa(org.id);

      // Mark Security Rule compliant
      await repository.update(org.id, { hipaaSecurityRuleCompliant: true }, org.id);

      const isCompliant = await repository.isHipaaCompliant(org.id);

      expect(isCompliant).toBe(true);
    });

    it('should return false if only some requirements met', async () => {
      const org = await createTestOrg('Test HIPAA Partial');

      // Only accept Privacy Rule
      await repository.acceptHipaaPrivacyRule(org.id);

      const isCompliant = await repository.isHipaaCompliant(org.id);

      expect(isCompliant).toBe(false);
    });

    it('should throw NotFoundError if organization does not exist', async () => {
      const fakeUuid = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
      await expect(repository.isHipaaCompliant(fakeUuid)).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('countAll', () => {
    it('should count all organizations', async () => {
      const countBefore = await repository.countAll();

      await createTestOrg('Test Count 1');
      await createTestOrg('Test Count 2');

      const countAfter = await repository.countAll();

      expect(countAfter).toBe(countBefore + 2);
    });
  });
});
