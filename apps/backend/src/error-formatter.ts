/**
 * GraphQL Error Formatter
 *
 * Formats GraphQL errors to provide consistent, helpful error responses.
 * Handles Zod validation errors with field-specific messages.
 */

import { GraphQLError, GraphQLFormattedError } from 'graphql';
import { ZodError } from 'zod';

/**
 * Format GraphQL errors for client responses
 *
 * @param error - GraphQL error to format
 * @returns Formatted error object
 */
export function formatError(error: GraphQLError): GraphQLFormattedError {
  const originalError = error.originalError;

  // Format Zod validation errors
  if (originalError instanceof ZodError) {
    const fieldErrors = originalError.flatten().fieldErrors;

    return {
      message: 'Validation failed',
      extensions: {
        code: 'VALIDATION_ERROR',
        fieldErrors,
      },
      locations: error.locations,
      path: error.path,
    };
  }

  // Authentication errors
  if (error.message.includes('Authentication required') || error.message.includes('Unauthorized')) {
    return {
      message: error.message,
      extensions: {
        code: 'UNAUTHENTICATED',
      },
      locations: error.locations,
      path: error.path,
    };
  }

  // Authorization errors (permission denied)
  if (error.message.includes('permission') || error.message.includes('Forbidden')) {
    return {
      message: error.message,
      extensions: {
        code: 'FORBIDDEN',
      },
      locations: error.locations,
      path: error.path,
    };
  }

  // Not found errors
  if (error.message.includes('not found') || error.message.includes('does not exist')) {
    return {
      message: error.message,
      extensions: {
        code: 'NOT_FOUND',
      },
      locations: error.locations,
      path: error.path,
    };
  }

  // Default error format
  return {
    message: error.message,
    extensions: {
      code: error.extensions?.code || 'INTERNAL_SERVER_ERROR',
    },
    locations: error.locations,
    path: error.path,
  };
}
