/**
 * Standard Error Types for Domain Layer
 *
 * Provides consistent, structured errors across all domains with:
 * - Error codes for client-side handling
 * - HTTP-like status codes
 * - Operational vs programming error distinction
 * - HIPAA-safe error messages (no PHI leakage)
 */

/**
 * Base application error
 * All domain errors extend this class
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    isOperational: boolean = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintains proper stack trace in V8
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Resource not found (404)
 * Use when querying for a resource that doesn't exist or user lacks access
 */
export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const message = id
      ? `${resource} with id '${id}' not found`
      : `${resource} not found`;
    super(message, 'NOT_FOUND', 404);
  }
}

/**
 * Authentication required (401)
 * Use when user is not authenticated
 */
export class UnauthenticatedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 'UNAUTHENTICATED', 401);
  }
}

/**
 * Authorization failed (403)
 * Use when authenticated user lacks permission for the action
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = 'You do not have permission to perform this action') {
    super(message, 'UNAUTHORIZED', 403);
  }
}

/**
 * Input validation failed (400)
 * Use for invalid input data, includes field-level errors
 */
export class ValidationError extends AppError {
  public readonly fields?: Record<string, string>;

  constructor(message: string, fields?: Record<string, string>) {
    super(message, 'VALIDATION_ERROR', 400);
    this.fields = fields;
  }
}

/**
 * Business rule violation (400)
 * Use when operation violates domain business rules
 * Example: Can't delete patient with active cases
 */
export class BusinessRuleError extends AppError {
  constructor(message: string) {
    super(message, 'BUSINESS_RULE_VIOLATION', 400);
  }
}

/**
 * Multi-tenancy violation (403)
 * Use when attempting cross-organization data access (HIPAA critical)
 */
export class OrganizationMismatchError extends AppError {
  constructor(message: string = 'Access denied: resource belongs to a different organization') {
    super(message, 'ORGANIZATION_MISMATCH', 403);
  }
}

/**
 * Resource conflict (409)
 * Use when operation conflicts with current state
 * Example: Duplicate email, concurrent modification
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
  }
}

/**
 * External service failure (502)
 * Use when dependent service fails (ML service, email, etc.)
 */
export class ExternalServiceError extends AppError {
  constructor(service: string, message?: string) {
    const errorMessage = message
      ? `${service} service error: ${message}`
      : `${service} service is unavailable`;
    super(errorMessage, 'EXTERNAL_SERVICE_ERROR', 502);
  }
}

/**
 * Database operation failed (500)
 * Use for database errors that shouldn't expose internals
 */
export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed') {
    super(message, 'DATABASE_ERROR', 500);
  }
}

/**
 * Helper to check if error is operational (expected) vs programming error
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}

/**
 * Helper to safely extract error message (prevents PHI leakage)
 * Only returns safe messages for operational errors, generic message otherwise
 */
export function getSafeErrorMessage(error: Error): string {
  if (error instanceof AppError && error.isOperational) {
    return error.message;
  }

  // For non-operational errors, return generic message to avoid leaking internals
  return 'An unexpected error occurred';
}

/**
 * Helper to format error for GraphQL response
 */
export function formatGraphQLError(error: Error): {
  message: string;
  extensions: Record<string, any>;
} {
  if (error instanceof AppError) {
    const extensions: Record<string, any> = {
      code: error.code,
      statusCode: error.statusCode,
    };

    // Include field errors for validation errors
    if (error instanceof ValidationError && error.fields) {
      extensions.fields = error.fields;
    }

    return {
      message: error.message,
      extensions,
    };
  }

  // Unknown error - don't expose internals
  return {
    message: 'An unexpected error occurred',
    extensions: {
      code: 'INTERNAL_ERROR',
      statusCode: 500,
    },
  };
}
