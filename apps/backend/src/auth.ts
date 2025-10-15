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

// Initialize the HIPAA Auth Service with our database implementations
HIPAAAuthService.initialize(userRepository, sessionRepository, auditService);

// Initialize RBAC with default roles
RBACService.initialize();

/**
 * Legacy AuthService wrapper for backward compatibility
 * This maintains the existing API while using the new HIPAA-compliant service
 */
export class AuthService {
  /**
   * Authenticate user with email and password
   * @deprecated Use HIPAAAuthService.authenticate() instead
   */
  static async authenticate(email: string, password: string): Promise<User | null> {
    const result = await HIPAAAuthService.authenticate(email, password);
    return result ? result.user : null;
  }

  /**
   * Generate JWT token for authenticated user
   * @deprecated Use HIPAAAuthService.authenticate() which returns tokens
   */
  static generateToken(user: User): string {
    // This is now handled internally by HIPAAAuthService
    throw new Error('Use HIPAAAuthService.authenticate() instead of generateToken()');
  }

  /**
   * Verify JWT token and return user info
   * @deprecated Use HIPAAAuthService.verifyToken() instead
   */
  static verifyToken(token: string): User | null {
    return HIPAAAuthService.verifyToken(token);
  }

  /**
   * Register new user
   * @deprecated Use HIPAAAuthService.register() instead
   */
  static async register(
    email: string,
    password: string,
    name: string,
    role: 'THERAPIST' | 'PATIENT'
  ): Promise<User | null> {
    // Map legacy roles to new roles
    const newRole = role === 'THERAPIST' ? 'CLINICIAN' : 'PATIENT';

    const result = await HIPAAAuthService.register(email, password, name, newRole);
    return result.user;
  }

  /**
   * Get user by ID
   */
  static async getUserById(id: string): Promise<User | null> {
    const dbUser = await userRepository.findById(id);
    if (!dbUser) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      organizationId: dbUser.organization_id,
      mfaEnabled: dbUser.mfa_enabled,
      lastLogin: dbUser.last_login,
      createdAt: dbUser.created_at.toISOString(),
      updatedAt: dbUser.updated_at?.toISOString()
    };
  }

  /**
   * Get user by email
   */
  static async getUserByEmail(email: string): Promise<User | null> {
    const dbUser = await userRepository.findByEmail(email);
    if (!dbUser) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      organizationId: dbUser.organization_id,
      mfaEnabled: dbUser.mfa_enabled,
      lastLogin: dbUser.last_login,
      createdAt: dbUser.created_at.toISOString(),
      updatedAt: dbUser.updated_at?.toISOString()
    };
  }

  /**
   * Update user
   */
  static async updateUser(id: string, updates: Partial<Pick<User, 'name' | 'email'>>): Promise<User | null> {
    const dbUser = await userRepository.update(id, updates);
    if (!dbUser) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      organizationId: dbUser.organization_id,
      mfaEnabled: dbUser.mfa_enabled,
      lastLogin: dbUser.last_login,
      createdAt: dbUser.created_at.toISOString(),
      updatedAt: dbUser.updated_at?.toISOString()
    };
  }
}

/**
 * Enhanced authentication methods using the new HIPAA service
 */
export class EnhancedAuthService {
  /**
   * Authenticate with MFA support
   */
  static async authenticateWithMFA(
    email: string,
    password: string,
    totpCode: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuthResult | null> {
    return await HIPAAAuthService.authenticateWithMFA(email, password, totpCode, ipAddress, userAgent);
  }

  /**
   * Refresh access token
   */
  static async refreshToken(
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuthResult | null> {
    return await HIPAAAuthService.refreshToken(refreshToken, ipAddress, userAgent);
  }

  /**
   * Logout user
   */
  static async logout(token: string, ipAddress?: string, userAgent?: string): Promise<void> {
    return await HIPAAAuthService.logout(token, ipAddress, userAgent);
  }

  /**
   * Change user password
   */
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    return await HIPAAAuthService.changePassword(userId, currentPassword, newPassword, ipAddress, userAgent);
  }

  /**
   * Generate MFA secret for user
   */
  static async generateMFASecret(userEmail: string): Promise<any> {
    return await MFAService.generateSecret(userEmail);
  }

  /**
   * Check user permission
   */
  static async checkPermission(
    userId: string,
    resource: string,
    action: string,
    context?: any
  ): Promise<boolean> {
    const result = await RBACService.checkPermission(userId, resource, action, context);
    return result.allowed;
  }
}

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
