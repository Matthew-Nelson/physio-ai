/**
 * Role-Based Access Control Service
 *
 * Provides fine-grained permission management for HIPAA compliance.
 * Supports resource-level access control with conditions.
 *
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 🚧 STATUS: PLANNED FEATURE - NOT CURRENTLY ACTIVE IN PRODUCTION
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * This service is initialized (apps/backend/src/auth.ts:22) but NOT actively
 * used in backend resolvers. Current authorization uses the simpler
 * organization-guard.ts pattern (101 usages across 15 domain resolvers).
 *
 * CURRENT AUTHORIZATION PATTERN:
 * @see apps/backend/src/domains/shared/organization-guard.ts
 * - requireAuth() - Ensures user is logged in
 * - requireStaff() - Ensures CLINICIAN or CLINIC_ADMIN role
 * - requireOwnerOrStaff() - Patients can only access their own data
 * - getOrganizationId() - Multi-tenant isolation
 *
 * WHY RBAC EXISTS BUT ISN'T USED:
 * - Built for future needs (department-level access, custom roles, etc.)
 * - Current 3-role system (PATIENT/CLINICIAN/CLINIC_ADMIN) is sufficient for MVP
 * - organization-guard.ts is simpler, well-tested, and meets current requirements
 *
 * WHEN TO ACTIVATE RBAC:
 * 1. Need department/team-level permissions within organizations
 *    Example: "Physical therapists can only see musculoskeletal patients"
 * 2. Need custom roles per organization
 *    Example: "Senior PT can approve treatment plans, Junior PT cannot"
 * 3. Need time-based or conditional access
 *    Example: "Emergency access expires after 24 hours"
 * 4. SOC 2 / advanced compliance requirements
 *    Example: "Principle of least privilege enforcement"
 * 5. Customer requests for fine-grained access control
 *
 * MIGRATION REQUIRED BEFORE ACTIVATION:
 * 1. ✅ Template variable resolution (COMPLETED - this fix)
 * 2. ❌ Database persistence layer (currently in-memory, lost on restart)
 *    - Create `roles` table
 *    - Create `user_role_assignments` table
 *    - Migrate from Map<> to PostgreSQL
 * 3. ❌ Audit logging integration
 *    - Log permission checks (especially denials)
 *    - Log role changes
 *    - Integrate with apps/backend/src/domains/shared/audit-logger.ts
 * 4. ❌ Security review
 *    - Context validation (typed interface instead of `any`)
 *    - Template injection protection (whitelist allowed patterns)
 *    - System role protection in updateRole()
 * 5. ❌ Resolver integration
 *    - Replace organization-guard calls with RBACService.checkPermission()
 *    - A/B test both systems
 *    - Gradual rollout
 *
 * TEMPLATE VARIABLE RESOLUTION (Fixed 2025-11-18):
 * - ✅ Resolves {{user.id}} to actual user ID
 * - ✅ Resolves {{user.organizationId}} to actual organization ID
 * - ✅ Supports nested properties: {{user.profile.department}}
 * - ✅ Handles whitespace in templates: {{ user.organizationId }}
 * - ✅ Gracefully handles missing context
 * - 🔮 Future: {{resource.*}}, {{env.*}}, {{date.*}} templates
 *
 * TESTING:
 * @see libs/auth/src/lib/__tests__/rbac-service.test.ts
 * - 11 passing tests covering template resolution and permission checks
 * - Tests verify multi-tenant isolation works correctly
 *
 * BACKLOG EPIC:
 * @see epics/backlog/rbac-full-implementation.json
 *
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

// MVP: Simplified to 3 core roles
export enum UserRole {
  CLINICIAN = 'CLINICIAN',
  CLINIC_ADMIN = 'CLINIC_ADMIN',
  PATIENT = 'PATIENT',
}

export type Resource =
  | 'PATIENT_DATA'
  | 'CLINICAL_NOTES'
  | 'BILLING'
  | 'AUDIT_LOGS'
  | 'USER_MANAGEMENT'
  | 'ROM_MEASUREMENTS'
  | 'EXERCISE_SESSIONS'
  | 'ORGANIZATION_DATA';

export type Action = 'READ' | 'WRITE' | 'DELETE' | 'EXPORT' | 'SHARE';

export interface Permission {
  resource: Resource;
  actions: Action[];
  conditions?: AccessCondition[];
}

export interface AccessCondition {
  field: string;
  operator: 'EQUALS' | 'NOT_EQUALS' | 'IN' | 'NOT_IN' | 'CONTAINS' | 'NOT_CONTAINS';
  value: any;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  organizationId: string;
  isSystemRole: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRoleAssignment {
  userId: string;
  roleId: string;
  organizationId: string;
  assignedAt: Date;
  assignedBy: string;
  expiresAt?: Date;
}

export interface AccessCheckResult {
  allowed: boolean;
  reason?: string;
  conditions?: AccessCondition[];
}

/**
 * Default roles and permissions for HIPAA compliance
 */
