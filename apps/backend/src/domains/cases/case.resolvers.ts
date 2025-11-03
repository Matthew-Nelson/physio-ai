/**
 * Case Resolvers
 *
 * GraphQL resolvers for the cases domain.
 * Handles case CRUD, status management, and relationship resolution.
 */

import { caseRepository } from './case.repository';
import { CreateCaseInput, UpdateCaseInput, CaseStatus } from './case.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { FieldResolvers } from '../shared/field-resolver-helpers';

type ResolverParent = Record<string, never>;

export const caseResolvers = {
  Case: {
    /**
     * Resolve patient for case
     */
    patient: FieldResolvers.patient(),

    /**
     * Resolve organization for case
     */
    organization: FieldResolvers.organization(),

    /**
     * Resolve assigned clinician
     */
    assignedClinician: FieldResolvers.user('assignedClinicianId'),

    /**
     * Resolve related appointments (stub - will be implemented when relationship is needed)
     */
    appointments: async () => {
      // TODO: Implement when needed
      return [];
    },

    /**
     * Resolve related ROM sessions (stub - will be implemented when ROM domain is migrated)
     */
    romSessions: async () => {
      // TODO: Implement when ROM Sessions domain is migrated
      return [];
    },

    /**
     * Resolve exercise prescriptions (stub - will be implemented when Exercises domain is migrated)
     */
    exercisePrescriptions: async () => {
      // TODO: Implement when Exercise Prescriptions domain is migrated
      return [];
    },
  },

  Query: {
    /**
     * Get single case by ID
     */
    case: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const caseRecord = await caseRepository.findByIdOrFail(id, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.CASE, id, AuditAction.VIEW);
      }

      return caseRecord;
    },

    /**
     * Get all cases for organization
     * Staff only
     */
    cases: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const cases = await caseRepository.findByOrganization(orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.CASE, 'LIST', AuditAction.LIST);
      }

      return cases;
    },

    /**
     * Get cases for a specific patient
     */
    patientCases: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const cases = await caseRepository.findByPatient(patientId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(
          user,
          ResourceType.CASE,
          'PATIENT_CASES',
          AuditAction.LIST,
          { patientId }
        );
      }

      return cases;
    },

    /**
     * Get cases assigned to current clinician
     * Clinicians only
     */
    myCases: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const cases = await caseRepository.findByClinician(userId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.CASE, 'MY_CASES', AuditAction.LIST);
      }

      return cases;
    },

    /**
     * Get all active cases
     * Staff only
     */
    activeCases: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const cases = await caseRepository.findByStatus(CaseStatus.ACTIVE, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.CASE, 'ACTIVE_CASES', AuditAction.LIST);
      }

      return cases;
    },
  },

  Mutation: {
    /**
     * Create new case
     * Staff only
     */
    createCase: async (
      _parent: ResolverParent,
      { input }: { input: CreateCaseInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const caseRecord = await caseRepository.create(input, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.CASE,
          caseRecord.id,
          { patientId: input.patientId, diagnosis: input.diagnosis }
        );
      }

      return caseRecord;
    },

    /**
     * Update existing case
     * Staff only
     */
    updateCase: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: UpdateCaseInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const caseRecord = await caseRepository.update(id, input, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.CASE,
          id,
          { updatedFields: Object.keys(input) }
        );
      }

      return caseRecord;
    },

    /**
     * Close a case
     * Staff only
     */
    closeCase: async (
      _parent: ResolverParent,
      {
        id,
        dischargeSummary,
        outcomeStatus,
      }: { id: string; dischargeSummary?: string; outcomeStatus?: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      const caseRecord = await caseRepository.close(
        id,
        orgId,
        userId,
        dischargeSummary,
        outcomeStatus
      );

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(user, ResourceType.CASE, id, {
          action: 'closed',
          outcomeStatus,
        });
      }

      return caseRecord;
    },
  },
};
