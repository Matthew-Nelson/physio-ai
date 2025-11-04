/**
 * Audit Resolvers
 *
 * GraphQL resolvers for audit logs (HIPAA compliance).
 * Admin-only access - audit logs are critical compliance data.
 */

import { auditRepository } from './audit.repository';
import { AuditLogFilters } from './audit.types';
import {
  requireAdmin,
  getOrganizationId,
  GuardContext,
} from '../shared/organization-guard';

type ResolverParent = Record<string, never>;

export const auditResolvers = {
  Query: {
    /**
     * Get filtered audit logs (admin only)
     * Critical for HIPAA compliance - allows admins to review all system access
     */
    auditLogs: async (
      _parent: ResolverParent,
      filters: AuditLogFilters,
      context: GuardContext
    ) => {
      // Only admins can view audit logs
      requireAdmin(context);
      const orgId = getOrganizationId(context);

      return auditRepository.findByOrganization(orgId, filters);
    },
  },
};
