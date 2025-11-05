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
import { AppError, ValidationError } from '@physio-ai/utils';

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

  // Default error format (unexpected errors)
  // These are errors we didn't anticipate - log them for monitoring
  const isDevelopment = process.env.NODE_ENV === 'development';
  const unexpectedMessage = originalError?.message || error.message;

  // Log unexpected errors for debugging and monitoring
  console.error('⚠️  Unexpected error in GraphQL resolver:', {
    message: unexpectedMessage,
    path: error.path,
    extensions: error.extensions,
  });

  // In development, show the real error to help debugging
  // In production, hide internals but log for monitoring (TODO: send to error tracking service)
  return {
    message: isDevelopment
      ? unexpectedMessage
      : 'An unexpected error occurred',
    extensions: {
      code: error.extensions?.code || 'INTERNAL_SERVER_ERROR',
      statusCode: 500,
      // In development, include additional debug info
      ...(isDevelopment && originalError && {
        originalMessage: originalError.message,
        errorType: originalError.constructor.name,
      }),
    },
    locations: error.locations,
    path: error.path,
  };
}
