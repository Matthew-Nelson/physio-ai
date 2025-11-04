/**
 * Audit Types
 *
 * Domain types for audit logging (HIPAA compliance).
 * Audit logs are immutable and use blockchain-style hash chains.
 */

/**
 * Domain entity (camelCase)
 */
export interface AuditLog {
  id: string;
  timestamp: string; // ISO string

  // Who (denormalized for audit integrity)
  userId: string;
  userRole: string;
  userEmail: string;

  // What
  action: string;
  resourceType: string;
  resourceId?: string;

  // Context
  organizationId: string;
  containsPhi: boolean;
  status: 'SUCCESS' | 'FAILURE' | 'DENIED';
  errorMessage?: string;

  // Technical
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;

  // Integrity (blockchain-style)
  hash: string;
  previousHash?: string;
  riskLevel?: string;
}

/**
 * Database row (snake_case)
 */
export interface DbAuditLog {
  id: string;
  timestamp: Date;
  user_id: string;
  user_role: string;
  user_email: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  organization_id: string;
  contains_phi: boolean;
  status: string;
  error_message: string | null;
  ip_address: string | null;
  user_agent: string | null;
  request_id: string | null;
  hash: string;
  previous_hash: string | null;
  risk_level: string | null;
}

/**
 * Filter options for audit log queries
 */
export interface AuditLogFilters {
  userId?: string;
  action?: string;
  resourceType?: string;
  containsPhi?: boolean;
  riskLevel?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}
