/**
 * Organization GraphQL Resolvers
 *
 * Handles GraphQL queries and mutations for organizations.
 * Organizations are the top-level multi-tenancy entity.
 */

import {
  requireAuth,
  requireAdmin,
  GuardContext,
  getOrganizationId,
} from '../shared/organization-guard';
import { AuditLogger, AuditAction, ResourceType } from '../shared/audit-logger';
import { organizationRepository } from './organization.repository';
import { UpdateOrganizationInput } from './organization.types';
import {
  AuthorizationError,
  UpdateOrganizationSchema,
  AcceptHipaaAgreementSchema,
} from '@physio-ai/utils';

/**
 * GraphQL resolver parent (unused in these resolvers)
 */
type ResolverParent = Record<string, never>;

/**
 * Organization resolvers
 */
export const organizationResolvers = {
  Query: {
    /**
     * Get organization by ID
     * Any authenticated user can view organization info
     */
    organization: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireAuth(context);

      const organization = await organizationRepository.findById(id);

      if (organization) {
        // Log access
        await AuditLogger.logAccess(
          user,
          ResourceType.ORGANIZATION,
          id,
          AuditAction.VIEW
        );
      }

      return organization;
    },

    /**
     * Get current user's organization
     * Convenience query for most common use case
     */
    myOrganization: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      const orgId = getOrganizationId(context);
      return organizationRepository.findByIdOrFail(orgId);
    },

    /**
     * List all organizations (system admin only)
     * In production, this would require a special system admin role
     */
    organizations: async (
      _parent: ResolverParent,
      { limit = 100 }: { limit?: number },
      context: GuardContext
    ) => {
      // Require admin role
      const user = requireAdmin(context);

      const organizations = await organizationRepository.findAll(limit);

      // Log admin access
      await AuditLogger.log({
        user,
        action: AuditAction.SEARCH,
        resourceType: ResourceType.ORGANIZATION,
        details: { action: 'LIST_ORGANIZATIONS', count: organizations.length },
        containsPHI: false,
        riskLevel: 'MEDIUM',
      });

      return organizations;
    },
  },

  Mutation: {
    /**
     * Update organization details
     * Only CLINIC_ADMIN can update their own organization
     */
    updateOrganization: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: UpdateOrganizationInput },
      context: GuardContext
    ) => {
      const user = requireAdmin(context);

      // Ensure user is updating their own organization
      if (user.organization_id !== id) {
        throw AuthorizationError.organizationAccess();
      }

      // Validate input with Zod (runtime validation)
      const validatedInput = UpdateOrganizationSchema.parse(input) as UpdateOrganizationInput;

      const organization = await organizationRepository.update(
        id,
        validatedInput,
        user.id
      );

      // Log update
      await AuditLogger.logUpdate(
        user,
        ResourceType.ORGANIZATION,
        id,
        { updatedFields: Object.keys(validatedInput) }
      );

      return organization;
    },

    /**
     * Accept HIPAA agreement
     * Required before organization can use the system
     */
    acceptHipaaAgreement: async (
      _parent: ResolverParent,
      { organizationId }: { organizationId: string },
      context: GuardContext
    ) => {
      const user = requireAdmin(context);

      // Validate input with Zod (runtime validation)
      const validatedInput = AcceptHipaaAgreementSchema.parse({ organizationId });

      // Ensure user is accepting for their own organization
      if (user.organization_id !== validatedInput.organizationId) {
        throw AuthorizationError.organizationAccess();
      }

      const organization = await organizationRepository.acceptHipaaAgreement(
        validatedInput.organizationId,
        user.id
      );

      // Log HIPAA acceptance (HIGH importance)
      await AuditLogger.log({
        user,
        action: 'HIPAA_AGREEMENT_ACCEPTED',
        resourceType: ResourceType.ORGANIZATION,
        resourceId: validatedInput.organizationId,
        containsPHI: false,
        riskLevel: 'HIGH',
        details: {
          acceptedBy: user.id,
          acceptedAt: new Date().toISOString(),
        },
      });

      return organization;
    },
  },
};
