/**
 * Patient Schema Tests
 *
 * Comprehensive test suite for patient validation schemas.
 */

import { describe, it, expect } from '@jest/globals';
import {
  CreatePatientSchema,
  UpdatePatientSchema,
} from '../patient.schema';
import { ZodError } from 'zod';

describe('Patient Schemas', () => {
  describe('CreatePatientSchema', () => {
    it('should accept valid patient data with all required fields', () => {
      const validInput = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234', // Phone is required
      };

      expect(() => CreatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should accept valid patient data with all fields', () => {
      const validInput = {
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: '1985-05-20',
        sex: 'female',  // lowercase to match SexEnum
        email: 'jane.smith@example.com',
        phone: '+12025551234',
        medicalRecordNumber: 'MRN-12345',
        assignedClinicianId: '123e4567-e89b-12d3-a456-426614174000',
        medicalHistory: { conditions: ['None'], allergies: [] },
      };

      expect(() => CreatePatientSchema.parse(validInput)).not.toThrow();
    });

    it('should reject missing firstName', () => {
      const input = {
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject empty firstName', () => {
      const input = {
        firstName: '',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject missing lastName', () => {
      const input = {
        firstName: 'John',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject empty lastName', () => {
      const input = {
        firstName: 'John',
        lastName: '',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject missing dateOfBirth', () => {
      const input = {
        firstName: 'John',
        lastName: 'Doe',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject invalid dateOfBirth format', () => {
      const invalidDates = [
        { firstName: 'John', lastName: 'Doe', dateOfBirth: '1990-01-15T00:00:00Z' }, // Has time (should be date-only)
        { firstName: 'John', lastName: 'Doe', dateOfBirth: '01/15/1990' }, // US format
        { firstName: 'John', lastName: 'Doe', dateOfBirth: 'invalid-date' },
      ];

      invalidDates.forEach((input) => {
        expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
      });
    });

    it('should reject invalid email format', () => {
      const input = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        email: 'not-an-email',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject invalid phone format', () => {
      const input = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '123', // Too short
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject invalid UUID for assignedClinicianId', () => {
      const input = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        assignedClinicianId: 'not-a-uuid',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject firstName longer than 100 characters', () => {
      const input = {
        firstName: 'a'.repeat(101),
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject lastName longer than 100 characters', () => {
      const input = {
        firstName: 'John',
        lastName: 'a'.repeat(101),
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should reject medicalRecordNumber longer than 100 characters', () => {
      const input = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        phone: '+12025551234',
        medicalRecordNumber: 'a'.repeat(101),
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });

    it('should accept medicalHistory as JSON object', () => {
      const validInputs = [
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-15',
          phone: '+12025551234',
          medicalHistory: { conditions: ['Diabetes'], medications: ['Metformin'] },
        },
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-15',
          phone: '+12025551234',
          medicalHistory: {},
        },
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-15',
          phone: '+12025551234',
          medicalHistory: { nested: { data: { here: true } } },
        },
      ];

      validInputs.forEach((input) => {
        expect(() => CreatePatientSchema.parse(input)).not.toThrow();
      });
    });

    it('should reject missing phone', () => {
      const input = {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
      };

      expect(() => CreatePatientSchema.parse(input)).toThrow(ZodError);
    });
  });

  describe('UpdatePatientSchema', () => {
    it('should accept empty update (all fields optional)', () => {
      const input = {};
      expect(() => UpdatePatientSchema.parse(input)).not.toThrow();
    });

    it('should accept partial update with single field', () => {
      const validInputs = [
        { firstName: 'Jane' },
        { lastName: 'Smith' },
        { email: 'newemail@example.com' },
        { phone: '+19995551234' },
        { sex: 'female' },
      ];

      validInputs.forEach((input) => {
        expect(() => UpdatePatientSchema.parse(input)).not.toThrow();
      });
    });

    it('should accept partial update with multiple fields', () => {
      const input = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
      };

      expect(() => UpdatePatientSchema.parse(input)).not.toThrow();
    });

    it('should validate fields when provided', () => {
      const invalidInputs = [
        { email: 'not-an-email' },
        { phone: '123' }, // Too short and missing + prefix
        { dateOfBirth: '1990-01-15T00:00:00Z' }, // Has time component (should be date-only)
        { assignedClinicianId: 'not-a-uuid' },
        { firstName: '' },
        { lastName: 'a'.repeat(101) },
      ];

      invalidInputs.forEach((input) => {
        expect(() => UpdatePatientSchema.parse(input)).toThrow(ZodError);
      });
    });

    it('should accept interpreterNeeded boolean', () => {
      expect(() => UpdatePatientSchema.parse({ interpreterNeeded: true })).not.toThrow();
      expect(() => UpdatePatientSchema.parse({ interpreterNeeded: false })).not.toThrow();
    });

    it('should reject non-boolean interpreterNeeded', () => {
      const invalidInputs = [
        { interpreterNeeded: 'true' },
        { interpreterNeeded: 1 },
        { interpreterNeeded: null },
      ];

      invalidInputs.forEach((input) => {
        expect(() => UpdatePatientSchema.parse(input)).toThrow(ZodError);
      });
    });

    it('should accept all fields from CreatePatientSchema', () => {
      const input = {
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: '1985-05-20',
        sex: 'female',  // lowercase to match SexEnum
        email: 'jane.smith@example.com',
        phone: '+12025551234',
        medicalRecordNumber: 'MRN-12345',
        assignedClinicianId: '123e4567-e89b-12d3-a456-426614174000',
        medicalHistory: { conditions: ['None'] },
        interpreterNeeded: true,
      };

      expect(() => UpdatePatientSchema.parse(input)).not.toThrow();
    });
  });
});
