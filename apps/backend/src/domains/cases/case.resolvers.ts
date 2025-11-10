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
import {
  CreateCaseSchema,
  UpdateCaseSchema,
  CloseCaseSchema,
} from '@physio-ai/utils';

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

    // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    /**
     * Resolve related ROM sessions (stub - will be implemented when ROM domain is migrated)
     */
    // romSessions: async () => {
    //   // TODO: Implement when ROM Sessions domain is migrated
    //   return [];
    // },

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

      // Audit log - list operation has no specific resourceId
      if (user) {
        await AuditLogger.logAccess(
          user,
          ResourceType.CASE,
          null as any, // No specific resource for list operations
          AuditAction.LIST
        );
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

      // Validate input with Zod (runtime validation)
      const validatedInput = CreateCaseSchema.parse(input) as CreateCaseInput;

      const caseRecord = await caseRepository.create(validatedInput, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.CASE,
          caseRecord.id,
          { patientId: validatedInput.patientId, diagnosis: validatedInput.diagnosis }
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

      // Validate input with Zod (runtime validation)
      const validatedInput = UpdateCaseSchema.parse(input) as UpdateCaseInput;

      const caseRecord = await caseRepository.update(id, validatedInput, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.CASE,
          id,
          { updatedFields: Object.keys(validatedInput) }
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

      // Validate input with Zod (runtime validation)
      const validatedInput = CloseCaseSchema.parse({ id, dischargeSummary, outcomeStatus });

      const caseRecord = await caseRepository.close(
        validatedInput.id,
        orgId,
        userId,
        validatedInput.dischargeSummary,
        validatedInput.outcomeStatus
      );

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(user, ResourceType.CASE, validatedInput.id, {
          action: 'closed',
          outcomeStatus: validatedInput.outcomeStatus,
        });
      }

      return caseRecord;
    },
  },
};
