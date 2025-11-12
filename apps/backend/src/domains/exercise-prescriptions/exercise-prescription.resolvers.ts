/**
 * Exercise Prescription Resolvers
 *
 * GraphQL resolvers for exercise prescriptions and prescribed exercises.
 */

import {
  exercisePrescriptionRepository,
  prescribedExerciseRepository,
} from './exercise-prescription.repository';
import {
  CreateExercisePrescriptionInput,
  UpdateExercisePrescriptionInput,
  PrescriptionStatus,
  AddPrescribedExerciseInput,
  UpdatePrescribedExerciseInput,
} from './exercise-prescription.types';
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType } from '../shared/audit-logger';
import {
  NotFoundError,
  AuthorizationError,
  CreateExercisePrescriptionSchema,
  UpdateExercisePrescriptionSchema,
  AddPrescribedExerciseSchema,
  UpdatePrescribedExerciseSchema,
} from '@physio-ai/utils';
import { FieldResolvers, createRelatedResolver } from '../shared/field-resolver-helpers';
import { query } from '../../database/db';

/**
 * Common resolver types
 */
type ResolverParent = unknown;
type ResolverArgs = Record<string, unknown>;

/**
 * Query Resolvers
 */
export const exercisePrescriptionQueries = {
  exercisePrescription: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    const prescription = await exercisePrescriptionRepository.findById(id, orgId);

    if (!prescription) {
      throw new NotFoundError('Exercise Prescription', id);
    }

    if (context.user) {
      await AuditLogger.logAccess(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id,
        'VIEW',
        { prescriptionName: prescription.name }
      );
    }

    return prescription;
  },

  exercisePrescriptions: async (
    _parent: ResolverParent,
    {
      patientId,
      status,
    }: { patientId?: string; status?: PrescriptionStatus },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    if (patientId) {
      return exercisePrescriptionRepository.findByPatient(
        patientId,
        orgId,
        status
      );
    }

    if (status) {
      return exercisePrescriptionRepository.findByStatus(status, orgId);
    }

    return exercisePrescriptionRepository.findByOrganization(orgId);
  },

  myExercisePrescriptions: async (
    _parent: ResolverParent,
    _args: ResolverArgs,
    context: GuardContext
  ) => {
    requireAuth(context);

    if (context.user?.role !== 'PATIENT') {
      throw new AuthorizationError('Only patients can access this query');
    }

    const userId = getUserId(context);
    const orgId = getOrganizationId(context);

    // Get patient record
    const patientResult = await query(
      'SELECT id FROM patients WHERE user_id = $1',
      [userId]
    );

    const patientId = patientResult.rows[0]?.id;
    if (!patientId) {
      return [];
    }

    return exercisePrescriptionRepository.findByPatient(
      patientId,
      orgId,
      PrescriptionStatus.ACTIVE
    );
  },

  prescribedExercise: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    const prescribedExercise =
      await prescribedExerciseRepository.findByIdWithOrgCheck(id, orgId);

    if (!prescribedExercise) {
      throw new NotFoundError('Prescribed Exercise', id);
    }

    return prescribedExercise;
  },

  prescribedExercises: async (
    _parent: ResolverParent,
    { prescriptionId }: { prescriptionId: string },
    context: GuardContext
  ) => {
    requireAuth(context);
    const orgId = getOrganizationId(context);

    // Verify prescription access
    const prescription = await exercisePrescriptionRepository.findById(
      prescriptionId,
      orgId
    );
    if (!prescription) {
      throw new NotFoundError('Exercise Prescription', prescriptionId);
    }

    return prescribedExerciseRepository.findByPrescription(prescriptionId);
  },
};

/**
 * Mutation Resolvers
 */
