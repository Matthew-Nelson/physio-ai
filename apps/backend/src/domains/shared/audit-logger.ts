/**
 * Audit Logger Utilities
 *
 * Provides clean interface for HIPAA-compliant audit logging.
 * Wraps the existing audit service with domain-friendly API.
 *
 * HIPAA Requirement: All PHI access must be logged with:
 * - Who (user ID)
 * - What (action)
 * - When (timestamp - automatic)
 * - Where (IP address - from context)
 * - Why (optional reason/notes)
 * - Result (success/failure)
 */

import { auditService } from '../../database/auth-repositories';
import { GuardContext, GuardUser } from './organization-guard';

/**
 * Audit action types
 */
export enum AuditAction {
  // Read actions
  VIEW = 'VIEW',
  READ = 'READ',
  SEARCH = 'SEARCH',
  LIST = 'LIST',
  EXPORT = 'EXPORT',

  // Write actions
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',

  // Auth actions
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  LOGIN_FAILED = 'LOGIN_FAILED',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  MFA_ENABLED = 'MFA_ENABLED',
  MFA_DISABLED = 'MFA_DISABLED',

  // PHI-specific actions
  PATIENT_CREATED = 'PATIENT_CREATED',
  PATIENT_ACCESSED = 'PATIENT_ACCESSED',
  PATIENT_UPDATED = 'PATIENT_UPDATED',
  PATIENT_DELETED = 'PATIENT_DELETED',
  ROM_SESSION_ACCESSED = 'ROM_SESSION_ACCESSED',
  ROM_SESSION_CREATED = 'ROM_SESSION_CREATED',
  CASE_ACCESSED = 'CASE_ACCESSED',
  CASE_CREATED = 'CASE_CREATED',
  CASE_UPDATED = 'CASE_UPDATED',

  // Administrative actions
  USER_CREATED = 'USER_CREATED',
  USER_UPDATED = 'USER_UPDATED',
  USER_DEACTIVATED = 'USER_DEACTIVATED',
  ORGANIZATION_UPDATED = 'ORGANIZATION_UPDATED',
}

/**
 * Resource types for audit logs
 */
export enum ResourceType {
  PATIENT = 'PATIENT',
  CASE = 'CASE',
  ENCOUNTER = 'ENCOUNTER',
  ROM_SESSION = 'ROM_SESSION',
  ROM_KEYFRAMES = 'ROM_KEYFRAMES',
  OBSERVATION = 'OBSERVATION',
  MEDIA_ATTACHMENT = 'MEDIA_ATTACHMENT',
  EXERCISE = 'EXERCISE',
  EXERCISE_PRESCRIPTION = 'EXERCISE_PRESCRIPTION',
  EXERCISE_LOG = 'EXERCISE_LOG',
  APPOINTMENT = 'APPOINTMENT',
  ALLERGY_INTOLERANCE = 'ALLERGY_INTOLERANCE',
  MEDICATION = 'MEDICATION',
  USER = 'USER',
  ORGANIZATION = 'ORGANIZATION',
  AUDIT_LOG = 'AUDIT_LOG',
}

/**
 * Risk level for audit events
 */
export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

/**
 * Audit log entry parameters
 */
export interface AuditLogParams {
  user: GuardUser;
  action: AuditAction | string;
  resourceType: ResourceType | string;
  resourceId?: string;
  details?: Record<string, any>;
  containsPHI?: boolean;
  riskLevel?: RiskLevel | string;
  status?: 'SUCCESS' | 'FAILURE';
  errorMessage?: string;
  ipAddress?: string;
}

/**
 * Simplified audit log interface
 */
