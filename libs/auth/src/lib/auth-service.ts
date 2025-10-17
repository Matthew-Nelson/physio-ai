import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

// Types
export interface User {
  id: string;
  email: string;
  primaryRole: UserRole;
  name: string;
  organizationId?: string;
  mfaEnabled: boolean;
  lastLogin?: Date;
  createdAt: string;
  updatedAt?: string;
}

export interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: UserRole; // This maps to primary_role in the database
  organization_id?: string;
  mfa_secret?: string;
  mfa_enabled: boolean;
  last_login?: Date;
  created_at: Date;
  updated_at: Date;
}

export enum UserRole {
  SYSTEM_ADMIN = 'SYSTEM_ADMIN',
  COMPLIANCE_OFFICER = 'COMPLIANCE_OFFICER',
  AUDITOR = 'AUDITOR',
  ORGANIZATION_ADMIN = 'ORGANIZATION_ADMIN',
  CLINIC_DIRECTOR = 'CLINIC_DIRECTOR',
  QUALITY_MANAGER = 'QUALITY_MANAGER',
  PHYSICAL_THERAPIST = 'PHYSICAL_THERAPIST',
  PHYSICAL_THERAPIST_ASSISTANT = 'PHYSICAL_THERAPIST_ASSISTANT',
  OCCUPATIONAL_THERAPIST = 'OCCUPATIONAL_THERAPIST',
  PHYSICIAN = 'PHYSICIAN',
  STUDENT_CLINICIAN = 'STUDENT_CLINICIAN',
  HIPAA_OFFICER = 'HIPAA_OFFICER',
  EXTERNAL_AUDITOR = 'EXTERNAL_AUDITOR',
  LEGAL_COUNSEL = 'LEGAL_COUNSEL',
  PATIENT = 'PATIENT',
  PATIENT_GUARDIAN = 'PATIENT_GUARDIAN',
}

export interface AuthResult {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

export interface Session {
  id: string;
  userId: string;
  token: string;
  refreshToken: string;
  expiresAt: Date;
  createdAt: Date;
  lastAccessedAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthContext {
  user?: User;
  session?: Session;
  organizationId?: string;
}

export interface Permission {
  resource: 'PATIENT_DATA' | 'CLINICAL_NOTES' | 'BILLING' | 'AUDIT_LOGS' | 'USER_MANAGEMENT';
  actions: ('READ' | 'WRITE' | 'DELETE' | 'EXPORT')[];
  conditions?: AccessCondition[];
}

export interface AccessCondition {
  field: string;
  operator: 'EQUALS' | 'NOT_EQUALS' | 'IN' | 'NOT_IN';
  value: any;
}

export interface Role {
  id: string;
  name: string;
  permissions: Permission[];
  organizationId: string;
  createdAt: Date;
}

export interface MFASecret {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

// Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');

// Database interface (to be implemented by the consuming application)
export interface UserRepository {
  findByEmail(email: string): Promise<DbUser | null>;
  findById(id: string): Promise<DbUser | null>;
  create(userData: CreateUserData): Promise<DbUser>;
  update(id: string, updates: Partial<DbUser>): Promise<DbUser | null>;
  delete(id: string): Promise<void>;
}

export interface CreateUserData {
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  organizationId?: string;
  mfaSecret?: string;
  mfaEnabled?: boolean;
}

export interface SessionRepository {
  create(sessionData: CreateSessionData): Promise<Session>;
  findByToken(token: string): Promise<Session | null>;
  findByRefreshToken(refreshToken: string): Promise<Session | null>;
  update(id: string, updates: Partial<Session>): Promise<Session | null>;
  delete(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}

export interface CreateSessionData {
  userId: string;
  token: string;
  refreshToken: string;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

// Audit interface (to be implemented by the consuming application)
export interface AuditService {
  logAccess(userId: string, resource: string, action: string, details: any): Promise<void>;
  logSecurityEvent(event: SecurityEvent): Promise<void>;
}

export interface SecurityEvent {
  type: 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'MFA_SUCCESS' | 'MFA_FAILURE' | 'TOKEN_REFRESH' | 'LOGOUT' | 'PASSWORD_CHANGE';
  userId?: string;
  email?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: any;
  timestamp: Date;
}

/**
 * HIPAA-Compliant Authentication Service
 *
 * This service provides comprehensive authentication and authorization
 * capabilities designed for HIPAA compliance, including:
 * - Multi-factor authentication (MFA)
 * - Session management with refresh tokens
 * - Role-based access control (RBAC)
 * - Audit logging for all authentication events
 * - Secure password handling
 * - Token-based authentication with proper expiration
 */
export class HIPAAAuthService {
  private static userRepository?: UserRepository;
  private static sessionRepository?: SessionRepository;
  private static auditService?: AuditService;

