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

  // Who (denormalized for audit integrity - preserved even if user deleted)
  userId: string;
  userRole?: string; // CLINICIAN, CLINIC_ADMIN, PATIENT
  userEmail?: string; // Email at time of action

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
  endpoint?: string; // FIXED: Renamed from requestId to match database

  // Integrity (blockchain-style)
  hash: string; // Mapped from DB log_hash
  previousHash?: string; // Mapped from DB previous_log_hash
  riskLevel?: string;
}

/**
 * Database row (snake_case)
 */
export interface DbAuditLog {
  id: string;
  created_at: Date; // FIXED: Migration 001 uses 'created_at'

  // Who (denormalized for audit integrity)
  user_id: string;
  user_role: string | null; // Denormalized
  user_email: string | null; // Denormalized

  // What
  action: string;
  resource_type: string;
  resource_id: string | null;

  // Context
  organization_id: string;
  contains_phi: boolean;
  status: string;
  error_message: string | null;

  // Technical
  ip_address: string | null;
  user_agent: string | null;
  endpoint: string | null; // FIXED: Migration 001 uses 'endpoint' not 'request_id'

  // Integrity (blockchain-style)
  log_hash: string; // FIXED: Migration 001 uses 'log_hash'
  previous_log_hash: string | null; // FIXED: Migration 001 uses 'previous_log_hash'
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