export class AuditLogger {
  /**
   * Log a general audit event
   */
  static async log(params: AuditLogParams): Promise<void> {
    try {
      // Build details object with resourceId if present
      const details = {
        ...(params.details || {}),
        resourceId: params.resourceId, // Pass separately, not concatenated
        organizationId: params.user.organization_id,
        containsPHI: params.containsPHI ?? true,
        riskLevel: params.riskLevel || 'MEDIUM',
        status: params.status || 'SUCCESS',
      };

      await auditService.logAccess(
        params.user.id,
        params.resourceType, // Pass just the type, not concatenated with ID
        params.action as string,
        details
      );
    } catch (error) {
      // Don't throw - audit logging failures shouldn't break functionality
      // But log to console for debugging
      console.error('Audit logging failed:', error);
    }
  }

  /**
   * Log successful PHI access for a SPECIFIC resource
   *
   * Use this when accessing a single, identifiable resource (patient, case, appointment, etc.)
   * For list operations, use `logList()` instead.
   *
   * @param user - The authenticated user performing the action
   * @param resourceType - Type of resource accessed (PATIENT, CASE, etc.)
   * @param resourceId - UUID of the specific resource accessed (required, no null)
   * @param action - Action performed (VIEW, UPDATE, DELETE, etc.)
   * @param details - Additional context (reason, fields accessed, etc.)
   *
   * @example
   * // Viewing a specific patient
   * await AuditLogger.logAccess(user, ResourceType.PATIENT, patientId, AuditAction.VIEW);
   *
   * @example
   * // Updating a specific case
   * await AuditLogger.logAccess(user, ResourceType.CASE, caseId, AuditAction.UPDATE, {
   *   fieldsUpdated: ['status', 'notes']
   * });
   */
  static async logAccess(
    user: GuardUser,
    resourceType: ResourceType | string,
    resourceId: string,
    action: AuditAction | string = AuditAction.VIEW,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log({
      user,
      action,
      resourceType,
      resourceId,
      details,
      containsPHI: true,
      riskLevel: RiskLevel.LOW,
      status: 'SUCCESS',
    });
  }

  /**
   * Log list/query operations where no specific resource is accessed
   *
   * Use this for operations that return multiple resources (search, list, filter, etc.)
   * This logs with `resource_id: NULL` to indicate a collection operation.
   *
   * @param user - The authenticated user performing the action
   * @param resourceType - Type of resources listed (PATIENT, CASE, etc.)
   * @param action - Action performed (LIST, SEARCH, EXPORT, etc.)
   * @param details - Context about the list operation (filters, count, listType, etc.)
   *
   * @example
   * // Listing all patients assigned to a clinician
   * await AuditLogger.logList(user, ResourceType.PATIENT, AuditAction.LIST, {
   *   listType: 'myPatients',
   *   count: 50,
   *   clinicianId: user.id
   * });
   *
   * @example
   * // Searching exercises by category
   * await AuditLogger.logList(user, ResourceType.EXERCISE, AuditAction.SEARCH, {
   *   category: 'shoulder',
   *   count: 12,
   *   searchTerm: 'rotation'
   * });
   *
   * HIPAA Note: List operations are critical for detecting bulk data exfiltration
   * and unauthorized access patterns. Always include count and filter information.
   */
  static async logList(
    user: GuardUser,
    resourceType: ResourceType | string,
    action: AuditAction | string = AuditAction.LIST,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log({
      user,
      action,
      resourceType,
      resourceId: undefined, // Explicitly undefined for list operations
      details,
      containsPHI: true,
      riskLevel: RiskLevel.LOW,
      status: 'SUCCESS',
    });
  }

  /**
   * Log resource creation
   */
  static async logCreate(
    user: GuardUser,
    resourceType: ResourceType | string,
    resourceId: string,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log({
      user,
      action: AuditAction.CREATE,
      resourceType,
      resourceId,
      details,
      containsPHI: true,
      riskLevel: RiskLevel.MEDIUM,
      status: 'SUCCESS',
    });
  }

  /**
   * Log resource update
   */
  static async logUpdate(
    user: GuardUser,
    resourceType: ResourceType | string,
    resourceId: string,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log({
      user,
      action: AuditAction.UPDATE,
      resourceType,
      resourceId,
      details,
      containsPHI: true,
      riskLevel: RiskLevel.MEDIUM,
      status: 'SUCCESS',
    });
  }