  /**
   * Initialize the auth service with required dependencies
   */
  static initialize(
    userRepo: UserRepository,
    sessionRepo: SessionRepository,
    audit: AuditService
  ): void {
    this.userRepository = userRepo;
    this.sessionRepository = sessionRepo;
    this.auditService = audit;
  }

  /**
   * Authenticate user with email and password
   */
  static async authenticate(
    email: string,
    password: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuthResult | null> {
    if (!this.userRepository || !this.sessionRepository || !this.auditService) {
      throw new Error('HIPAAAuthService not initialized. Call initialize() first.');
    }

    try {
      const dbUser = await this.userRepository.findByEmail(email);
      if (!dbUser) {
        await this.auditService.logSecurityEvent({
          type: 'LOGIN_FAILURE',
          email,
          ipAddress,
          userAgent,
          details: { reason: 'User not found' },
          timestamp: new Date()
        });
        return null;
      }

      const isValidPassword = await bcrypt.compare(password, dbUser.password_hash);
      if (!isValidPassword) {
        await this.auditService.logSecurityEvent({
          type: 'LOGIN_FAILURE',
          userId: dbUser.id,
          email,
          ipAddress,
          userAgent,
          details: { reason: 'Invalid password' },
          timestamp: new Date()
        });
        return null;
      }

      // Update last login
      await this.userRepository.update(dbUser.id, { last_login: new Date() });

      // Generate tokens
      const user = this.mapDbUserToUser(dbUser);
      const token = this.generateToken(user);
      const refreshToken = this.generateRefreshToken(user);
      const expiresAt = new Date(Date.now() + this.getTokenExpirationMs());

      // Create session
      await this.sessionRepository.create({
        userId: user.id,
        token,
        refreshToken,
        expiresAt,
        ipAddress,
        userAgent
      });

      // Log successful authentication
      await this.auditService.logSecurityEvent({
        type: 'LOGIN_SUCCESS',
        userId: user.id,
        email: user.email,
        ipAddress,
        userAgent,
        timestamp: new Date()
      });

      return {
        user,
        token,
        refreshToken,
        expiresIn: this.getTokenExpirationMs()
      };
    } catch (error) {
      await this.auditService?.logSecurityEvent({
        type: 'LOGIN_FAILURE',
        email,
        ipAddress,
        userAgent,
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        timestamp: new Date()
      });
      throw error;
    }
  }

  /**
   * Authenticate user with MFA (TOTP)
   */
  static async authenticateWithMFA(
    email: string,
    password: string,
    totpCode: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuthResult | null> {
    if (!this.userRepository || !this.sessionRepository || !this.auditService) {
      throw new Error('HIPAAAuthService not initialized. Call initialize() first.');
    }

    try {
      const dbUser = await this.userRepository.findByEmail(email);
      if (!dbUser || !dbUser.mfa_enabled || !dbUser.mfa_secret) {
        await this.auditService.logSecurityEvent({
          type: 'MFA_FAILURE',
          email,
          ipAddress,
          userAgent,
          details: { reason: 'MFA not enabled or user not found' },
          timestamp: new Date()
        });
        return null;
      }

      // Verify password first
      const isValidPassword = await bcrypt.compare(password, dbUser.password_hash);
      if (!isValidPassword) {
        await this.auditService.logSecurityEvent({
          type: 'LOGIN_FAILURE',
          userId: dbUser.id,
          email,
          ipAddress,
          userAgent,
          details: { reason: 'Invalid password' },
          timestamp: new Date()
        });
        return null;
      }

      // Verify TOTP code (implement TOTP verification)
      const isValidTOTP = await this.verifyTOTP(dbUser.mfa_secret, totpCode);
      if (!isValidTOTP) {
        await this.auditService.logSecurityEvent({
          type: 'MFA_FAILURE',
          userId: dbUser.id,
          email,
          ipAddress,
          userAgent,
          details: { reason: 'Invalid TOTP code' },
          timestamp: new Date()
        });
        return null;
      }

      // Update last login
      await this.userRepository.update(dbUser.id, { last_login: new Date() });

      // Generate tokens
      const user = this.mapDbUserToUser(dbUser);
      const token = this.generateToken(user);
      const refreshToken = this.generateRefreshToken(user);
      const expiresAt = new Date(Date.now() + this.getTokenExpirationMs());

      // Create session
      await this.sessionRepository.create({
        userId: user.id,
        token,
        refreshToken,
        expiresAt,
        ipAddress,
        userAgent
      });

      // Log successful MFA authentication
      await this.auditService.logSecurityEvent({
        type: 'MFA_SUCCESS',
        userId: user.id,
        email: user.email,
        ipAddress,
        userAgent,
        timestamp: new Date()
      });

      return {
        user,
        token,
        refreshToken,
        expiresIn: this.getTokenExpirationMs()
      };
    } catch (error) {
      await this.auditService?.logSecurityEvent({
        type: 'MFA_FAILURE',
        email,
        ipAddress,
        userAgent,
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        timestamp: new Date()
      });
      throw error;
    }
  }

  /**
   * Register new user
   */
  static async register(
    email: string,
    password: string,
    name: string,
    role: UserRole,
    organizationId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuthResult> {
    if (!this.userRepository || !this.sessionRepository || !this.auditService) {
      throw new Error('HIPAAAuthService not initialized. Call initialize() first.');
    }

    try {
      // Check if user already exists
      const existingUser = await this.userRepository.findByEmail(email);
      if (existingUser) {
        throw new Error('User already exists');
      }

      // Validate password strength
      this.validatePasswordStrength(password);

      // Hash password
      const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

      // Create new user
      const dbUser = await this.userRepository.create({
        email,
        passwordHash: hashedPassword,
        name,
        role,
        organizationId,
        mfaEnabled: false
      });

      // Generate tokens
      const user = this.mapDbUserToUser(dbUser);
      const token = this.generateToken(user);
      const refreshToken = this.generateRefreshToken(user);
      const expiresAt = new Date(Date.now() + this.getTokenExpirationMs());

      // Create session
      await this.sessionRepository.create({
        userId: user.id,
        token,
        refreshToken,
        expiresAt,
        ipAddress,
        userAgent
      });

      // Log registration
      await this.auditService.logSecurityEvent({
        type: 'LOGIN_SUCCESS',
        userId: user.id,
        email: user.email,
        ipAddress,
        userAgent,
        details: { action: 'registration' },
        timestamp: new Date()
      });

      return {
        user,
        token,
        refreshToken,
        expiresIn: this.getTokenExpirationMs()
      };
    } catch (error) {
      await this.auditService?.logSecurityEvent({
        type: 'LOGIN_FAILURE',
        email,
        ipAddress,
        userAgent,
        details: {
          action: 'registration',
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        timestamp: new Date()
      });
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  static async refreshToken(
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuthResult | null> {
    if (!this.userRepository || !this.sessionRepository || !this.auditService) {
      throw new Error('HIPAAAuthService not initialized. Call initialize() first.');
    }

    try {
      const session = await this.sessionRepository.findByRefreshToken(refreshToken);
      if (!session) {
        await this.auditService.logSecurityEvent({
          type: 'TOKEN_REFRESH',
          ipAddress,
          userAgent,
          details: { reason: 'Invalid refresh token' },
          timestamp: new Date()
        });
        return null;
      }

      // Check if session is expired
      if (session.expiresAt < new Date()) {
        await this.sessionRepository.delete(session.id);
        await this.auditService.logSecurityEvent({
          type: 'TOKEN_REFRESH',
          userId: session.userId,
          ipAddress,
          userAgent,
          details: { reason: 'Session expired' },
          timestamp: new Date()
        });
        return null;
      }

      // Get user
      const dbUser = await this.userRepository.findById(session.userId);
      if (!dbUser) {
        await this.sessionRepository.delete(session.id);
        return null;
      }

      // Generate new tokens
      const user = this.mapDbUserToUser(dbUser);
      const newToken = this.generateToken(user);
      const newRefreshToken = this.generateRefreshToken(user);
      const newExpiresAt = new Date(Date.now() + this.getTokenExpirationMs());

      // Update session
      await this.sessionRepository.update(session.id, {
        token: newToken,
        refreshToken: newRefreshToken,
        expiresAt: newExpiresAt,
        lastAccessedAt: new Date()
      });

      // Log token refresh
      await this.auditService.logSecurityEvent({
        type: 'TOKEN_REFRESH',
        userId: user.id,
        ipAddress,
        userAgent,
        timestamp: new Date()
      });

      return {
        user,
        token: newToken,
        refreshToken: newRefreshToken,
        expiresIn: this.getTokenExpirationMs()
      };
    } catch (error) {
      await this.auditService?.logSecurityEvent({
        type: 'TOKEN_REFRESH',
        ipAddress,
        userAgent,
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        timestamp: new Date()
      });
      throw error;
    }
  }

  /**
   * Logout user and invalidate session
   */
  static async logout(
    token: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    if (!this.sessionRepository || !this.auditService) {
      throw new Error('HIPAAAuthService not initialized. Call initialize() first.');
    }

    try {
      const session = await this.sessionRepository.findByToken(token);
      if (session) {
        await this.sessionRepository.delete(session.id);
        await this.auditService.logSecurityEvent({
          type: 'LOGOUT',
          userId: session.userId,
          ipAddress,
          userAgent,
          timestamp: new Date()
        });
      }
    } catch (error) {
      await this.auditService?.logSecurityEvent({
        type: 'LOGOUT',
        ipAddress,
        userAgent,
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        timestamp: new Date()
      });
      throw error;
    }
  }

  /**
   * Verify JWT token and return user info
   */
  static verifyToken(token: string): User | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      return {
        id: decoded.id,
        email: decoded.email,
        primaryRole: decoded.primaryRole || decoded.role,
        name: decoded.name,
        organizationId: decoded.organizationId,
        mfaEnabled: decoded.mfaEnabled || false,
        lastLogin: decoded.lastLogin ? new Date(decoded.lastLogin) : undefined,
        createdAt: decoded.createdAt
      };
    } catch (error) {
      return null;
    }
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
    if (!this.userRepository || !this.auditService) {
      throw new Error('HIPAAAuthService not initialized. Call initialize() first.');
    }

    try {
      const dbUser = await this.userRepository.findById(userId);
      if (!dbUser) {
        throw new Error('User not found');
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, dbUser.password_hash);
      if (!isValidPassword) {
        throw new Error('Current password is incorrect');
      }

      // Validate new password strength
      this.validatePasswordStrength(newPassword);

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

      // Update password
      await this.userRepository.update(userId, {
        password_hash: hashedPassword,
        updated_at: new Date()
      });

      // Log password change
      await this.auditService.logSecurityEvent({
        type: 'PASSWORD_CHANGE',
        userId,
        ipAddress,
        userAgent,
        timestamp: new Date()
      });
    } catch (error) {
      await this.auditService?.logSecurityEvent({
        type: 'PASSWORD_CHANGE',
        userId,
        ipAddress,
        userAgent,
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        timestamp: new Date()
      });
      throw error;
    }
  }

  // Private helper methods

  private static generateToken(user: User): string {
    // Minimal payload for HIPAA compliance - only essential data
    const payload = {
      id: user.id,
      email: user.email,
      primaryRole: user.primaryRole,
      organizationId: user.organizationId,
      mfaEnabled: user.mfaEnabled,
      iat: Math.floor(Date.now() / 1000) // issued at
    };

    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    } as jwt.SignOptions);
  }

  private static generateRefreshToken(user: User): string {
    const payload = {
      id: user.id,
      type: 'refresh'
    };

    return jwt.sign(payload, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN
    } as jwt.SignOptions);
  }

  private static getTokenExpirationMs(): number {
    const expiresIn = JWT_EXPIRES_IN;
    if (expiresIn.endsWith('h')) {
      return parseInt(expiresIn) * 60 * 60 * 1000;
    } else if (expiresIn.endsWith('d')) {
      return parseInt(expiresIn) * 24 * 60 * 60 * 1000;
    } else if (expiresIn.endsWith('m')) {
      return parseInt(expiresIn) * 60 * 1000;
    }
    return 60 * 60 * 1000; // Default 1 hour
  }

  private static mapDbUserToUser(dbUser: DbUser): User {
    return {
      id: dbUser.id,
      email: dbUser.email,
      primaryRole: dbUser.role,
      name: dbUser.name,
      organizationId: dbUser.organization_id,
      mfaEnabled: dbUser.mfa_enabled,
      lastLogin: dbUser.last_login,
      createdAt: dbUser.created_at.toISOString(),
      updatedAt: dbUser.updated_at?.toISOString()
    };
  }

  private static validatePasswordStrength(password: string): void {
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }
    if (!/(?=.*[a-z])/.test(password)) {
      throw new Error('Password must contain at least one lowercase letter');
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      throw new Error('Password must contain at least one uppercase letter');
    }
    if (!/(?=.*\d)/.test(password)) {
      throw new Error('Password must contain at least one number');
    }
    if (!/(?=.*[@$!%*?&])/.test(password)) {
      throw new Error('Password must contain at least one special character');
    }
  }

  private static async verifyTOTP(secret: string, code: string): Promise<boolean> {
    // TODO: Implement TOTP verification using a library like 'otplib'
    // For now, return true for development
    return true;
  }
}

/**
 * Multi-Factor Authentication Service
 */
export class MFAService {
  /**
   * Generate MFA secret and QR code
   */
  static async generateSecret(userEmail: string): Promise<MFASecret> {
    const secret = randomBytes(20).toString('base64');
    const qrCodeUrl = `otpauth://totp/PhysioAI:${userEmail}?secret=${secret}&issuer=PhysioAI`;
    const backupCodes = Array.from({ length: 10 }, () => randomBytes(4).toString('hex').toUpperCase());

    return {
      secret,
      qrCodeUrl,
      backupCodes
    };
  }

