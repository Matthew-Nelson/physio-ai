/**
 * Case Validation Schemas
 *
 * Zod schemas for case (episode of care) related inputs.
 * Aligned with Migration 001 database schema and GraphQL schema.
 * These provide runtime validation for case management and insurance tracking.
 */

import { z } from 'zod';
import { uuid, date, nonEmptyString, nonNegativeInt } from '../validators/common.js';

/**
 * Enum for case status
 * Matches GraphQL CaseStatus enum (UPPERCASE)
 * Note: Backend repository handles conversion to/from DB format (lowercase, hyphenated)
 */
export const CaseStatusEnum = z.enum(['ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED']);

/**
 * Schema for createCase mutation
 * Aligned with GraphQL CreateCaseInput and Migration 001 schema
 */
export const CreateCaseSchema = z.object({
  // Required fields
  patientId: uuid,
  caseName: nonEmptyString('Case name', 255), // Required in DB/GraphQL
  startDate: date,

  // Optional clinical fields
  chiefComplaint: z.string().trim().max(2000).optional(),
  diagnosis: z.string().trim().max(2000).optional(), // Optional in new schema

  // Insurance (links to coverage table)
  primaryCoverageId: uuid.optional(),

  // Authorization
  authorizationNumber: z.string().trim().max(100).optional(),
  authorizedVisits: nonNegativeInt('Authorized visits').optional(),
  authorizationExpiryDate: date.optional(),

  // Clinical goals
  treatmentGoals: z.string().trim().max(5000).optional(),
});

/**
 * Schema for updateCase mutation
 * All fields optional except what's needed for validation
 * Aligned with GraphQL UpdateCaseInput
 */
export const UpdateCaseSchema = z
  .object({
    caseName: z.string().trim().min(1).max(255).optional(),
    chiefComplaint: z.string().trim().max(2000).optional(),
    diagnosis: z.string().trim().max(2000).optional(),
    status: CaseStatusEnum.optional(),
    endDate: date.optional(),
    primaryCoverageId: uuid.optional().nullable(),
    authorizationNumber: z.string().trim().max(100).optional(),
    authorizedVisits: nonNegativeInt('Authorized visits').optional(),
    visitsUsed: nonNegativeInt('Visits used').optional(),
    authorizationExpiryDate: date.optional(),
    treatmentGoals: z.string().trim().max(5000).optional(),
  })
  .refine(
    (data: { visitsUsed?: number; authorizedVisits?: number }) => {
      if (data.visitsUsed !== undefined && data.authorizedVisits !== undefined) {
        return data.visitsUsed <= data.authorizedVisits;
      }
      return true;
    },
    {
      message: 'Visits used cannot exceed authorized visits',
      path: ['visitsUsed'],
    }
  );

/**
 * Schema for closeCase mutation
 * Used when completing a case
 */
export const CloseCaseSchema = z.object({
  id: uuid,
});

// Export inferred types
export type CreateCaseInput = z.infer<typeof CreateCaseSchema>;
export type UpdateCaseInput = z.infer<typeof UpdateCaseSchema>;
export type CloseCaseInput = z.infer<typeof CloseCaseSchema>;
