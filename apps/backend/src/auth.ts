import {
  HIPAAAuthService,
  MFAService,
  RBACService,
  createAuthMiddleware as createHIPAAAuthMiddleware,
  createGraphQLContext as createHIPAAGraphQLContext,
  AuthContext,
  User,
  AuthResult
} from '../../../libs/auth/src/index';
import { userRepository, sessionRepository, auditService } from './database/auth-repositories';

// Initialize the HIPAA Auth Service with our database implementations
HIPAAAuthService.initialize(userRepository, sessionRepository, auditService);

// Initialize RBAC with default roles
RBACService.initialize();

// All legacy AuthService code removed - use HIPAAAuthService directly

/**
 * Middleware to extract and verify JWT token from Authorization header
 * Uses the new HIPAA-compliant middleware
 */
export function createAuthMiddleware() {
  return createHIPAAAuthMiddleware();
}

/**
 * GraphQL context function to extract user from request
 * Uses the new HIPAA-compliant context
 */
export function createGraphQLContext({ req }: { req: any }): Promise<AuthContext> {
  return createHIPAAGraphQLContext({ req });
}

// Export the new services for direct use
export { HIPAAAuthService, MFAService, RBACService };
export type { AuthContext, User, AuthResult };