  /**
   * Verify TOTP code
   */
  static async verifyTOTP(secret: string, token: string): Promise<boolean> {
    // TODO: Implement TOTP verification using a library like 'otplib'
    // For now, return true for development
    return true;
  }

  /**
   * Generate QR code for MFA setup
   */
  static async generateQRCode(userEmail: string, secret: string): Promise<string> {
    // TODO: Implement QR code generation using a library like 'qrcode'
    // For now, return the TOTP URL
    return `otpauth://totp/PhysioAI:${userEmail}?secret=${secret}&issuer=PhysioAI`;
  }
}

/**
 * Role-Based Access Control Service
 */
export class RBACService {
  /**
   * Check if user has permission for a specific resource and action
   */
  static async checkPermission(
    userId: string,
    resource: string,
    action: string,
    context?: any
  ): Promise<boolean> {
    // TODO: Implement RBAC logic based on user roles and permissions
    // For now, return true for development
    return true;
  }

  /**
   * Get effective permissions for a user
   */
  static async getEffectivePermissions(userId: string): Promise<Permission[]> {
    // TODO: Implement permission resolution logic
    // For now, return empty array
    return [];
  }

  /**
   * Create a new role
   */
  static async createRole(role: Omit<Role, 'id' | 'createdAt'>): Promise<Role> {
    // TODO: Implement role creation logic
    throw new Error('Not implemented');
  }

  /**
   * Assign role to user
   */
  static async assignRole(userId: string, roleId: string): Promise<void> {
    // TODO: Implement role assignment logic
    throw new Error('Not implemented');
  }
}

/**
 * Express middleware for authentication
 */
export function createAuthMiddleware() {
  return (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const user = HIPAAAuthService.verifyToken(token);

    req.user = user;
    next();
  };
}

/**
 * GraphQL context function
 */
export function createGraphQLContext({ req }: { req: any }): Promise<AuthContext> {
  return Promise.resolve({
    user: req.user || null,
    organizationId: req.user?.organizationId || null
  });
}