  /**
   * Log resource deletion (HIGH risk)
   */
  static async logDelete(
    user: GuardUser,
    resourceType: ResourceType | string,
    resourceId: string
  ): Promise<void> {
    await this.log({
      user,
      action: AuditAction.DELETE,
      resourceType,
      resourceId,
      containsPHI: true,
      riskLevel: RiskLevel.HIGH,
      status: 'SUCCESS',
    });
  }

  /**
   * Log failed access attempt
   */
  static async logFailure(
    user: GuardUser | null,
    action: AuditAction | string,
    resourceType: ResourceType | string,
    resourceId: string,
    errorMessage: string
  ): Promise<void> {
    // If no user, create a system user for auditing
    const systemUser: GuardUser = user || {
      id: 'system',
      email: 'system@internal',
      role: 'SYSTEM',
      organization_id: 'unknown',
    };

    await this.log({
      user: systemUser,
      action,
      resourceType,
      resourceId,
      containsPHI: true,
      riskLevel: RiskLevel.HIGH, // Failed access attempts are high risk
      status: 'FAILURE',
      errorMessage,
    });
  }

  /**
   * Log patient-specific action (convenience method)
   */
  static async logPatientAction(
    user: GuardUser,
    action: AuditAction | string,
    patientId: string,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log({
      user,
      action,
      resourceType: ResourceType.PATIENT,
      resourceId: patientId,
      details,
      containsPHI: true,
      riskLevel: action === AuditAction.DELETE ? RiskLevel.HIGH : RiskLevel.MEDIUM,
      status: 'SUCCESS',
    });
  }

  /**
   * Log ROM session action (convenience method)
   */
  static async logROMAction(
    user: GuardUser,
    action: AuditAction | string,
    sessionId: string,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log({
      user,
      action,
      resourceType: ResourceType.ROM_SESSION,
      resourceId: sessionId,
      details,
      containsPHI: true,
      riskLevel: RiskLevel.MEDIUM,
      status: 'SUCCESS',
    });
  }

  /**
   * Log authentication event
   */
  static async logAuth(
    userId: string,
    organizationId: string,
    action: AuditAction,
    success: boolean,
    ipAddress?: string,
    details?: Record<string, any>
  ): Promise<void> {
    // Create minimal user for auth logging
    const minimalUser: GuardUser = {
      id: userId,
      email: 'unknown', // Email not available at auth time
      role: 'UNKNOWN',
      organization_id: organizationId,
    };

    await this.log({
      user: minimalUser,
      action,
      resourceType: ResourceType.USER,
      resourceId: userId,
      details,
      containsPHI: false,
      riskLevel: success ? RiskLevel.LOW : RiskLevel.HIGH,
      status: success ? 'SUCCESS' : 'FAILURE',
      ipAddress,
    });
  }
}

/**
 * Decorator to automatically log resolver actions
 * Usage:
 * ```typescript
 * @logAudit(ResourceType.PATIENT, AuditAction.VIEW)
 * async getPatient(parent, args, context) { ... }
 * ```
 *
 * Note: This is a simplified version. Full implementation would use TypeScript decorators.
 */
export function createAuditMiddleware(
  resourceType: ResourceType | string,
  action: AuditAction | string
) {
  return async (
    resolver: (parent: any, args: any, context: GuardContext) => Promise<any>,
    parent: any,
    args: any,
    context: GuardContext
  ) => {
    try {
      const result = await resolver(parent, args, context);

      // Log successful access
      if (context.user) {
        await AuditLogger.log({
          user: context.user,
          action,
          resourceType,
          resourceId: args.id || result?.id,
          status: 'SUCCESS',
        });
      }

      return result;
    } catch (error) {
      // Log failed access
      if (context.user) {
        await AuditLogger.logFailure(
          context.user,
          action,
          resourceType,
          args.id || '',
          error instanceof Error ? error.message : 'Unknown error'
        );
      }

      throw error;
    }
  };
}
