/**
 * Authentication Error
 *
 * Thrown when authentication fails or is required but not provided.
 * Examples: invalid credentials, expired token, missing token.
 */
import { AppError } from './AppError.js';

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(
      message,
      'UNAUTHENTICATED',
      401, // Unauthorized
      true // Operational error
    );
  }

  /**
   * Create error for invalid credentials
   */
  static invalidCredentials(): AuthenticationError {
    return new AuthenticationError('Invalid email or password');
  }

  /**
   * Create error for expired token
   */
  static expiredToken(): AuthenticationError {
    return new AuthenticationError('Your session has expired. Please log in again.');
  }

  /**
   * Create error for missing token
   */
  static missingToken(): AuthenticationError {
    return new AuthenticationError('Authentication required');
  }
}
