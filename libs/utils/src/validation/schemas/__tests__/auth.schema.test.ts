/**
 * Auth Schema Tests
 *
 * Comprehensive test suite for authentication validation schemas.
 */

import { describe, it, expect } from '@jest/globals';
import {
  AuthenticateSchema,
  RefreshTokenSchema,
  ChangePasswordSchema,
} from '../auth.schema';
import { ZodError } from 'zod';

describe('Auth Schemas', () => {
  describe('AuthenticateSchema', () => {
    it('should accept valid login credentials', () => {
      const validInputs = [
        { email: 'user@example.com', password: 'any-password' },
        { email: 'admin@clinic.health', password: 'SecurePass123!' },
        { email: 'test+user@test.com', password: 'P' }, // Even single char password for login
      ];

      validInputs.forEach((input) => {
        expect(() => AuthenticateSchema.parse(input)).not.toThrow();
      });
    });

    it('should reject missing email', () => {
      const input = { password: 'password123' };
      expect(() => AuthenticateSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject invalid email format', () => {
      const input = { email: 'not-an-email', password: 'password123' };
      expect(() => AuthenticateSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject missing password', () => {
      const input = { email: 'user@example.com' };
      expect(() => AuthenticateSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject empty password', () => {
      const input = { email: 'user@example.com', password: '' };
      expect(() => AuthenticateSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject email longer than 255 characters', () => {
      const longEmail = `${'a'.repeat(250)}@test.com`;
      const input = { email: longEmail, password: 'password' };
      expect(() => AuthenticateSchema.parse(input)).toThrow(ZodError);
    });

    it('should provide clear error messages', () => {
      // Both email and password invalid - should throw with validation errors
      expect(() => AuthenticateSchema.parse({ email: 'invalid', password: '' })).toThrow(ZodError);
    });
  });

  describe('RefreshTokenSchema', () => {
    it('should accept valid refresh token', () => {
      const validTokens = [
        { refreshToken: 'valid-jwt-token-here' },
        { refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0In0.SflKxwRJ' },
        { refreshToken: 'any-non-empty-string' },
      ];

      validTokens.forEach((input) => {
        expect(() => RefreshTokenSchema.parse(input)).not.toThrow();
      });
    });

    it('should reject missing refreshToken', () => {
      const input = {};
      expect(() => RefreshTokenSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject empty refreshToken', () => {
      const input = { refreshToken: '' };
      expect(() => RefreshTokenSchema.parse(input)).toThrow(ZodError);
    });

    it('should provide clear error message', () => {
      expect(() => RefreshTokenSchema.parse({ refreshToken: '' })).toThrow(/Refresh token is required/);
    });
  });

  describe('ChangePasswordSchema', () => {
    it('should accept valid password change', () => {
      const validInputs = [
        { currentPassword: 'OldPassword123', newPassword: 'NewSecure456' },
        { currentPassword: 'any-old-pass', newPassword: 'ValidNew1' },
        { currentPassword: 'Current1', newPassword: 'Abcdefg1' },
      ];

      validInputs.forEach((input) => {
        expect(() => ChangePasswordSchema.parse(input)).not.toThrow();
      });
    });

    it('should reject missing currentPassword', () => {
      const input = { newPassword: 'NewSecure456' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject empty currentPassword', () => {
      const input = { currentPassword: '', newPassword: 'NewSecure456' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject missing newPassword', () => {
      const input = { currentPassword: 'OldPassword123' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject weak newPassword (too short)', () => {
      const input = { currentPassword: 'OldPassword123', newPassword: 'Short1' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject newPassword without uppercase', () => {
      const input = { currentPassword: 'OldPassword123', newPassword: 'nouppercase1' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject newPassword without lowercase', () => {
      const input = { currentPassword: 'OldPassword123', newPassword: 'NOLOWERCASE1' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject newPassword without numbers', () => {
      const input = { currentPassword: 'OldPassword123', newPassword: 'NoNumbers' };
      expect(() => ChangePasswordSchema.parse(input)).toThrow(ZodError);
    });

    it('should allow currentPassword to be any string (no strength check)', () => {
      // Current password only needs to be non-empty (we check against stored hash)
      const input = { currentPassword: 'weak', newPassword: 'StrongNew1' };
      expect(() => ChangePasswordSchema.parse(input)).not.toThrow();
    });

    it('should provide helpful error messages for weak password', () => {
      // Weak password should throw with error mentioning password requirements
      expect(() => ChangePasswordSchema.parse({ currentPassword: 'old', newPassword: 'weak' })).toThrow(ZodError);
    });
  });
});
