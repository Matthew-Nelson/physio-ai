/**
 * Medication Resolvers
 *
 * GraphQL resolvers for the medications domain.
 * Handles medication CRUD, status management, and relationship resolution.
 */

import { medicationRepository } from './medication.repository';
import {
  CreateMedicationInput,
  UpdateMedicationInput,
  StopMedicationInput,
  MedicationStatus,
} from './medication.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import {
  CreateMedicationSchema,
  UpdateMedicationSchema,
} from '@physio-ai/utils';
import { FieldResolvers } from '../shared/field-resolver-helpers';

type ResolverParent = Record<string, never>;

export const medicationResolvers = {
  Medication: {
    /**
     * Resolve patient for medication
     */
    patient: FieldResolvers.patient(),

    /**
     * Resolve organization for medication
     */
    organization: FieldResolvers.organization(),

    /**
     * Resolve user who recorded this medication
     */
    recordedByUser: FieldResolvers.user('recordedBy'),
  },

  Query: {
    /**
     * Get single medication by ID
     */
    medication: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const medication = await medicationRepository.findByIdOrFail(id, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logAccess(
          user,
          ResourceType.MEDICATION,
          id,
          AuditAction.VIEW,
          { resourceType: 'MEDICATION' }
        );
      }

      return medication;
    },

    /**
     * Get all medications for a patient
     * Staff only
     */
    medications: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const medications = await medicationRepository.findByPatient(patientId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.log({
          user,
          action: AuditAction.LIST,
          resourceType: ResourceType.MEDICATION,
          resourceId: undefined, // LIST actions don't have a single resource ID
          details: { patientId },
        });
      }

      return medications;
    },

    /**
     * Get active medications for a patient (CRITICAL for medication reconciliation)
     * Staff only
     */
    activeMedications: async (
      _parent: ResolverParent,
      { patientId }: { patientId: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const medications = await medicationRepository.findActive(patientId, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.MEDICATION,
          AuditAction.LIST,
          { listType: 'activeMedications', patientId, count: medications.length }
        );
      }

      return medications;
    },
  },

  Mutation: {
    /**
     * Create new medication
     * Staff only - only staff can manage patient medications
     */
    createMedication: async (
      _parent: ResolverParent,
      { input }: { input: CreateMedicationInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod
      const validatedInput = CreateMedicationSchema.parse(input) as CreateMedicationInput;

      const medication = await medicationRepository.create(validatedInput, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(user, ResourceType.MEDICATION, medication.id, {
          resourceType: 'MEDICATION',
          patientId: input.patientId,
          medication: input.textDescription,
        });
      }

      return medication;
    },

    /**
     * Update existing medication
     * Staff only
     */
    updateMedication: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: UpdateMedicationInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod (include id in validation)
      const validated = UpdateMedicationSchema.parse({ id, ...input });
      const validatedInput = validated as UpdateMedicationInput;

      const medication = await medicationRepository.updateMedication(id, validatedInput, orgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(user, ResourceType.MEDICATION, id, {
          resourceType: 'MEDICATION',
          updatedFields: Object.keys(input),
        });
      }

      return medication;
    },

    /**
     * Stop a medication (set status='stopped', effectiveEndDate=today)
     * Staff only
     */
    stopMedication: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input?: StopMedicationInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      // Use provided end date or today
      const effectiveEndDate =
        input?.effectiveEndDate || new Date().toISOString().split('T')[0];

      const medication = await medicationRepository.updateStatus(
        id,
        MedicationStatus.STOPPED,
        effectiveEndDate,
        orgId
      );

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(user, ResourceType.MEDICATION, id, {
          resourceType: 'MEDICATION',
          action: 'stopped',
          effectiveEndDate,
        });
      }

      return medication;
    },
  },
};
