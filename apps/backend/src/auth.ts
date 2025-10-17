import {
  HIPAAAuthService,
  MFAService,
  RBACService,
  createAuthMiddleware as createHIPAAAuthMiddleware,
  createGraphQLContext as createHIPAAGraphQLContext,
  AuthContext,
  User,
  AuthResult
} from '@physio-ai/auth';
import { userRepository, sessionRepository, auditService } from './database/auth-repositories';
import { FeatureGatingService } from './services/feature-gating-service';
import { Pool } from 'pg';
import { Request } from 'express';

// Initialize the HIPAA Auth Service with our database implementations
HIPAAAuthService.initialize(userRepository, sessionRepository, auditService);

// Initialize RBAC with default roles
RBACService.initialize();

// Initialize feature gating service
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const featureGatingService = new FeatureGatingService(db);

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
 * Uses the new HIPAA-compliant context and adds feature gating service
 */
export async function createGraphQLContext({ req }: { req: Request }): Promise<AuthContext & { featureGatingService: FeatureGatingService; db: Pool }> {
  const baseContext = await createHIPAAGraphQLContext({ req });
  return {
    ...baseContext,
    featureGatingService,
    db
  };
}

// Export the new services for direct use
export { HIPAAAuthService, MFAService, RBACService, featureGatingService };
export type { AuthContext, User, AuthResult };
