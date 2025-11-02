/**
 * Tests for organization guard utilities
 */

import {
  UserRole,
  GuardUser,
  GuardContext,
  requireAuth,
  requireRole,
  requireClinician,
  requireAdmin,
  requireStaff,
  requireOrganization,
  requireResourceAccess,
  isOwner,
  requireOwnerOrStaff,
  getOrganizationId,
  getUserId,
  hasRole,
  isAuthenticated,
} from '../organization-guard';

import {
  UnauthenticatedError,
  UnauthorizedError,
  OrganizationMismatchError,
} from '../errors';

describe('Organization Guard Utilities', () => {
  // Test users
  const mockClinician: GuardUser = {
    id: 'user-1',
    email: 'clinician@test.com',
    role: UserRole.CLINICIAN,
    organization_id: 'org-1',
  };

  const mockAdmin: GuardUser = {
    id: 'user-2',
    email: 'admin@test.com',
    role: UserRole.CLINIC_ADMIN,
    organization_id: 'org-1',
  };

  const mockPatient: GuardUser = {
    id: 'user-3',
    email: 'patient@test.com',
    role: UserRole.PATIENT,
    organization_id: 'org-1',
  };

  const mockUserFromDifferentOrg: GuardUser = {
    id: 'user-4',
    email: 'other@test.com',
    role: UserRole.CLINICIAN,
    organization_id: 'org-2',
  };

  describe('requireAuth', () => {
    it('should return user if authenticated', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireAuth(context);

      expect(user).toEqual(mockClinician);
    });

    it('should throw UnauthenticatedError if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(() => requireAuth(context)).toThrow(UnauthenticatedError);
      expect(() => requireAuth(context)).toThrow('You must be logged in');
    });
  });

  describe('requireRole', () => {
    it('should return user if has required role (single)', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireRole(context, UserRole.CLINICIAN);

      expect(user).toEqual(mockClinician);
    });

    it('should return user if has one of required roles (array)', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireRole(context, [UserRole.CLINICIAN, UserRole.CLINIC_ADMIN]);

      expect(user).toEqual(mockClinician);
    });

    it('should throw UnauthorizedError if wrong role', () => {
      const context: GuardContext = { user: mockClinician };

      expect(() => requireRole(context, UserRole.PATIENT)).toThrow(UnauthorizedError);
      expect(() => requireRole(context, UserRole.PATIENT)).toThrow(
        'This action requires one of the following roles: PATIENT'
      );
    });

    it('should throw UnauthenticatedError if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(() => requireRole(context, UserRole.CLINICIAN)).toThrow(UnauthenticatedError);
    });
  });

  describe('requireClinician', () => {
    it('should return clinician user', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireClinician(context);

      expect(user).toEqual(mockClinician);
    });

    it('should throw if not clinician', () => {
      const context: GuardContext = { user: mockPatient };

      expect(() => requireClinician(context)).toThrow(UnauthorizedError);
    });
  });

  describe('requireAdmin', () => {
    it('should return admin user', () => {
      const context: GuardContext = { user: mockAdmin };
      const user = requireAdmin(context);

      expect(user).toEqual(mockAdmin);
    });

    it('should throw if not admin', () => {
      const context: GuardContext = { user: mockClinician };

      expect(() => requireAdmin(context)).toThrow(UnauthorizedError);
    });
  });

  describe('requireStaff', () => {
    it('should return clinician', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireStaff(context);

      expect(user).toEqual(mockClinician);
    });

    it('should return admin', () => {
      const context: GuardContext = { user: mockAdmin };
      const user = requireStaff(context);

      expect(user).toEqual(mockAdmin);
    });

    it('should throw if patient', () => {
      const context: GuardContext = { user: mockPatient };

      expect(() => requireStaff(context)).toThrow(UnauthorizedError);
    });
  });

  describe('requireOrganization', () => {
    it('should pass if same organization', () => {
      expect(() => requireOrganization(mockClinician, 'org-1')).not.toThrow();
    });

    it('should throw OrganizationMismatchError if different organization', () => {
      expect(() => requireOrganization(mockClinician, 'org-2')).toThrow(
        OrganizationMismatchError
      );
      expect(() => requireOrganization(mockClinician, 'org-2')).toThrow(
        'Access denied: resource belongs to a different organization'
      );
    });
  });

  describe('requireResourceAccess', () => {
    it('should return user if authenticated and same organization', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireResourceAccess(context, 'org-1');

      expect(user).toEqual(mockClinician);
    });

    it('should throw if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(() => requireResourceAccess(context, 'org-1')).toThrow(
        UnauthenticatedError
      );
    });

    it('should throw if different organization', () => {
      const context: GuardContext = { user: mockClinician };

      expect(() => requireResourceAccess(context, 'org-2')).toThrow(
        OrganizationMismatchError
      );
    });
  });

  describe('isOwner', () => {
    it('should return true if user owns resource', () => {
      const context: GuardContext = { user: mockPatient };

      expect(isOwner(context, 'user-3')).toBe(true);
    });

    it('should return false if user does not own resource', () => {
      const context: GuardContext = { user: mockPatient };

      expect(isOwner(context, 'user-1')).toBe(false);
    });

    it('should return false if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(isOwner(context, 'user-1')).toBe(false);
    });
  });

  describe('requireOwnerOrStaff', () => {
    it('should allow staff to access any resource in their org', () => {
      const context: GuardContext = { user: mockClinician };
      const user = requireOwnerOrStaff(context, 'different-user-id', 'org-1');

      expect(user).toEqual(mockClinician);
    });

    it('should allow admin to access any resource in their org', () => {
      const context: GuardContext = { user: mockAdmin };
      const user = requireOwnerOrStaff(context, 'different-user-id', 'org-1');

      expect(user).toEqual(mockAdmin);
    });

    it('should allow patient to access their own data', () => {
      const context: GuardContext = { user: mockPatient };
      const user = requireOwnerOrStaff(context, 'user-3', 'org-1');

      expect(user).toEqual(mockPatient);
    });

    it('should throw if patient tries to access other patient data', () => {
      const context: GuardContext = { user: mockPatient };

      expect(() => requireOwnerOrStaff(context, 'user-1', 'org-1')).toThrow(
        UnauthorizedError
      );
      expect(() => requireOwnerOrStaff(context, 'user-1', 'org-1')).toThrow(
        'You can only access your own data'
      );
    });

    it('should throw if staff tries to access cross-org data', () => {
      const context: GuardContext = { user: mockClinician };

      expect(() => requireOwnerOrStaff(context, 'user-4', 'org-2')).toThrow(
        OrganizationMismatchError
      );
    });
  });

  describe('getOrganizationId', () => {
    it('should return organization ID', () => {
      const context: GuardContext = { user: mockClinician };

      expect(getOrganizationId(context)).toBe('org-1');
    });

    it('should throw if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(() => getOrganizationId(context)).toThrow(UnauthenticatedError);
    });
  });

  describe('getUserId', () => {
    it('should return user ID', () => {
      const context: GuardContext = { user: mockClinician };

      expect(getUserId(context)).toBe('user-1');
    });

    it('should throw if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(() => getUserId(context)).toThrow(UnauthenticatedError);
    });
  });

  describe('hasRole', () => {
    it('should return true if user has role (single)', () => {
      const context: GuardContext = { user: mockClinician };

      expect(hasRole(context, UserRole.CLINICIAN)).toBe(true);
    });

    it('should return true if user has one of roles (array)', () => {
      const context: GuardContext = { user: mockClinician };

      expect(hasRole(context, [UserRole.CLINICIAN, UserRole.CLINIC_ADMIN])).toBe(true);
    });

    it('should return false if user does not have role', () => {
      const context: GuardContext = { user: mockClinician };

      expect(hasRole(context, UserRole.PATIENT)).toBe(false);
    });

    it('should return false if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(hasRole(context, UserRole.CLINICIAN)).toBe(false);
    });
  });

  describe('isAuthenticated', () => {
    it('should return true if authenticated', () => {
      const context: GuardContext = { user: mockClinician };

      expect(isAuthenticated(context)).toBe(true);
    });

    it('should return false if not authenticated', () => {
      const context: GuardContext = { user: null };

      expect(isAuthenticated(context)).toBe(false);
    });
  });
});