export const DEFAULT_ROLES: Omit<Role, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'CLINICIAN',
    description: 'Licensed healthcare provider with full patient access',
    permissions: [
      {
        resource: 'PATIENT_DATA',
        actions: ['READ', 'WRITE', 'EXPORT'],
        conditions: [
          { field: 'organizationId', operator: 'EQUALS', value: '{{user.organizationId}}' }
        ]
      },
      {
        resource: 'CLINICAL_NOTES',
        actions: ['READ', 'WRITE', 'DELETE', 'EXPORT'],
        conditions: [
          { field: 'organizationId', operator: 'EQUALS', value: '{{user.organizationId}}' }
        ]
      },
      {
        resource: 'ROM_MEASUREMENTS',
        actions: ['READ', 'WRITE', 'DELETE', 'EXPORT'],
        conditions: [
          { field: 'organizationId', operator: 'EQUALS', value: '{{user.organizationId}}' }
        ]
      },
      {
        resource: 'EXERCISE_SESSIONS',
        actions: ['READ', 'WRITE', 'DELETE', 'EXPORT'],
        conditions: [
          { field: 'organizationId', operator: 'EQUALS', value: '{{user.organizationId}}' }
        ]
      }
    ],
    organizationId: 'system',
    isSystemRole: true
  },
  {
    name: 'ADMIN',
    description: 'System administrator with full access',
    permissions: [
      {
        resource: 'PATIENT_DATA',
        actions: ['READ', 'WRITE', 'DELETE', 'EXPORT', 'SHARE']
      },
      {
        resource: 'CLINICAL_NOTES',
        actions: ['READ', 'WRITE', 'DELETE', 'EXPORT', 'SHARE']
      },
      {
        resource: 'BILLING',
        actions: ['READ', 'WRITE', 'DELETE', 'EXPORT']
      },
      {
        resource: 'AUDIT_LOGS',
        actions: ['READ', 'EXPORT']
      },
      {
        resource: 'USER_MANAGEMENT',
        actions: ['READ', 'WRITE', 'DELETE']
      },
      {
        resource: 'ORGANIZATION_DATA',
        actions: ['READ', 'WRITE', 'DELETE']
      }
    ],
    organizationId: 'system',
    isSystemRole: true
  },
  {
    name: 'PATIENT',
    description: 'Patient with limited access to own data',
    permissions: [
      {
        resource: 'PATIENT_DATA',
        actions: ['READ'],
        conditions: [
          { field: 'patientId', operator: 'EQUALS', value: '{{user.id}}' }
        ]
      },
      {
        resource: 'ROM_MEASUREMENTS',
        actions: ['READ'],
        conditions: [
          { field: 'patientId', operator: 'EQUALS', value: '{{user.id}}' }
        ]
      },
      {
        resource: 'EXERCISE_SESSIONS',
        actions: ['READ'],
        conditions: [
          { field: 'patientId', operator: 'EQUALS', value: '{{user.id}}' }
        ]
      }
    ],
    organizationId: 'system',
    isSystemRole: true
  }
];

/**
 * Role-Based Access Control Service
 */
export class RBACService {
  private static roles: Map<string, Role> = new Map();
  private static userRoles: Map<string, UserRoleAssignment[]> = new Map();

