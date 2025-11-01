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
import { createDataLoaders, DataLoaders } from './dataloaders';
// Feature gating disabled for MVP - will re-enable in Phase 2 with subscription tiers
// import { FeatureGatingService } from './services/feature-gating-service';
import { Pool } from 'pg';
import { Request } from 'express';

// Initialize the HIPAA Auth Service with our database implementations
HIPAAAuthService.initialize(userRepository, sessionRepository, auditService);

// Initialize RBAC with default roles
RBACService.initialize();

// Database pool for resolvers
const db = new Pool({ connectionString: process.env.DATABASE_URL });

// Feature gating disabled for MVP
// Will re-enable when we have:
// - Subscription tiers (Free, Pro, Enterprise)
// - Per-feature pricing
// - Role-specific feature access
// const featureGatingService = new FeatureGatingService(db);
const featureGatingService = null;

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
 *
 * IMPORTANT: Creates fresh DataLoaders for each request to prevent data leaking
 * between different users (security requirement for HIPAA compliance)
 *
 * Security Enhancement: DataLoaders now enforce organization filtering for defense-in-depth.
 * Even if a resolver bug passes cross-org IDs, DataLoaders will reject them.
 *
 * For unauthenticated requests, DataLoaders will return null for all queries (defense-in-depth).
 *
 * Note: featureGatingService is null for MVP - use role-based checks instead
 */
export async function createGraphQLContext({ req }: { req: Request }): Promise<AuthContext & { featureGatingService: any; db: Pool; loaders: DataLoaders }> {
  const baseContext = await createHIPAAGraphQLContext({ req });

  // Get organization ID for DataLoader security filtering
  // Use null for unauthenticated requests (loaders will return null for all queries)
  const organizationId = baseContext.user?.organization_id || null;

  return {
    ...baseContext,
    featureGatingService, // null for MVP
    db,
    loaders: createDataLoaders(organizationId), // Fresh loaders per request with org context
  };
}

// Export the new services for direct use
export { HIPAAAuthService, MFAService, RBACService, featureGatingService, db };
export type { AuthContext, User, AuthResult };
