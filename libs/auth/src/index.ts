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
  AuthContext,
  DbUser,
  Session,
  CreateUserData,
  CreateSessionData,
  SecurityEvent,
  UserRepository,
  SessionRepository,
  AuditService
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
  UserRole
} from './lib/rbac-service.js';

// Export comprehensive RBAC system
export {
  RoleType,
  Permission,
  ResourceType,
  Action,
  ROLE_DEFINITIONS,
  ComprehensiveRBACServiceImpl
} from './lib/comprehensive-rbac.js';

export type {
  RoleDefinition,
  ScopeDefinition,
  RoleRestriction,
  UserRoleAssignment,
  ComprehensiveRBACService,
  AccessCondition
} from './lib/comprehensive-rbac.js';

// Export comprehensive audit system
export {
  AuditAction,
  RiskLevel,
  ComplianceFlag,
  RiskAssessmentEngine,
  ComprehensiveAuditServiceImpl
} from './lib/comprehensive-audit.js';

export type {
  AuditLogEntry,
  AuditQuery,
  AuditReport,
  AuditFinding,
  ComprehensiveAuditService
} from './lib/comprehensive-audit.js';