export const exercisePrescriptionMutations = {
  createExercisePrescription: async (
    _parent: ResolverParent,
    { input }: { input: CreateExercisePrescriptionInput },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // Validate input with Zod (runtime validation)
    const validatedInput = CreateExercisePrescriptionSchema.parse(input);

    const prescription = await exercisePrescriptionRepository.create(
      validatedInput,
      orgId,
      userId, // prescribedBy
      userId  // createdBy
    );

    if (context.user) {
      await AuditLogger.logCreate(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        prescription.id,
        {
          patientId: input.patientId,
          prescriptionName: validatedInput.name,
        }
      );
    }

    return prescription;
  },

  updateExercisePrescription: async (
    _parent: ResolverParent,
    { id, input }: { id: string; input: UpdateExercisePrescriptionInput },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // Validate input with Zod (runtime validation)
    const validatedInput = UpdateExercisePrescriptionSchema.parse(input) as UpdateExercisePrescriptionInput;

    const prescription = await exercisePrescriptionRepository.update(
      id,
      validatedInput,
      orgId,
      userId
    );

    if (context.user) {
      await AuditLogger.logUpdate(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id,
        input
      );
    }

    return prescription;
  },

  cancelExercisePrescription: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);

    const prescription = await exercisePrescriptionRepository.cancel(id, orgId);

    if (context.user) {
      await AuditLogger.logUpdate(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id,
        { status: 'cancelled' }
      );
    }

    return prescription;
  },

  completeExercisePrescription: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);

    const prescription = await exercisePrescriptionRepository.complete(
      id,
      orgId
    );

    if (context.user) {
      await AuditLogger.logUpdate(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id,
        { status: 'completed' }
      );
    }

    return prescription;
  },

  deleteExercisePrescription: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);

    await exercisePrescriptionRepository.delete(id, orgId);

    if (context.user) {
      await AuditLogger.logDelete(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id
      );
    }

    return true;
  },

  addPrescribedExercise: async (
    _parent: ResolverParent,
    { input }: { input: AddPrescribedExerciseInput },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // Validate input with Zod (runtime validation)
    const validatedInput = AddPrescribedExerciseSchema.parse(input) as AddPrescribedExerciseInput;

    // Verify prescription access
    const prescription = await exercisePrescriptionRepository.findById(
      validatedInput.prescriptionId,
      orgId
    );
    if (!prescription) {
      throw new NotFoundError('Exercise Prescription', validatedInput.prescriptionId);
    }

    const prescribedExercise = await prescribedExerciseRepository.create(
      validatedInput,
      userId
    );

    if (context.user) {
      await AuditLogger.logCreate(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        prescribedExercise.id,
        {
          prescriptionId: input.prescriptionId,
          exerciseId: input.exerciseId,
        }
      );
    }

    return prescribedExercise;
  },

  updatePrescribedExercise: async (
    _parent: ResolverParent,
    { id, input }: { id: string; input: UpdatePrescribedExerciseInput },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);
    const userId = getUserId(context);

    // Validate input with Zod (runtime validation)
    const validatedInput = UpdatePrescribedExerciseSchema.parse(input) as UpdatePrescribedExerciseInput;

    const prescribedExercise = await prescribedExerciseRepository.update(
      id,
      validatedInput,
      userId,
      orgId
    );

    if (context.user) {
      await AuditLogger.logUpdate(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id,
        input
      );
    }

    return prescribedExercise;
  },

  removePrescribedExercise: async (
    _parent: ResolverParent,
    { id }: { id: string },
    context: GuardContext
  ) => {
    requireStaff(context);
    const orgId = getOrganizationId(context);

    await prescribedExerciseRepository.delete(id, orgId);

    if (context.user) {
      await AuditLogger.logDelete(
        context.user,
        ResourceType.EXERCISE_PRESCRIPTION,
        id
      );
    }

    return true;
  },
};

/**
 * Field Resolvers
 */
export const exercisePrescriptionFieldResolvers = {
  ExercisePrescription: {
    patient: FieldResolvers.patient(),
    clinician: FieldResolvers.user('clinicianId'),
    case: FieldResolvers.case(),
    prescribedExercises: createRelatedResolver(
      'id',
      (prescriptionId: string) =>
        prescribedExerciseRepository.findByPrescription(prescriptionId)
    ),
    /**
     * Custom resolver for status to ensure uppercase enum serialization
     * GraphQL enum expects uppercase keys (ACTIVE), but TypeScript enum values are lowercase
     */
    status: (parent: any) => {
      if (typeof parent.status === 'string') {
        // Convert lowercase value to uppercase key for GraphQL enum
        return parent.status.toUpperCase();
      }
      return parent.status;
    },
  },

  PrescribedExercise: {
    prescription: FieldResolvers.exercisePrescription(),
    exercise: FieldResolvers.exercise(),
    /**
     * Custom resolver for intensity to ensure uppercase enum serialization
     */
    intensity: (parent: any) => {
      if (parent.intensity && typeof parent.intensity === 'string') {
        // Convert lowercase value to uppercase key for GraphQL enum
        return parent.intensity.toUpperCase();
      }
      return parent.intensity;
    },
  },
};

/**
 * Combined resolvers for integration
 */
export const exercisePrescriptionResolvers = {
  Query: exercisePrescriptionQueries,
  Mutation: exercisePrescriptionMutations,
  ...exercisePrescriptionFieldResolvers,
};
