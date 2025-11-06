/**
 * Case Validation Schemas
 *
 * Zod schemas for case (episode of care) related inputs.
 * These provide runtime validation for case management and insurance tracking.
 */

import { z } from 'zod';
import { uuid, date, nonEmptyString, nonNegativeInt, optionalPositiveInt } from '../validators/common.js';

/**
 * Enum for case status
 */
export const CaseStatusEnum = z.enum(['ACTIVE', 'INACTIVE', 'DISCHARGED']);

/**
 * Enum for case outcome status
 */
export const OutcomeStatusEnum = z.enum([
  'GOALS_MET',
  'PARTIAL',
  'REFERRED',
  'DISCHARGED',
  'PATIENT_DISCONTINUED',
]);

/**
 * Schema for createCase mutation
 * Validates case creation with insurance and clinical fields
 */
export const CreateCaseSchema = z.object({
  patientId: uuid,
  assignedClinicianId: uuid.optional(),
  caseNumber: z.string().max(50).optional(),
  diagnosis: nonEmptyString('Diagnosis', 500),
  icd10Code: z.string().max(20).optional(),
  chiefComplaint: z.string().max(1000).optional(),
  injuryDate: date.optional(),
  startDate: date,
  expectedDurationWeeks: optionalPositiveInt('Expected duration'),
  patientGoals: z.string().max(2000).optional(),
  functionalGoals: z.string().max(2000).optional(),
  insuranceAuthorization: z.string().max(200).optional(),
  authorizedVisits: nonNegativeInt('Authorized visits').optional(),
  insuranceCaseId: z.string().max(100).optional(),
});

/**
 * Schema for updateCase mutation
 * Validates partial case updates with visit count validation
 */
export const UpdateCaseSchema = CreateCaseSchema.partial()
  .extend({
    status: CaseStatusEnum.optional(),
    endDate: date.optional(),
    dischargeSummary: z.string().max(5000).optional(),
    outcomeStatus: OutcomeStatusEnum.optional(),
    visitsUsed: nonNegativeInt('Visits used').optional(),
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
 * Validates case closure with discharge summary
 */
export const CloseCaseSchema = z.object({
  id: uuid,
  dischargeSummary: z.string().max(5000).optional(),
  outcomeStatus: OutcomeStatusEnum.optional(),
});

// Export inferred types
export type CreateCaseInput = z.infer<typeof CreateCaseSchema>;
export type UpdateCaseInput = z.infer<typeof UpdateCaseSchema>;
export type CloseCaseInput = z.infer<typeof CloseCaseSchema>;
