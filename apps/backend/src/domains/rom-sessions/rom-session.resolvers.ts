/**
 * ROM Session Resolvers
 *
 * GraphQL resolvers for ROM assessment sessions.
 * Implements queries, mutations, and field resolvers with auth guards and audit logging.
 */

import { romSessionRepository } from './rom-session.repository';
import { CreateROMSessionInput, UpdateROMSessionInput } from './rom-session.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { FieldResolvers } from '../shared/field-resolver-helpers';
import { NotFoundError } from '@physio-ai/utils';
// NOTE: ROM schemas removed (Migration 006) - ROM uses Observations now

type ResolverParent = unknown;

/**
 * Query resolvers
 */
export const romSessionQueries = {
  /**
   * Get single ROM session by ID
   */
  romSession: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    const session = await romSessionRepository.findById(id, orgId);

    if (!session) {
      throw new NotFoundError('ROM Session', id);
    }

    // Audit logging for PHI access
    if (context.user) {
      await AuditLogger.logAccess(
        context.user,
        ResourceType.ROM_SESSION,
        id,
        AuditAction.ROM_SESSION_ACCESSED
      );
    }

    return session;
  },

  /**
   * List ROM sessions with optional filters
   */
  romSessions: async (
    _parent: ResolverParent,
    { patientId, clinicianId }: { patientId?: string; clinicianId?: string },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    // Filter by patient
    if (patientId) {
      return romSessionRepository.findByPatient(patientId, orgId);
    }

    // Filter by clinician
    if (clinicianId) {
      return romSessionRepository.findByClinician(clinicianId, orgId);
    }

    // No filter - return all sessions in organization (staff only)
    requireStaff(context);
    return romSessionRepository.findByOrganization(orgId);
  },
};

/**
 * Mutation resolvers
 */
export const romSessionMutations = {
  /**
   * Create new ROM session
   */
  createROMSession: async (
    _parent: ResolverParent,
    { input }: { input: CreateROMSessionInput },
    context: GuardContext
  ) => {
    requireStaff(context); // Only clinicians/admins can create ROM sessions
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // NOTE: Schema validation disabled (Migration 006) - ROM uses Observations now
    // This resolver is deprecated and not registered
    const validatedInput = input;

    const session = await romSessionRepository.create(validatedInput, orgId, userId);

    // Audit logging
    if (context.user) {
      await AuditLogger.logCreate(
        context.user,
        ResourceType.ROM_SESSION,
        session.id,
        {
          patientId: validatedInput.patientId,
          jointType: validatedInput.jointType,
          caseId: validatedInput.caseId,
        }
      );
    }

    return session;
  },

  /**
   * Update existing ROM session
   */
  updateROMSession: async (
    _parent: ResolverParent,
    { id, input }: { id: string; input: UpdateROMSessionInput },
    context: GuardContext
  ) => {
    requireStaff(context); // Only clinicians/admins can update ROM sessions
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // NOTE: Schema validation disabled (Migration 006) - ROM uses Observations now
    // This resolver is deprecated and not registered
    const validatedInput = input;

    const session = await romSessionRepository.update(id, validatedInput, orgId, userId);

    // Audit logging
    if (context.user) {
      await AuditLogger.logUpdate(
        context.user,
        ResourceType.ROM_SESSION,
        id,
        { updatedFields: Object.keys(input) }
      );
    }

    return session;
  },
};

/**
 * Field resolvers
 */
export const romSessionFieldResolvers = {
  ROMSession: {
    patient: FieldResolvers.generic('patientId', 'patients'),
    clinician: FieldResolvers.generic('clinicianId', 'users'),
    case: FieldResolvers.generic('caseId', 'cases'),
  },
};

/**
 * Combined resolvers export
 */
export const romSessionResolvers = {
  Query: romSessionQueries,
  Mutation: romSessionMutations,
  ...romSessionFieldResolvers,
};
