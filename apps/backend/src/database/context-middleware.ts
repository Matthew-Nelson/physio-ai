import { query } from './db.js';

/**
 * HIPAA-compliant organization context middleware
 * Sets database session variables for Row Level Security policies
 */

export interface UserContext {
  userId: string;
  organizationId: string;
  departmentId?: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Set organization context for RLS policies
 * This must be called before any database operations
 */
export async function setOrganizationContext(context: UserContext): Promise<void> {
  await query('SET LOCAL app.current_user_id = $1', [context.userId]);
  await query('SET LOCAL app.current_organization_id = $1', [context.organizationId]);
  await query('SET LOCAL app.current_department_id = $1', [context.departmentId || '']);
  await query('SET LOCAL app.current_user_role = $1', [context.role]);
}

/**
 * Clear organization context
 */
export async function clearOrganizationContext(): Promise<void> {
  await query('RESET app.current_user_id');
  await query('RESET app.current_organization_id');
  await query('RESET app.current_department_id');
  await query('RESET app.current_user_role');
}

/**
 * Get current organization context from database session
 */
export async function getCurrentContext(): Promise<Partial<UserContext> | null> {
  try {
    const result = await query(`
      SELECT
        current_setting('app.current_user_id', true) as user_id,
        current_setting('app.current_organization_id', true) as organization_id,
        current_setting('app.current_department_id', true) as department_id,
        current_setting('app.current_user_role', true) as role
    `);

    const row = result.rows[0];
    if (!row.user_id) {
      return null;
    }

    return {
      userId: row.user_id,
      organizationId: row.organization_id,
      departmentId: row.department_id || undefined,
      role: row.role
    };
  } catch (error) {
    console.error('Error getting current context:', error);
    return null;
  }
}

/**
 * Middleware wrapper for database operations with context
 */
export async function withContext<T>(
  context: UserContext,
  operation: () => Promise<T>
): Promise<T> {
  await setOrganizationContext(context);
  try {
    const result = await operation();
    return result;
  } finally {
    await clearOrganizationContext();
  }
}

/**
 * Verify user has access to organization
 */
export async function verifyOrganizationAccess(
  userId: string,
  organizationId: string
): Promise<boolean> {
  const result = await query(
    'SELECT id FROM users WHERE id = $1 AND organization_id = $2 AND is_active = true',
    [userId, organizationId]
  );

  return result.rows.length > 0;
}

/**
 * Get user's organization context from database
 */
export async function getUserContext(userId: string): Promise<UserContext | null> {
  const result = await query(`
    SELECT
      u.id,
      u.organization_id,
      u.department_id,
      u.primary_role,
      o.name as organization_name,
      d.name as department_name
    FROM users u
    LEFT JOIN organizations o ON u.organization_id = o.id
    LEFT JOIN departments d ON u.department_id = d.id
    WHERE u.id = $1 AND u.is_active = true
  `, [userId]);

  if (!result.rows[0]) {
    return null;
  }

  const row = result.rows[0];
  return {
    userId: row.id,
    organizationId: row.organization_id,
    departmentId: row.department_id,
    role: row.primary_role
  };
}

/**
 * Check if user has permission for specific action
 */
export async function hasPermission(
  userId: string,
  resource: string,
  action: string
): Promise<boolean> {
  const result = await query(`
    SELECT
      ura.role_name,
      rp.permissions
    FROM user_role_assignments ura
    JOIN roles rp ON ura.role_name = rp.role_name
    WHERE ura.user_id = $1
      AND ura.is_active = true
      AND rp.resource = $2
      AND $3 = ANY(rp.permissions)
  `, [userId, resource, action]);

  return result.rows.length > 0;
}

/**
 * HIPAA-compliant query wrapper that automatically sets context
 */
export async function hipaaQuery<T>(
  context: UserContext,
  queryText: string,
  params: any[] = []
): Promise<T[]> {
  await setOrganizationContext(context);
  try {
    const result = await query(queryText, params);
    return result.rows;
  } finally {
    await clearOrganizationContext();
  }
}
