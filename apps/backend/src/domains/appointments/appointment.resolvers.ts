/**
 * Appointment Resolvers
 *
 * GraphQL resolvers for the appointments domain.
 * Handles scheduling, filtering, cancellation, and status updates.
 */

import { appointmentRepository } from './appointment.repository';
import { CreateAppointmentInput, UpdateAppointmentInput, AppointmentStatus } from './appointment.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { FieldResolvers } from '../shared/field-resolver-helpers';
import { createEnumResolver } from '../shared/enum-resolver';
import {
  CreateAppointmentSchema,
  UpdateAppointmentSchema,
  CancelAppointmentSchema,
} from '@physio-ai/utils';

type ResolverParent = Record<string, never>;

export interface AppointmentQueryFilters {
  patientId?: string;
  clinicianId?: string;
  status?: AppointmentStatus;
}

export const appointmentResolvers = {
  Query: {
    /**
     * Get single appointment by ID
     */
    appointment: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      const user = requireAuth(context);
      const orgId = getOrganizationId(context);

      const appointment = await appointmentRepository.findById(id, orgId);

      if (appointment) {
        await AuditLogger.logAccess(user, ResourceType.APPOINTMENT, id, AuditAction.VIEW);
      }

      return appointment;
    },

    /**
     * Get filtered list of appointments
     */
    appointments: async (
      _parent: ResolverParent,
      filters: AppointmentQueryFilters,
      context: GuardContext
    ) => {
      const user = requireAuth(context);
      const orgId = getOrganizationId(context);

      const appointments = await appointmentRepository.findByFilters(orgId, filters);

      await AuditLogger.logList(
        user,
        ResourceType.APPOINTMENT,
        AuditAction.LIST,
        { filters, count: appointments.length }
      );

      return appointments;
    },

    /**
     * Get appointments for the current user (patients only)
     */
    myAppointments: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      const user = requireAuth(context);
      const orgId = getOrganizationId(context);

      // Patients see their own appointments
      if (user.role === 'PATIENT') {
        const appointments = await appointmentRepository.findByPatient(user.id, orgId);

        await AuditLogger.logList(
          user,
          ResourceType.APPOINTMENT,
          AuditAction.LIST,
          { listType: 'myAppointments', patientId: user.id, count: appointments.length }
        );

        return appointments;
      }

      // Staff see appointments they're assigned to as clinician
      const appointments = await appointmentRepository.findByClinician(user.id, orgId);

      await AuditLogger.logList(
        user,
        ResourceType.APPOINTMENT,
        AuditAction.LIST,
        { listType: 'myAppointments', clinicianId: user.id, count: appointments.length }
      );

      return appointments;
    },

    /**
     * Get upcoming appointments (scheduled or confirmed, in the future)
     */
    upcomingAppointments: async (
      _parent: ResolverParent,
      { clinicianId }: { clinicianId?: string },
      context: GuardContext
    ) => {
      const user = requireAuth(context);
      const orgId = getOrganizationId(context);

      const appointments = await appointmentRepository.findUpcoming(clinicianId, orgId);

      await AuditLogger.logList(
        user,
        ResourceType.APPOINTMENT,
        AuditAction.LIST,
        { listType: 'upcoming', clinicianId, count: appointments.length }
      );

      return appointments;
    },
  },

  Mutation: {
    /**
     * Create a new appointment
     * Staff only
     */
    createAppointment: async (
      _parent: ResolverParent,
      { input }: { input: CreateAppointmentInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);

      // Validate input with Zod (runtime validation)
      const validatedInput = CreateAppointmentSchema.parse(input) as CreateAppointmentInput;

      // Use the context user as the clinician (or could be from input if needed)
      const appointment = await appointmentRepository.create(
        validatedInput,
        orgId,
        user.id, // clinician creating the appointment
        user.id  // created_by
      );

      await AuditLogger.logCreate(
        user,
        ResourceType.APPOINTMENT,
        appointment.id,
        { patientId: validatedInput.patientId, appointmentType: validatedInput.appointmentType }
      );

      return appointment;
    },

    /**
     * Update an existing appointment
     * Staff only
     */
    updateAppointment: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: UpdateAppointmentInput },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);

      // Validate input with Zod (runtime validation)
      const validatedInput = UpdateAppointmentSchema.parse(input) as UpdateAppointmentInput;

      // Verify appointment exists and belongs to org
      await appointmentRepository.findByIdOrFail(id, orgId);

      const appointment = await appointmentRepository.update(id, validatedInput, orgId, user.id);

      await AuditLogger.logUpdate(
        user,
        ResourceType.APPOINTMENT,
        id,
        { updatedFields: Object.keys(validatedInput) }
      );

      return appointment;
    },

    /**
     * Cancel an appointment
     * Staff only
     */
    cancelAppointment: async (
      _parent: ResolverParent,
      { id, reason }: { id: string; reason: string },
      context: GuardContext
    ) => {
      const user = requireStaff(context);
      const orgId = getOrganizationId(context);

      // Validate input with Zod (runtime validation)
      const validatedInput = CancelAppointmentSchema.parse({ id, reason });

      // Verify appointment exists and belongs to org
      await appointmentRepository.findByIdOrFail(validatedInput.id, orgId);

      const appointment = await appointmentRepository.cancel(
        validatedInput.id,
        validatedInput.reason,
        orgId,
        user.id
      );

      await AuditLogger.logUpdate(
        user,
        ResourceType.APPOINTMENT,
        validatedInput.id,
        { action: 'cancelled', reason: validatedInput.reason }
      );

      return appointment;
    },
  },

  /**
   * Field resolvers for nested relationships
   */
  Appointment: {
    /**
     * Convert database status (lowercase) to GraphQL enum (uppercase)
     * Uses global enum resolver helper for consistent conversion
     */
    status: createEnumResolver(),

    organization: FieldResolvers.organization('organizationId'),
    patient: FieldResolvers.patient('patientId'),
    clinician: FieldResolvers.user('clinicianId'),
    encounter: FieldResolvers.encounter('encounterId'),
    // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
    // ROM sessions will be accessible via encounter -> observations
  },
};
