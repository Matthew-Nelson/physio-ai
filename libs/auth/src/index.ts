// Export all authentication and authorization services
// Export specific types and services to avoid conflicts
export { 
  HIPAAAuthService,
  createAuthMiddleware,
  createGraphQLContext
} from './lib/auth-service.js';

export type { 
  AuthResult,
  User,
  AuthContext
} from './lib/auth-service.js';

export { 
  MFAService
} from './lib/mfa-service.js';

export type { 
  MFASecret
} from './lib/mfa-service.js';

export { 
  RBACService
} from './lib/rbac-service.js';

export type { 
  Role,
  Permission,
  UserRole,
  AccessCondition,
  UserRoleAssignment
} from './lib/rbac-service.js';