  /**
   * Initialize RBAC with default roles
   */
  static initialize(): void {
    // Load default roles
    DEFAULT_ROLES.forEach(roleData => {
      const role: Role = {
        ...roleData,
        id: `role_${roleData.name.toLowerCase()}`,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.roles.set(role.id, role);
    });
  }

  /**
   * Check if user has permission for a specific resource and action
   */
  static async checkPermission(
    userId: string,
    resource: Resource,
    action: Action,
    context?: any
  ): Promise<AccessCheckResult> {
    try {
      // Get user's roles
      const userRoles = await this.getUserRoles(userId);
      if (userRoles.length === 0) {
        return { allowed: false, reason: 'No roles assigned' };
      }

      // Check each role for permission
      for (const role of userRoles) {
        // Check if role has permission for this resource and action
        const permission = role.permissions.find(p => p.resource === resource);
        if (!permission) continue;

        if (!permission.actions.includes(action)) continue;

        // Check conditions if any
        if (permission.conditions && permission.conditions.length > 0) {
          const conditionResult = this.evaluateConditions(permission.conditions, context, userId);
          if (!conditionResult.allowed) continue;
        }

        return { allowed: true };
      }

      return { allowed: false, reason: 'No matching permissions found' };
    } catch (error) {
      console.error('Permission check error:', error);
      return { allowed: false, reason: 'Permission check failed' };
    }
  }

  /**
   * Get effective permissions for a user
   */
  static async getEffectivePermissions(userId: string): Promise<Permission[]> {
    try {
      const userRoles = await this.getUserRoles(userId);
      const effectivePermissions: Permission[] = [];

      for (const role of userRoles) {
        // Merge permissions from all roles
        for (const permission of role.permissions) {
          const existingPermission = effectivePermissions.find(p => p.resource === permission.resource);
          if (existingPermission) {
            // Merge actions
            const uniqueActions = [...new Set([...existingPermission.actions, ...permission.actions])];
            existingPermission.actions = uniqueActions;

            // Merge conditions
            if (permission.conditions) {
              existingPermission.conditions = [
                ...(existingPermission.conditions || []),
                ...permission.conditions
              ];
            }
          } else {
            effectivePermissions.push({ ...permission });
          }
        }
      }

      return effectivePermissions;
    } catch (error) {
      console.error('Get effective permissions error:', error);
      return [];
    }
  }

  /**
   * Create a new role
   */
  static async createRole(roleData: Omit<Role, 'id' | 'createdAt' | 'updatedAt'>): Promise<Role> {
    try {
      const role: Role = {
        ...roleData,
        id: `role_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      this.roles.set(role.id, role);
      return role;
    } catch (error) {
      console.error('Create role error:', error);
      throw new Error('Failed to create role');
    }
  }

  /**
   * Update an existing role
   */
  static async updateRole(roleId: string, updates: Partial<Role>): Promise<Role | null> {
    try {
      const role = this.roles.get(roleId);
      if (!role) {
        return null;
      }

      const updatedRole: Role = {
        ...role,
        ...updates,
        updatedAt: new Date()
      };

      this.roles.set(roleId, updatedRole);
      return updatedRole;
    } catch (error) {
      console.error('Update role error:', error);
      throw new Error('Failed to update role');
    }
  }

  /**
   * Delete a role
   */
  static async deleteRole(roleId: string): Promise<boolean> {
    try {
      const role = this.roles.get(roleId);
      if (!role) {
        return false;
      }

      // Check if role is a system role
      if (role.isSystemRole) {
        throw new Error('Cannot delete system roles');
      }

      // Check if role is assigned to any users
      const assignedUsers = Array.from(this.userRoles.values())
        .flat()
        .filter(assignment => assignment.roleId === roleId);

      if (assignedUsers.length > 0) {
        throw new Error('Cannot delete role that is assigned to users');
      }

      this.roles.delete(roleId);
      return true;
    } catch (error) {
      console.error('Delete role error:', error);
      throw error;
    }
  }

  /**
   * Assign role to user
   */
  static async assignRole(
    userId: string,
    roleId: string,
    organizationId: string,
    assignedBy: string,
    expiresAt?: Date
  ): Promise<void> {
    try {
      const role = this.roles.get(roleId);
      if (!role) {
        throw new Error('Role not found');
      }

      const assignment: UserRoleAssignment = {
        userId,
        roleId,
        organizationId,
        assignedAt: new Date(),
        assignedBy,
        expiresAt
      };

      const userRoles = this.getUserRoleAssignments(userId);
      userRoles.push(assignment);
      this.userRoles.set(userId, userRoles);
    } catch (error) {
      console.error('Assign role error:', error);
      throw new Error('Failed to assign role');
    }
  }

  /**
   * Remove role from user
   */
  static async removeRole(userId: string, roleId: string): Promise<boolean> {
    try {
      const userRoles = this.getUserRoleAssignments(userId);
      const initialLength = userRoles.length;

      const filteredRoles = userRoles.filter((assignment: UserRoleAssignment) => assignment.roleId !== roleId);
      this.userRoles.set(userId, filteredRoles);

      return filteredRoles.length < initialLength;
    } catch (error) {
      console.error('Remove role error:', error);
      return false;
    }
  }

  /**
   * Get all roles
   */
  static async getAllRoles(): Promise<Role[]> {
    return Array.from(this.roles.values());
  }

  /**
   * Get role by ID
   */
  static async getRoleById(roleId: string): Promise<Role | null> {
    return this.roles.get(roleId) || null;
  }

  /**
   * Get user's roles
   */
  static async getUserRoles(userId: string): Promise<Role[]> {
    try {
      const userRoleAssignments = this.getUserRoleAssignments(userId);
      const roles: Role[] = [];

      for (const assignment of userRoleAssignments) {
        // Check if assignment is expired
        if (assignment.expiresAt && assignment.expiresAt < new Date()) {
          continue;
        }

        const role = this.roles.get(assignment.roleId);
        if (role) {
          roles.push(role);
        }
      }

      return roles;
    } catch (error) {
      console.error('Get user roles error:', error);
      return [];
    }
  }

  /**
   * Check if user has specific role
   */
  static async hasRole(userId: string, roleName: string): Promise<boolean> {
    try {
      const userRoles = await this.getUserRoles(userId);
      return userRoles.some(role => role.name === roleName);
    } catch (error) {
      console.error('Has role check error:', error);
      return false;
    }
  }

  // Private helper methods

  private static getUserRoleAssignments(userId: string): UserRoleAssignment[] {
    return this.userRoles.get(userId) || [];
  }

  private static evaluateConditions(
    conditions: AccessCondition[],
    context: any,
    userId: string
  ): AccessCheckResult {
    try {
      for (const condition of conditions) {
        const fieldValue = this.resolveFieldValue(condition.field, context, userId);
        const conditionValue = this.resolveTemplateValue(condition.value, context, userId);

        const result = this.evaluateCondition(fieldValue, condition.operator, conditionValue);
        if (!result) {
          return { allowed: false, reason: `Condition failed: ${condition.field} ${condition.operator} ${conditionValue}` };
        }
      }

      return { allowed: true };
    } catch (error) {
      console.error('Condition evaluation error:', error);
      return { allowed: false, reason: 'Condition evaluation failed' };
    }
  }

  private static resolveFieldValue(field: string, context: any, userId: string): any {
    // Handle nested field access (e.g., 'user.organizationId')
    const fieldParts = field.split('.');
    let value = context;

    for (const part of fieldParts) {
      if (value && typeof value === 'object') {
        value = value[part];
      } else {
        return undefined;
      }
    }

    return value;
  }

  private static resolveTemplateValue(value: any, context: any, userId: string): any {
    if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}')) {
      const template = value.slice(2, -2).trim();

      // Handle user template variables
      if (template.startsWith('user.')) {
        const userField = template.substring(5); // Remove 'user.' prefix

        // Special case for user.id - can fall back to userId parameter
        if (userField === 'id') {
          return context?.user?.id || userId;
        }

        // Resolve other user fields from context
        if (context?.user) {
          return this.resolveFieldValue(userField, context.user, userId);
        }
      }

      // Could extend to support other template types in the future:
      // - {{resource.*}} for resource-specific variables
      // - {{env.*}} for environment variables
      // - {{date.*}} for date/time values
    }
    return value;
  }

  private static evaluateCondition(
    fieldValue: any,
    operator: AccessCondition['operator'],
    conditionValue: any
  ): boolean {
    switch (operator) {
      case 'EQUALS':
        return fieldValue === conditionValue;
      case 'NOT_EQUALS':
        return fieldValue !== conditionValue;
      case 'IN':
        return Array.isArray(conditionValue) && conditionValue.includes(fieldValue);
      case 'NOT_IN':
        return Array.isArray(conditionValue) && !conditionValue.includes(fieldValue);
      case 'CONTAINS':
        return typeof fieldValue === 'string' && fieldValue.includes(conditionValue);
      case 'NOT_CONTAINS':
        return typeof fieldValue === 'string' && !fieldValue.includes(conditionValue);
      default:
        return false;
    }
  }
}

/**
 * Permission decorator for GraphQL resolvers
 */
export function RequirePermission(resource: Resource, action: Action) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const context = args[2]; // GraphQL context
      const userId = context.user?.id;

      if (!userId) {
        throw new Error('Authentication required');
      }

      const result = await RBACService.checkPermission(userId, resource, action, args[1]);
      if (!result.allowed) {
        throw new Error(`Access denied: ${result.reason}`);
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
