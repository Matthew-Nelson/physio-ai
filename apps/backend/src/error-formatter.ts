/**
 * GraphQL Error Formatter
 *
 * Formats GraphQL errors to provide consistent, helpful error responses.
 * Handles Zod validation errors with field-specific messages.
 *
 * ## Error Response Format
 *
 * All errors follow this structure:
 * ```json
 * {
 *   "message": "Error summary",
 *   "extensions": {
 *     "code": "ERROR_CODE",
 *     "fieldErrors": { ... }  // Only for validation errors
 *   },
 *   "locations": [...],
 *   "path": [...]
 * }
 * ```
 *
 * ## Error Codes
 *
 * - **VALIDATION_ERROR**: Zod validation failed (includes `fieldErrors` object)
 * - **UNAUTHENTICATED**: User must be logged in
 * - **FORBIDDEN**: User lacks permission
 * - **NOT_FOUND**: Resource doesn't exist
 * - **INTERNAL_SERVER_ERROR**: Unexpected server error
 *
 * ## Validation Error Format
 *
 * Validation errors include field-specific messages:
 * ```json
 * {
 *   "message": "Validation failed",
 *   "extensions": {
 *     "code": "VALIDATION_ERROR",
 *     "fieldErrors": {
 *       "email": ["Invalid email format"],
 *       "password": ["Password must be at least 8 characters"]
 *     }
 *   }
 * }
 * ```
 */

import { GraphQLError, GraphQLFormattedError } from 'graphql';
import { ZodError } from 'zod';
import {
  AppError,
  ValidationError,
  NotFoundError,
  AuthenticationError,
  AuthorizationError,
} from '@physio-ai/utils';

/**
 * Format GraphQL errors for client responses
 *
 * Compatible with Apollo Server v5 formatError signature
 * @param formattedError - Pre-formatted error from GraphQL
 * @param error - Original GraphQL error (unknown type in Apollo v5)
 * @returns Formatted error object with code and optional field errors
 */
export function formatError(
  formattedError: GraphQLFormattedError,
  error: unknown
): GraphQLFormattedError {
  // Extract the original error if it's a GraphQLError
  if (!(error instanceof GraphQLError)) {
    return formattedError;
  }

  const originalError = error.originalError;

  // Handle custom AppError classes
  if (originalError instanceof AppError) {
    const extensions: Record<string, unknown> = {
      code: originalError.code,
      statusCode: originalError.statusCode,
    };

    // Add field errors for ValidationError
    if (originalError instanceof ValidationError && originalError.fieldErrors) {
      extensions.fieldErrors = originalError.fieldErrors;
    }

    // Add additional data if present
    if (originalError.data) {
      extensions.data = originalError.data;
    }

    return {
      message: originalError.message,
      extensions,
      locations: error.locations,
      path: error.path,
    };
  }

  // Handle Zod validation errors (convert to ValidationError format)
  if (originalError instanceof ZodError) {
    const fieldErrors = originalError.flatten().fieldErrors;

    return {
      message: 'Validation failed',
      extensions: {
        code: 'VALIDATION_ERROR',
        statusCode: 400,
        fieldErrors,
      },
      locations: error.locations,
      path: error.path,
    };
  }

  // Fallback: String-based error detection (for legacy errors)
  if (error.message.includes('Authentication required') || error.message.includes('Unauthorized')) {
    return {
      message: error.message,
      extensions: {
        code: 'UNAUTHENTICATED',
        statusCode: 401,
      },
      locations: error.locations,
      path: error.path,
    };
  }

  if (error.message.includes('permission') || error.message.includes('Forbidden')) {
    return {
      message: error.message,
      extensions: {
        code: 'FORBIDDEN',
        statusCode: 403,
      },
      locations: error.locations,
      path: error.path,
    };
  }

  if (error.message.includes('not found') || error.message.includes('does not exist')) {
    return {
      message: error.message,
      extensions: {
        code: 'NOT_FOUND',
        statusCode: 404,
      },
      locations: error.locations,
      path: error.path,
    };
  }

  // Default error format (unexpected errors)
  // Note: In production, log these to error tracking service
  return {
    message: 'An unexpected error occurred',
    extensions: {
      code: error.extensions?.code || 'INTERNAL_SERVER_ERROR',
      statusCode: 500,
    },
    locations: error.locations,
    path: error.path,
  };
}
