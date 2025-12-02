/**
 * Form Validation Tests
 *
 * Tests for P0 Zod validation schemas used in frontend forms.
 * Ensures client-side validation matches backend validation rules.
 */

import { describe, it, expect } from '@jest/globals';
import {
  AuthenticateSchema,
  ChangePasswordSchema,
  CreatePatientSchema,
  UpdatePatientSchema,
} from '@physio-ai/utils';
import { ZodError } from 'zod';

describe('Form Validation - P0 Schemas', () => {
  describe('AuthenticateSchema (Login Form)', () => {
    it('should accept valid login credentials', () => {
      const validInput = {
        email: 'user@example.com',
        password: 'ValidPassword123',
      };

      expect(() => AuthenticateSchema.parse(validInput)).not.toThrow();
    });

    it('should normalize email to lowercase', () => {
      const input = {
        email: 'USER@EXAMPLE.COM',
        password: 'password123',
      };

      const result = AuthenticateSchema.parse(input);
      expect(result.email).toBe('user@example.com');
    });

    it('should reject invalid email format', () => {
      const invalidInput = {
        email: 'not-an-email',
        password: 'password123',
      };

      expect(() => AuthenticateSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject empty password', () => {
      const invalidInput = {
        email: 'user@example.com',
        password: '',
      };

      expect(() => AuthenticateSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should trim whitespace from email', () => {
      const input = {
        email: '  user@example.com  ',
        password: 'password123',
      };

      const result = AuthenticateSchema.parse(input);
      expect(result.email).toBe('user@example.com');
    });
  });

  describe('ChangePasswordSchema (Change Password Form)', () => {
    it('should accept valid password change', () => {
      const validInput = {
        currentPassword: 'OldPassword123',
        newPassword: 'NewPassword456',
      };

      expect(() => ChangePasswordSchema.parse(validInput)).not.toThrow();
    });

    it('should reject empty current password', () => {
      const invalidInput = {
        currentPassword: '',
        newPassword: 'NewPassword456',
      };

      expect(() => ChangePasswordSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should enforce password strength on new password', () => {
      const invalidInput = {
        currentPassword: 'OldPassword123',
        newPassword: 'weak', // Too short, no uppercase, no number
      };

      expect(() => ChangePasswordSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject new password without uppercase letter', () => {
      const invalidInput = {
        currentPassword: 'OldPassword123',
        newPassword: 'newpassword123',
      };

      expect(() => ChangePasswordSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject new password without number', () => {
      const invalidInput = {
        currentPassword: 'OldPassword123',
        newPassword: 'NewPassword',
      };

      expect(() => ChangePasswordSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should accept password at minimum length (8 chars)', () => {
      const validInput = {
        currentPassword: 'OldPassword123',
        newPassword: 'Valid123', // Exactly 8 characters
      };

      expect(() => ChangePasswordSchema.parse(validInput)).not.toThrow();
    });
  });

  describe('CreatePatientSchema (Create Patient Form)', () => {
    it('should accept valid patient data with all required fields', () => {
      const validInput = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234', // Phone is required
      };

      expect(() => CreatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should accept valid patient data with optional fields', () => {
      const validInput = {
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: '1985-05-20',
        email: 'jane.smith@example.com',
        phone: '+12025551234',
        sex: 'female',
        medicalRecordNumber: 'MRN-12345',
      };

      expect(() => CreatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should reject empty first name', () => {
      const invalidInput = {
        firstName: '',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject empty last name', () => {
      const invalidInput = {
        firstName: 'John',
        lastName: '',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject whitespace-only names', () => {
      const invalidInput = {
        firstName: '   ',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject invalid email format', () => {
      const invalidInput = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234',
        email: 'not-an-email',
      };

      expect(() => CreatePatientSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should reject phone number without + prefix (E.164 format required)', () => {
      const invalidInput = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '2025551234', // Missing + prefix
      };

      expect(() => CreatePatientSchema.parse(invalidInput)).toThrow(/E.164 format/);
    });

    it('should accept valid E.164 phone number', () => {
      const validInput = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234',
      };

      expect(() => CreatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should reject invalid date format', () => {
      const invalidInput = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '01/15/1990', // Wrong format, should be YYYY-MM-DD
      };

      expect(() => CreatePatientSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should trim whitespace from string fields', () => {
      const input = {
        firstName: '  John  ',
        lastName: '  Doe  ',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234',
        email: '  john@example.com  ',
      };

      const result = CreatePatientSchema.parse(input);
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.email).toBe('john@example.com');
    });

    it('should accept Unicode characters in names', () => {
      const validInput = {
        firstName: 'José',
        lastName: 'García',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234',
      };

      expect(() => CreatePatientSchema.parse(validInput)).not.toThrow();
    });
  });

  describe('UpdatePatientSchema (Edit Patient Form)', () => {
    it('should accept partial updates (all fields optional)', () => {
      const validInput = {
        firstName: 'Jane',
      };

      expect(() => UpdatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should accept empty object (no updates)', () => {
      const validInput = {};

      expect(() => UpdatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should accept isActive field', () => {
      const validInput = {
        isActive: false,
      };

      expect(() => UpdatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should validate phone number when provided', () => {
      const invalidInput = {
        phone: '2025551234', // Missing + prefix
      };

      expect(() => UpdatePatientSchema.parse(invalidInput)).toThrow(/E.164 format/);
    });

    it('should validate email when provided', () => {
      const invalidInput = {
        email: 'not-an-email',
      };

      expect(() => UpdatePatientSchema.parse(invalidInput)).toThrow(ZodError);
    });

    it('should accept medical history update', () => {
      const validInput = {
        medicalHistory: {
          conditions: ['Hypertension', 'Diabetes Type 2'],
          allergies: ['Penicillin'],
          medications: ['Lisinopril 10mg'],
          surgeries: ['Appendectomy 2015'],
        },
      };

      expect(() => UpdatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should accept partial medical history', () => {
      const validInput = {
        medicalHistory: {
          conditions: ['Hypertension'],
          // Other fields omitted
        },
      };

      expect(() => UpdatePatientSchema.parse(validInput)).not.toThrow();
    });
  });

  describe('Cross-Schema Consistency', () => {
    it('should use consistent email validation across all schemas', () => {
      const testEmail = 'TEST@EXAMPLE.COM';

      // All schemas should normalize to lowercase
      const authResult = AuthenticateSchema.parse({
        email: testEmail,
        password: 'password123',
      });
      expect(authResult.email).toBe('test@example.com');

      const createResult = CreatePatientSchema.parse({
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234',
        email: testEmail,
      });
      expect(createResult.email).toBe('test@example.com');
    });

    it('should use consistent password validation in auth schemas', () => {
      const weakPassword = 'weak';

      // Login doesn't validate strength (any non-empty string)
      expect(() =>
        AuthenticateSchema.parse({
          email: 'user@example.com',
          password: weakPassword,
        })
      ).not.toThrow();

      // Change password enforces strength on new password
      expect(() =>
        ChangePasswordSchema.parse({
          currentPassword: 'OldPassword123',
          newPassword: weakPassword,
        })
      ).toThrow(ZodError);
    });
  });
});
