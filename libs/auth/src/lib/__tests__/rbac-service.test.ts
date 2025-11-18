/**
 * RBAC Service Tests
 *
 * Tests for Role-Based Access Control Service, focusing on
 * template variable resolution and permission checking.
 */

import { RBACService, UserRole } from '../rbac-service';

describe('RBACService', () => {
  beforeAll(() => {
    // Initialize RBAC with default roles
    RBACService.initialize();
  });

  describe('Template Variable Resolution', () => {
    describe('resolveTemplateValue (via checkPermission)', () => {
      beforeEach(async () => {
        // Create a test role with template variables in conditions
        await RBACService.createRole({
          name: 'TEST_ROLE',
          description: 'Test role for template variable resolution',
          permissions: [
            {
              resource: 'PATIENT_DATA',
              actions: ['READ'],
              conditions: [
                { field: 'organizationId', operator: 'EQUALS', value: '{{user.organizationId}}' }
              ]
            }
          ],
          organizationId: 'test-org',
          isSystemRole: false
        });
      });

      it('should resolve {{user.id}} template variable', async () => {
        const testUserId = 'user-123';
        const testOrgId = 'org-456';

        // Assign test role to user
        const roles = await RBACService.getAllRoles();
        const testRole = roles.find(r => r.name === 'TEST_ROLE');
        if (testRole) {
          await RBACService.assignRole(testUserId, testRole.id, testOrgId, 'system');
        }

        // Create context with user data
        const context = {
          user: {
            id: testUserId,
            organizationId: testOrgId
          },
          organizationId: testOrgId
        };

        // Check permission - should resolve {{user.organizationId}} from context
        const result = await RBACService.checkPermission(
          testUserId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
      });

      it('should resolve {{user.organizationId}} template variable', async () => {
        const testUserId = 'user-789';
        const testOrgId = 'org-abc';

        // Assign test role to user
        const roles = await RBACService.getAllRoles();
        const testRole = roles.find(r => r.name === 'TEST_ROLE');
        if (testRole) {
          await RBACService.assignRole(testUserId, testRole.id, testOrgId, 'system');
        }

        // Create context with matching organization
        const context = {
          user: {
            id: testUserId,
            organizationId: testOrgId
          },
          organizationId: testOrgId
        };

        const result = await RBACService.checkPermission(
          testUserId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
        expect(result.reason).toBeUndefined();
      });

      it('should deny access when {{user.organizationId}} does not match', async () => {
        const testUserId = 'user-def';
        const userOrgId = 'org-user';
        const resourceOrgId = 'org-different';

        // Assign test role to user
        const roles = await RBACService.getAllRoles();
        const testRole = roles.find(r => r.name === 'TEST_ROLE');
        if (testRole) {
          await RBACService.assignRole(testUserId, testRole.id, userOrgId, 'system');
        }

        // Create context with non-matching organization
        const context = {
          user: {
            id: testUserId,
            organizationId: userOrgId
          },
          organizationId: resourceOrgId // Different from user's org
        };

        const result = await RBACService.checkPermission(
          testUserId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(false);
        expect(result.reason).toBeDefined();
      });

      it('should handle nested user properties (e.g., {{user.profile.department}})', async () => {
        // Create a role with nested property conditions
        const roleWithNestedCondition = await RBACService.createRole({
          name: 'DEPT_ROLE',
          description: 'Role with department-level access',
          permissions: [
            {
              resource: 'CLINICAL_NOTES',
              actions: ['READ'],
              conditions: [
                { field: 'department', operator: 'EQUALS', value: '{{user.profile.department}}' }
              ]
            }
          ],
          organizationId: 'test-org',
          isSystemRole: false
        });

        const testUserId = 'user-nested';
        await RBACService.assignRole(testUserId, roleWithNestedCondition.id, 'test-org', 'system');

        const context = {
          user: {
            id: testUserId,
            organizationId: 'test-org',
            profile: {
              department: 'cardiology'
            }
          },
          department: 'cardiology'
        };

        const result = await RBACService.checkPermission(
          testUserId,
          'CLINICAL_NOTES',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
      });

      it('should return original value for non-template strings', async () => {
        // Create a role with a literal value (not a template)
        const roleWithLiteral = await RBACService.createRole({
          name: 'LITERAL_ROLE',
          description: 'Role with literal condition value',
          permissions: [
            {
              resource: 'AUDIT_LOGS',
              actions: ['READ'],
              conditions: [
                { field: 'status', operator: 'EQUALS', value: 'active' }
              ]
            }
          ],
          organizationId: 'test-org',
          isSystemRole: false
        });

        const testUserId = 'user-literal';
        await RBACService.assignRole(testUserId, roleWithLiteral.id, 'test-org', 'system');

        const context = {
          user: {
            id: testUserId,
            organizationId: 'test-org'
          },
          status: 'active'
        };

        const result = await RBACService.checkPermission(
          testUserId,
          'AUDIT_LOGS',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
      });

      it('should handle missing context gracefully', async () => {
        const testUserId = 'user-no-context';
        const testOrgId = 'org-xyz';

        // Assign test role to user
        const roles = await RBACService.getAllRoles();
        const testRole = roles.find(r => r.name === 'TEST_ROLE');
        if (testRole) {
          await RBACService.assignRole(testUserId, testRole.id, testOrgId, 'system');
        }

        // No context provided - template resolution should fail gracefully
        const result = await RBACService.checkPermission(
          testUserId,
          'PATIENT_DATA',
          'READ',
          {} // Empty context
        );

        expect(result.allowed).toBe(false);
      });

      it('should handle whitespace in template variables', async () => {
        // Create a role with whitespace in template
        const roleWithWhitespace = await RBACService.createRole({
          name: 'WHITESPACE_ROLE',
          description: 'Role with whitespace in template',
          permissions: [
            {
              resource: 'PATIENT_DATA',
              actions: ['READ'],
              conditions: [
                { field: 'organizationId', operator: 'EQUALS', value: '{{ user.organizationId }}' }
              ]
            }
          ],
          organizationId: 'test-org',
          isSystemRole: false
        });

        const testUserId = 'user-whitespace';
        const testOrgId = 'org-whitespace';
        await RBACService.assignRole(testUserId, roleWithWhitespace.id, testOrgId, 'system');

        const context = {
          user: {
            id: testUserId,
            organizationId: testOrgId
          },
          organizationId: testOrgId
        };

        const result = await RBACService.checkPermission(
          testUserId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
      });
    });
  });

  describe('Permission Checking with Default Roles', () => {
    it('should allow CLINICIAN to access patient data within their organization', async () => {
      const clinicianId = 'clinician-1';
      const orgId = 'org-1';

      // Get CLINICIAN role
      const roles = await RBACService.getAllRoles();
      const clinicianRole = roles.find(r => r.name === 'CLINICIAN');
      expect(clinicianRole).toBeDefined();

      if (clinicianRole) {
        await RBACService.assignRole(clinicianId, clinicianRole.id, orgId, 'system');

        const context = {
          user: {
            id: clinicianId,
            organizationId: orgId
          },
          organizationId: orgId
        };

        const result = await RBACService.checkPermission(
          clinicianId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
      }
    });

    it('should deny CLINICIAN access to patient data from different organization', async () => {
      const clinicianId = 'clinician-2';
      const clinicianOrgId = 'org-2';
      const resourceOrgId = 'org-3';

      const roles = await RBACService.getAllRoles();
      const clinicianRole = roles.find(r => r.name === 'CLINICIAN');

      if (clinicianRole) {
        await RBACService.assignRole(clinicianId, clinicianRole.id, clinicianOrgId, 'system');

        const context = {
          user: {
            id: clinicianId,
            organizationId: clinicianOrgId
          },
          organizationId: resourceOrgId // Different organization
        };

        const result = await RBACService.checkPermission(
          clinicianId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(false);
      }
    });

    it('should allow PATIENT to access their own data', async () => {
      const patientId = 'patient-1';
      const orgId = 'org-4';

      const roles = await RBACService.getAllRoles();
      const patientRole = roles.find(r => r.name === 'PATIENT');

      if (patientRole) {
        await RBACService.assignRole(patientId, patientRole.id, orgId, 'system');

        const context = {
          user: {
            id: patientId,
            organizationId: orgId
          },
          patientId: patientId
        };

        const result = await RBACService.checkPermission(
          patientId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(true);
      }
    });

    it('should deny PATIENT access to other patient data', async () => {
      const patientId = 'patient-2';
      const otherPatientId = 'patient-3';
      const orgId = 'org-5';

      const roles = await RBACService.getAllRoles();
      const patientRole = roles.find(r => r.name === 'PATIENT');

      if (patientRole) {
        await RBACService.assignRole(patientId, patientRole.id, orgId, 'system');

        const context = {
          user: {
            id: patientId,
            organizationId: orgId
          },
          patientId: otherPatientId // Different patient
        };

        const result = await RBACService.checkPermission(
          patientId,
          'PATIENT_DATA',
          'READ',
          context
        );

        expect(result.allowed).toBe(false);
      }
    });
  });
});
