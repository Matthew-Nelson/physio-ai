/**
 * Common Validators Tests
 *
 * Comprehensive test suite for common validation patterns.
 */

import { describe, it, expect } from '@jest/globals';
import {
  email,
  uuid,
  phone,
  dateString,
  nonEmptyString,
  positiveInt,
  password,
} from '../common';
import { ZodError } from 'zod';

describe('Common Validators', () => {
  describe('email', () => {
    it('should accept valid email addresses', () => {
      const validEmails = [
        'user@example.com',
        'test.user@example.co.uk',
        'admin+test@clinic.health',
        'john.doe123@physio-ai.com',
      ];

      validEmails.forEach((testEmail) => {
        expect(() => email.parse(testEmail)).not.toThrow();
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        'notanemail',
        '@example.com',
        'user@',
        'user @example.com',
        '',
      ];

      invalidEmails.forEach((testEmail) => {
        expect(() => email.parse(testEmail)).toThrow(ZodError);
      });
    });

    it('should reject emails longer than 255 characters', () => {
      const longEmail = `${'a'.repeat(250)}@test.com`;
      expect(() => email.parse(longEmail)).toThrow(ZodError);
    });
  });

  describe('uuid', () => {
    it('should accept valid UUID v4 format', () => {
      const validUUIDs = [
        '123e4567-e89b-12d3-a456-426614174000',
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        '550e8400-e29b-41d4-a716-446655440000',
      ];

      validUUIDs.forEach((testUUID) => {
        expect(() => uuid.parse(testUUID)).not.toThrow();
      });
    });

    it('should reject invalid UUID formats', () => {
      const invalidUUIDs = [
        'not-a-uuid',
        '123',
        '123e4567-e89b-12d3-a456',
        '',
        '123e4567e89b12d3a456426614174000', // Missing dashes
      ];

      invalidUUIDs.forEach((testUUID) => {
        expect(() => uuid.parse(testUUID)).toThrow(ZodError);
      });
    });
  });

  describe('phone', () => {
    it('should accept valid phone numbers with country code', () => {
      const validPhones = [
        '+1234567890',
        '+447911123456',
        '+61412345678',
        '+12025551234',
      ];

      validPhones.forEach((testPhone) => {
        expect(() => phone.parse(testPhone)).not.toThrow();
      });
    });

    it('should accept valid phone numbers without + prefix', () => {
      const validPhones = ['1234567890', '447911123456', '61412345678'];

      validPhones.forEach((testPhone) => {
        expect(() => phone.parse(testPhone)).not.toThrow();
      });
    });

    it('should accept undefined (optional field)', () => {
      expect(() => phone.parse(undefined)).not.toThrow();
    });

    it('should reject invalid phone formats', () => {
      const invalidPhones = [
        { value: '123', reason: 'Too short' },
        { value: '+0123456789', reason: 'Starts with 0' },
        { value: 'not-a-phone', reason: 'Not a number' },
        { value: '+1-202-555-1234', reason: 'Has dashes' },
        { value: '+1 202 555 1234', reason: 'Has spaces' },
      ];

      invalidPhones.forEach(({ value, reason }) => {
        expect(() => phone.parse(value)).toThrow(ZodError);
      });
    });

    it('should reject empty string', () => {
      // Empty string should fail - it's not undefined
      expect(() => phone.parse('')).toThrow();
    });
  });

  describe('dateString', () => {
    it('should accept valid ISO 8601 datetime strings', () => {
      const validDates = [
        '2025-01-05T10:30:00Z',
        '2025-01-05T10:30:00.000Z',
        '2024-12-31T23:59:59Z',
        '1990-01-01T00:00:00Z',
      ];

      validDates.forEach((testDate) => {
        expect(() => dateString.parse(testDate)).not.toThrow();
      });
    });

    it('should reject invalid date formats', () => {
      const invalidDates = [
        '2025-01-05', // Date only, no time
        '01/05/2025', // US format
        '2025-13-01T10:30:00Z', // Invalid month
        '2025-01-32T10:30:00Z', // Invalid day
        'not-a-date',
        '',
      ];

      invalidDates.forEach((testDate) => {
        expect(() => dateString.parse(testDate)).toThrow(ZodError);
      });
    });
  });

  describe('nonEmptyString', () => {
    it('should accept valid non-empty strings', () => {
      const validator = nonEmptyString('Test Field');
      expect(() => validator.parse('Valid string')).not.toThrow();
      expect(() => validator.parse('A')).not.toThrow();
    });

    it('should reject empty strings', () => {
      const validator = nonEmptyString('Test Field');
      expect(() => validator.parse('')).toThrow(ZodError);
    });

    it('should enforce max length', () => {
      const validator = nonEmptyString('Test Field', 10);
      expect(() => validator.parse('Short')).not.toThrow();
      expect(() => validator.parse('This is way too long')).toThrow(ZodError);
    });

    it('should include field name in error message', () => {
      const validator = nonEmptyString('First Name');
      expect(() => validator.parse('')).toThrow(/First Name/);
    });
  });

  describe('positiveInt', () => {
    it('should accept positive integers', () => {
      const validator = positiveInt('Age');
      expect(() => validator.parse(1)).not.toThrow();
      expect(() => validator.parse(100)).not.toThrow();
      expect(() => validator.parse(999999)).not.toThrow();
    });

    it('should reject zero', () => {
      const validator = positiveInt('Age');
      expect(() => validator.parse(0)).toThrow(ZodError);
    });

    it('should reject negative numbers', () => {
      const validator = positiveInt('Age');
      expect(() => validator.parse(-1)).toThrow(ZodError);
      expect(() => validator.parse(-100)).toThrow(ZodError);
    });

    it('should reject non-integers', () => {
      const validator = positiveInt('Age');
      expect(() => validator.parse(1.5)).toThrow(ZodError);
      expect(() => validator.parse(99.99)).toThrow(ZodError);
    });
  });

  describe('password', () => {
    it('should accept strong passwords', () => {
      const validPasswords = [
        'Password123',
        'SecureP@ss1',
        'MyP4ssw0rd!',
        'Abcdefg1',
      ];

      validPasswords.forEach((testPassword) => {
        expect(() => password.parse(testPassword)).not.toThrow();
      });
    });

    it('should reject passwords shorter than 8 characters', () => {
      const shortPasswords = ['Pass1', 'Abc123', 'Test1'];

      shortPasswords.forEach((testPassword) => {
        expect(() => password.parse(testPassword)).toThrow(ZodError);
      });
    });

    it('should reject passwords without uppercase letters', () => {
      expect(() => password.parse('password123')).toThrow(ZodError);
    });

    it('should reject passwords without lowercase letters', () => {
      expect(() => password.parse('PASSWORD123')).toThrow(ZodError);
    });

    it('should reject passwords without numbers', () => {
      expect(() => password.parse('PasswordOnly')).toThrow(ZodError);
    });

    it('should provide helpful error messages', () => {
      expect(() => password.parse('pass')).toThrow(/8 characters/);
    });
  });
});
