/**
 * Auth Resolvers Tests
 *
 * Tests authentication resolvers (login, logout, token refresh, password changes).
 * Mocks HIPAAAuthService to avoid ESM import issues in Jest.
 */

import { authResolvers } from '../auth.resolvers';
import { query } from '../../../database/db';

// Mock the HIPAAAuthService
jest.mock('../../../auth', () => ({
  HIPAAAuthService: {
    authenticate: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
    changePassword: jest.fn(),
  },
}));

// Import the mocked service
import { HIPAAAuthService } from '../../../auth';

describe('Auth Resolvers', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('Query: me', () => {
    it('should return current user data', async () => {
      // Create organization and user
      const orgResult = await query(
        `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
         VALUES ('Test Auth Org ' || gen_random_uuid(), 'SMALL_CLINIC', true, true, true)
         RETURNING id`
      );
      const orgId = orgResult.rows[0].id;

      const userResult = await query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
         VALUES ('testuser@example.com', 'hash', 'Test', 'User', 'CLINICIAN', $1)
         RETURNING *`,
        [orgId]
      );
      const user = userResult.rows[0];

      const context = {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          organization_id: user.organization_id,
        },
      };

      const result = await authResolvers.Query.me({}, {}, context);

      expect(result).toBeDefined();
      expect(result.id).toBe(user.id);
      expect(result.email).toBe('testuser@example.com');
      expect(result.firstName).toBe('Test');
      expect(result.lastName).toBe('User');
      expect(result.role).toBe('CLINICIAN');
      expect(result.organizationId).toBe(orgId);
    });

    it('should throw error if not authenticated', async () => {
      const context = {}; // No user in context

      await expect(
        authResolvers.Query.me({}, {}, context)
      ).rejects.toThrow('Authentication required');
    });

    it('should throw error if user not found', async () => {
      const context = {
        user: {
          id: '11111111-1111-1111-1111-111111111111', // Non-existent ID (not the system user)
          email: 'nonexistent@example.com',
          role: 'CLINICIAN',
          organization_id: '11111111-1111-1111-1111-111111111111',
        },
      };

      await expect(
        authResolvers.Query.me({}, {}, context)
      ).rejects.toThrow('User with id 11111111-1111-1111-1111-111111111111 not found');
    });
  });

  describe('Mutation: authenticate', () => {
    it('should authenticate user with valid credentials', async () => {
      const mockAuthResult = {
        token: 'mock-jwt-token',
        refreshToken: 'mock-refresh-token',
        expiresIn: 3600,
        user: {
          id: 'user-123',
          email: 'loginuser@example.com',
          first_name: 'Login',
          last_name: 'User',
          role: 'CLINICIAN',
          organization_id: 'org-123',
        },
      };

      (HIPAAAuthService.authenticate as jest.Mock).mockResolvedValue(mockAuthResult);

      const result = await authResolvers.Mutation.authenticate(
        {},
        { email: 'loginuser@example.com', password: 'password123' }
      );

      expect(HIPAAAuthService.authenticate).toHaveBeenCalledWith(
        'loginuser@example.com',
        'password123'
      );
      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token');
      expect(result.refreshToken).toBe('mock-refresh-token');
      expect(result.expiresIn).toBe(3600);
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe('loginuser@example.com');
      expect(result.user.firstName).toBe('Login');
      expect(result.user.lastName).toBe('User');
    });

    it('should throw error with invalid credentials', async () => {
      (HIPAAAuthService.authenticate as jest.Mock).mockResolvedValue(null);

      await expect(
        authResolvers.Mutation.authenticate(
          {},
          { email: 'nonexistent@example.com', password: 'wrongpassword' }
        )
      ).rejects.toThrow('Invalid email or password');

      expect(HIPAAAuthService.authenticate).toHaveBeenCalledWith(
        'nonexistent@example.com',
        'wrongpassword'
      );
    });
  });

  describe('Mutation: refreshToken', () => {
    it('should refresh token with valid refresh token', async () => {
      const mockRefreshResult = {
        token: 'new-mock-jwt-token',
        refreshToken: 'new-mock-refresh-token',
        expiresIn: 3600,
        user: {
          id: 'user-123',
          email: 'refreshuser@example.com',
          first_name: 'Refresh',
          last_name: 'User',
          role: 'CLINICIAN',
          organization_id: 'org-123',
        },
      };

      (HIPAAAuthService.refreshToken as jest.Mock).mockResolvedValue(mockRefreshResult);

      const result = await authResolvers.Mutation.refreshToken(
        {},
        { refreshToken: 'valid-refresh-token' }
      );

      expect(HIPAAAuthService.refreshToken).toHaveBeenCalledWith('valid-refresh-token');
      expect(result).toBeDefined();
      expect(result.token).toBe('new-mock-jwt-token');
      expect(result.refreshToken).toBe('new-mock-refresh-token');
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe('refreshuser@example.com');
      expect(result.user.firstName).toBe('Refresh');
      expect(result.user.lastName).toBe('User');
    });

    it('should throw error with invalid refresh token', async () => {
      (HIPAAAuthService.refreshToken as jest.Mock).mockResolvedValue(null);

      await expect(
        authResolvers.Mutation.refreshToken(
          {},
          { refreshToken: 'invalid-token' }
        )
      ).rejects.toThrow('Invalid refresh token');

      expect(HIPAAAuthService.refreshToken).toHaveBeenCalledWith('invalid-token');
    });
  });

  describe('Mutation: logout', () => {
    it('should logout user with valid session', async () => {
      (HIPAAAuthService.logout as jest.Mock).mockResolvedValue(undefined);

      const context = {
        session: {
          token: 'valid-token',
        },
      };

      const result = await authResolvers.Mutation.logout({}, {}, context);

      expect(HIPAAAuthService.logout).toHaveBeenCalledWith('valid-token');
      expect(result).toBe(true);
    });

    it('should throw error if no active session', async () => {
      const context = {}; // No session

      await expect(
        authResolvers.Mutation.logout({}, {}, context)
      ).rejects.toThrow('No active session');

      expect(HIPAAAuthService.logout).not.toHaveBeenCalled();
    });
  });

  describe('Mutation: changePassword', () => {
    it('should change password with valid credentials', async () => {
      (HIPAAAuthService.changePassword as jest.Mock).mockResolvedValue(undefined);

      const context = {
        user: {
          id: 'user-123',
          email: 'changepassuser@example.com',
          role: 'CLINICIAN',
          organization_id: 'org-123',
        },
      };

      const result = await authResolvers.Mutation.changePassword(
        {},
        { currentPassword: 'OldPassword1', newPassword: 'NewPassword123' },
        context
      );

      expect(HIPAAAuthService.changePassword).toHaveBeenCalledWith(
        'user-123',
        'OldPassword1',
        'NewPassword123'
      );
      expect(result).toBe(true);
    });

    it('should throw error if not authenticated', async () => {
      const context = {}; // No user

      await expect(
        authResolvers.Mutation.changePassword(
          {},
          { currentPassword: 'OldPass1', newPassword: 'NewPass1' },
          context
        )
      ).rejects.toThrow('Authentication required');

      expect(HIPAAAuthService.changePassword).not.toHaveBeenCalled();
    });

    it('should propagate errors from auth service', async () => {
      (HIPAAAuthService.changePassword as jest.Mock).mockRejectedValue(
        new Error('Current password incorrect')
      );

      const context = {
        user: {
          id: 'user-123',
          email: 'wrongpassuser@example.com',
          role: 'CLINICIAN',
          organization_id: 'org-123',
        },
      };

      await expect(
        authResolvers.Mutation.changePassword(
          {},
          { currentPassword: 'WrongPassword1', newPassword: 'NewPassword1' },
          context
        )
      ).rejects.toThrow('Current password incorrect');

      expect(HIPAAAuthService.changePassword).toHaveBeenCalledWith(
        'user-123',
        'WrongPassword1',
        'NewPassword1'
      );
    });
  });
});
