/**
 * Location Resolvers
 *
 * GraphQL resolvers for locations (clinic facilities).
 * Handles queries and mutations with auth guards and audit logging.
 */

import { locationRepository } from './location.repository';
import {
  requireAuth,
  requireStaff,
  GuardContext,
  getOrganizationId,
  getUserId,
} from '../shared/organization-guard';
import { AuditLogger, AuditAction, ResourceType } from '../shared/audit-logger';
import { Location } from './location.types';

type ResolverParent = Record<string, never>;

export const locationResolvers = {
  Query: {
    /**
     * Get location by ID
     */
    location: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ): Promise<Location | null> => {
      requireStaff(context);
      const organizationId = getOrganizationId(context);

      const location = await locationRepository.findById(id, organizationId);

      if (location && context.user) {
        await AuditLogger.logAccess(
          context.user,
          'location' as ResourceType,
          id,
          'VIEW_LOCATION' as AuditAction,
          { organizationId }
        );
      }

      return location;
    },

    /**
     * List all locations for organization
     */
    locations: async (
      _parent: ResolverParent,
      { limit }: { limit?: number },
      context: GuardContext
    ): Promise<Location[]> => {
      requireStaff(context);
      const organizationId = getOrganizationId(context);

      const locations = await locationRepository.findAll(organizationId, limit);

      if (context.user) {
        await AuditLogger.logList(
          context.user,
          'location' as ResourceType,
          'LIST_LOCATIONS' as AuditAction,
          { listType: 'allLocations', organizationId, count: locations.length, limit }
        );
      }

      return locations;
    },

    /**
     * Get primary location for organization
     */
    primaryLocation: async (
      _parent: ResolverParent,
      _args: unknown,
      context: GuardContext
    ): Promise<Location | null> => {
      requireAuth(context);
      const organizationId = getOrganizationId(context);

      const location = await locationRepository.findPrimaryLocation(organizationId);

      if (location && context.user) {
        await AuditLogger.logAccess(
          context.user,
          'location' as ResourceType,
          location.id,
          'VIEW_PRIMARY_LOCATION' as AuditAction,
          { organizationId }
        );
      }

      return location;
    },
  },

  Mutation: {
    /**
     * Create new location
     */
    createLocation: async (
      _parent: ResolverParent,
      { input }: { input: any },
      context: GuardContext
    ): Promise<Location> => {
      requireStaff(context); // CLINIC_ADMIN only in production
      const organizationId = getOrganizationId(context);
      const userId = getUserId(context);

      const location = await locationRepository.create(
        {
          ...input,
          organizationId,
          status: input.status || 'active',
        },
        organizationId,
        userId
      );

      if (context.user) {
        await AuditLogger.logCreate(
          context.user,
          'location' as ResourceType,
          location.id,
          { name: input.name }
        );
      }

      return location;
    },

    /**
     * Update location
     */
    updateLocation: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: any },
      context: GuardContext
    ): Promise<Location> => {
      requireStaff(context);
      const organizationId = getOrganizationId(context);
      const userId = getUserId(context);

      const location = await locationRepository.updateLocation(id, input, organizationId, userId);

      if (!location) {
        throw new Error('Location not found');
      }

      if (context.user) {
        await AuditLogger.logUpdate(
          context.user,
          'location' as ResourceType,
          id,
          { changes: input }
        );
      }

      return location;
    },

    /**
     * Delete location
     */
    deleteLocation: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ): Promise<boolean> => {
      requireStaff(context);
      const organizationId = getOrganizationId(context);

      const deleted = await locationRepository.delete(id, organizationId);

      if (deleted && context.user) {
        await AuditLogger.logDelete(
          context.user,
          'location' as ResourceType,
          id
        );
      }

      return deleted;
    },
  },
};
