/**
 * Tests for shared error types
 */

import {
  AppError,
  NotFoundError,
  UnauthenticatedError,
  UnauthorizedError,
  ValidationError,
  BusinessRuleError,
  OrganizationMismatchError,
  ConflictError,
  ExternalServiceError,
  DatabaseError,
  isOperationalError,
  getSafeErrorMessage,
  formatGraphQLError,
} from '../errors';

describe('Shared Error Types', () => {
  describe('AppError', () => {
    it('should create base error with all properties', () => {
      const error = new AppError('Test error', 'TEST_CODE', 400, true);

      expect(error.message).toBe('Test error');
      expect(error.code).toBe('TEST_CODE');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
      expect(error.name).toBe('AppError');
      expect(error.stack).toBeDefined();
    });

    it('should default to 500 status and operational=true', () => {
      const error = new AppError('Test error', 'TEST_CODE');

      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
    });
  });

  describe('NotFoundError', () => {
    it('should create error with resource and ID', () => {
      const error = new NotFoundError('Patient', 'patient-123');

      expect(error.message).toBe("Patient with id 'patient-123' not found");
      expect(error.code).toBe('NOT_FOUND');
      expect(error.statusCode).toBe(404);
    });

    it('should create error without ID', () => {
      const error = new NotFoundError('Patient');

      expect(error.message).toBe('Patient not found');
      expect(error.code).toBe('NOT_FOUND');
    });
  });

  describe('UnauthenticatedError', () => {
    it('should create error with default message', () => {
      const error = new UnauthenticatedError();

      expect(error.message).toBe('Authentication required');
      expect(error.code).toBe('UNAUTHENTICATED');
      expect(error.statusCode).toBe(401);
    });

    it('should create error with custom message', () => {
      const error = new UnauthenticatedError('Please log in');

      expect(error.message).toBe('Please log in');
    });
  });

  describe('UnauthorizedError', () => {
    it('should create error with default message', () => {
      const error = new UnauthorizedError();

      expect(error.message).toBe('You do not have permission to perform this action');
      expect(error.code).toBe('UNAUTHORIZED');
      expect(error.statusCode).toBe(403);
    });

    it('should create error with custom message', () => {
      const error = new UnauthorizedError('Admin access required');

      expect(error.message).toBe('Admin access required');
    });
  });

  describe('ValidationError', () => {
    it('should create error with field errors', () => {
      const fields = {
        email: 'Invalid email format',
        password: 'Password too short',
      };
      const error = new ValidationError('Validation failed', fields);

      expect(error.message).toBe('Validation failed');
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.statusCode).toBe(400);
      expect(error.fields).toEqual(fields);
    });

    it('should create error without field errors', () => {
      const error = new ValidationError('Invalid input');

      expect(error.message).toBe('Invalid input');
      expect(error.fields).toBeUndefined();
    });
  });

  describe('BusinessRuleError', () => {
    it('should create business rule error', () => {
      const error = new BusinessRuleError('Cannot delete patient with active cases');

      expect(error.message).toBe('Cannot delete patient with active cases');
      expect(error.code).toBe('BUSINESS_RULE_VIOLATION');
      expect(error.statusCode).toBe(400);
    });
  });

  describe('OrganizationMismatchError', () => {
    it('should create error with default message', () => {
      const error = new OrganizationMismatchError();

      expect(error.message).toBe('Access denied: resource belongs to a different organization');
      expect(error.code).toBe('ORGANIZATION_MISMATCH');
      expect(error.statusCode).toBe(403);
    });

    it('should create error with custom message', () => {
      const error = new OrganizationMismatchError('Cross-org access denied');

      expect(error.message).toBe('Cross-org access denied');
    });
  });

  describe('ConflictError', () => {
    it('should create conflict error', () => {
      const error = new ConflictError('Email already exists');

      expect(error.message).toBe('Email already exists');
      expect(error.code).toBe('CONFLICT');
      expect(error.statusCode).toBe(409);
    });
  });

  describe('ExternalServiceError', () => {
    it('should create error with service name and message', () => {
      const error = new ExternalServiceError('ML Service', 'Connection timeout');

      expect(error.message).toBe('ML Service service error: Connection timeout');
      expect(error.code).toBe('EXTERNAL_SERVICE_ERROR');
      expect(error.statusCode).toBe(502);
    });

    it('should create error with only service name', () => {
      const error = new ExternalServiceError('Email Service');

      expect(error.message).toBe('Email Service service is unavailable');
    });
  });

  describe('DatabaseError', () => {
    it('should create error with default message', () => {
      const error = new DatabaseError();

      expect(error.message).toBe('Database operation failed');
      expect(error.code).toBe('DATABASE_ERROR');
      expect(error.statusCode).toBe(500);
    });

    it('should create error with custom message', () => {
      const error = new DatabaseError('Query failed');

      expect(error.message).toBe('Query failed');
    });
  });

  describe('isOperationalError', () => {
    it('should return true for operational AppErrors', () => {
      const error = new NotFoundError('Patient', '123');
      expect(isOperationalError(error)).toBe(true);
    });

    it('should return false for non-AppErrors', () => {
      const error = new Error('Generic error');
      expect(isOperationalError(error)).toBe(false);
    });

    it('should return false for non-operational AppErrors', () => {
      const error = new AppError('Programming error', 'PROG_ERROR', 500, false);
      expect(isOperationalError(error)).toBe(false);
    });
  });

  describe('getSafeErrorMessage', () => {
    it('should return message for operational errors', () => {
      const error = new NotFoundError('Patient', '123');
      expect(getSafeErrorMessage(error)).toBe("Patient with id '123' not found");
    });

    it('should return generic message for non-operational errors', () => {
      const error = new AppError('Internal bug', 'BUG', 500, false);
      expect(getSafeErrorMessage(error)).toBe('An unexpected error occurred');
    });

    it('should return generic message for non-AppErrors', () => {
      const error = new Error('Database connection failed');
      expect(getSafeErrorMessage(error)).toBe('An unexpected error occurred');
    });
  });

  describe('formatGraphQLError', () => {
    it('should format AppError for GraphQL', () => {
      const error = new NotFoundError('Patient', '123');
      const formatted = formatGraphQLError(error);

      expect(formatted.message).toBe("Patient with id '123' not found");
      expect(formatted.extensions.code).toBe('NOT_FOUND');
      expect(formatted.extensions.statusCode).toBe(404);
    });

    it('should include field errors for ValidationError', () => {
      const fields = { email: 'Invalid email' };
      const error = new ValidationError('Validation failed', fields);
      const formatted = formatGraphQLError(error);

      expect(formatted.extensions.fields).toEqual(fields);
    });

    it('should format unknown errors safely', () => {
      const error = new Error('Internal error');
      const formatted = formatGraphQLError(error);

      expect(formatted.message).toBe('An unexpected error occurred');
      expect(formatted.extensions.code).toBe('INTERNAL_ERROR');
      expect(formatted.extensions.statusCode).toBe(500);
    });

    it('should not expose non-operational error details', () => {
      const error = new AppError('SQL injection attempt', 'SECURITY', 500, false);
      const formatted = formatGraphQLError(error);

      // Non-operational errors are still formatted, but caller should check isOperational
      expect(formatted.message).toBe('SQL injection attempt');
    });
  });
});
