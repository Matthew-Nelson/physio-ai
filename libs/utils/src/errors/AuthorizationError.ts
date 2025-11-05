/**
 * Authorization Error
 *
 * Thrown when a user is authenticated but lacks permission for the requested action.
 * Examples: non-admin trying to delete, accessing another organization's data.
 */
import { AppError } from './AppError.js';

export class AuthorizationError extends AppError {
  constructor(message: string = 'You do not have permission to perform this action') {
    super(
      message,
      'FORBIDDEN',
      403, // Forbidden
      true // Operational error
    );
  }

  /**
   * Create error for insufficient role
   */
  static insufficientRole(requiredRole: string): AuthorizationError {
    return new AuthorizationError(
      `This action requires ${requiredRole} role or higher`
    );
  }

  /**
   * Create error for organization access
   */
  static organizationAccess(): AuthorizationError {
    return new AuthorizationError(
      'You cannot access resources from another organization'
    );
  }
}
