/**
 * Exercise Resolvers
 *
 * GraphQL resolvers for the exercises domain.
 * Handles exercise library management with shared and organization-specific exercises.
 */

import { exerciseRepository } from './exercise.repository';
import { CreateExerciseInput, UpdateExerciseInput, ExerciseCategory, Exercise } from './exercise.types';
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
  NotFoundError,
  CreateExerciseSchema,
  UpdateExerciseSchema,
  DeleteExerciseSchema,
} from '@physio-ai/utils';

type ResolverParent = Record<string, never>;

export const exerciseResolvers = {
  Exercise: {
    /**
     * Resolve organization for exercise (if not shared)
     */
    organization: FieldResolvers.organization(),

    /**
     * Custom resolver for category to ensure uppercase enum serialization
     * GraphQL enum expects uppercase keys (STRENGTH), but TypeScript enum values are lowercase
     */
    category: (parent: Exercise) => {
      if (typeof parent.category === 'string') {
        // Convert lowercase value to uppercase key for GraphQL enum
        return parent.category.toUpperCase();
      }
      return parent.category;
    },

    /**
     * Custom resolver for difficultyLevel to ensure uppercase enum serialization
     */
    difficultyLevel: (parent: Exercise) => {
      if (parent.difficultyLevel && typeof parent.difficultyLevel === 'string') {
        // Convert lowercase value to uppercase key for GraphQL enum
        return parent.difficultyLevel.toUpperCase();
      }
      return parent.difficultyLevel;
    },
  },

  Query: {
    /**
     * Get single exercise by ID
     */
    exercise: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const exercise = await exerciseRepository.findByIdForOrganization(id, orgId);

      if (!exercise) {
        throw new NotFoundError('Exercise', id);
      }

      // Audit log
      if (user) {
        await AuditLogger.logAccess(user, ResourceType.EXERCISE, id, AuditAction.VIEW);
      }

      return exercise;
    },

    /**
     * Get all exercises available to organization (shared + organization-specific)
     */
    exercises: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const exercises = await exerciseRepository.findAvailableForOrganization(orgId);

      // Audit log - list operation has no specific resourceId
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.EXERCISE,
          AuditAction.LIST,
          { listType: 'available', count: exercises.length }
        );
      }

      return exercises;
    },

    /**
     * Get shared exercises only
     */
    sharedExercises: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: GuardContext
    ) => {
      requireAuth(context);
      const user = context.user;

      const exercises = await exerciseRepository.findShared();

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.EXERCISE,
          AuditAction.LIST,
          { listType: 'shared', count: exercises.length }
        );
      }

      return exercises;
    },

    /**
     * Get exercises by category
     */
    exercisesByCategory: async (
      _parent: ResolverParent,
      { category }: { category: ExerciseCategory },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const exercises = await exerciseRepository.findByCategory(category, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.EXERCISE,
          AuditAction.LIST,
          { listType: 'byCategory', category, count: exercises.length }
        );
      }

      return exercises;
    },

    /**
     * Get exercises by body part
     */
    exercisesByBodyPart: async (
      _parent: ResolverParent,
      { bodyPart }: { bodyPart: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const exercises = await exerciseRepository.findByBodyPart(bodyPart, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.EXERCISE,
          AuditAction.LIST,
          { listType: 'byBodyPart', bodyPart, count: exercises.length }
        );
      }

      return exercises;
    },

    /**
     * Search exercises by name
     */
    searchExercises: async (
      _parent: ResolverParent,
      { searchTerm }: { searchTerm: string },
      context: GuardContext
    ) => {
      requireAuth(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      const exercises = await exerciseRepository.searchByName(searchTerm, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logList(
          user,
          ResourceType.EXERCISE,
          AuditAction.SEARCH,
          { listType: 'search', searchTerm, count: exercises.length }
        );
      }

      return exercises;
    },
  },

  Mutation: {
    /**
     * Create new exercise
     * Staff only
     */
    createExercise: async (
      _parent: ResolverParent,
      { input }: { input: CreateExerciseInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      // Validate input with Zod (runtime validation)
      const validatedInput = CreateExerciseSchema.parse(input) as CreateExerciseInput;

      // If isShared is true, organizationId should be null
      const exerciseOrgId = validatedInput.isShared ? null : orgId;

      const exercise = await exerciseRepository.create(validatedInput, exerciseOrgId, userId);

      // Audit log
      if (user) {
        await AuditLogger.logCreate(
          user,
          ResourceType.EXERCISE,
          exercise.id,
          { name: validatedInput.name, category: validatedInput.category, isShared: validatedInput.isShared }
        );
      }

      return exercise;
    },

    /**
     * Update existing exercise
     * Staff only - can only update organization-specific exercises
     */
    updateExercise: async (
      _parent: ResolverParent,
      { id, input }: { id: string; input: UpdateExerciseInput },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      // Validate input with Zod (runtime validation)
      const validatedInput = UpdateExerciseSchema.parse(input) as UpdateExerciseInput;

      const exercise = await exerciseRepository.update(id, validatedInput, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(
          user,
          ResourceType.EXERCISE,
          id,
          { updatedFields: Object.keys(input) }
        );
      }

      return exercise;
    },

    /**
     * Delete exercise
     * Staff only - can only delete organization-specific exercises
     */
    deleteExercise: async (
      _parent: ResolverParent,
      { id }: { id: string },
      context: GuardContext
    ) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const user = context.user;

      // Validate input with Zod (runtime validation)
      const validatedInput = DeleteExerciseSchema.parse({ id });

      await exerciseRepository.delete(validatedInput.id, orgId);

      // Audit log
      if (user) {
        await AuditLogger.logUpdate(user, ResourceType.EXERCISE, validatedInput.id, { action: 'deleted' });
      }

      return true;
    },
  },
};
