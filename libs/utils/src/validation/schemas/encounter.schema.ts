/**
 * Encounter Validation Schemas
 *
 * Zod schemas for encounter (clinical visit) related inputs.
 * USCDI v3 Data Class #5 (Encounter Information).
 */

import { z } from 'zod';
import { uuid, nonEmptyString, dateTime } from '../validators/common.js';

/**
 * Enum for encounter class (GraphQL uses camelCase, maps to kebab-case in database)
 */
export const EncounterClassEnum = z.enum(['outpatient', 'telehealth', 'homeHealth']);

/**
 * Enum for encounter status
 */
export const EncounterStatusEnum = z.enum([
  'planned',
  'arrived',
  'in_progress',
  'needs_documentation',
  'completed',
  'cancelled',
]);

/**
 * Enum for documentation status
 */
export const DocumentationStatusEnum = z.enum([
  'draft',
  'complete',
  'signed',
]);

/**
 * Enum for encounter type (common values)
 */
export const EncounterTypeEnum = z.enum([
  'initial-evaluation',
  'follow-up',
  'discharge',
  'missed-appointment',
  're-evaluation',
]);

/**
 * Schema for createEncounter mutation
 * Validates encounter creation with SOAP notes and timing
 */
export const CreateEncounterSchema = z.object({
  patientId: uuid,
  encounterClass: EncounterClassEnum,
  encounterType: z.string().max(100).optional(),
  status: EncounterStatusEnum.optional(),
  periodStart: dateTime, // ISO 8601 timestamp
  periodEnd: dateTime.optional(), // ISO 8601 timestamp
  locationId: uuid.optional(),
  serviceType: z.string().max(100).optional(),
  dischargeDisposition: z.string().max(100).optional(),
  dischargeDispositionCode: z.string().max(50).optional(),

  // SOAP Note fields
  subjective: z.string().max(5000).optional(),
  objective: z.string().max(5000).optional(),
  assessment: z.string().max(5000).optional(),
  plan: z.string().max(5000).optional(),

  // Linkages
  appointmentId: uuid.optional(),
  caseId: uuid.optional(),

  // Documentation workflow
  documentationStatus: DocumentationStatusEnum.optional(),
})
  .refine(
    (data) => {
      if (data.periodEnd) {
        const start = new Date(data.periodStart);
        const end = new Date(data.periodEnd);
        return end > start;
      }
      return true;
    },
    {
      message: 'Encounter end time must be after start time',
      path: ['periodEnd'],
    }
  );

/**
 * Schema for updateEncounter mutation
 * Validates partial encounter updates
 */
export const UpdateEncounterSchema = CreateEncounterSchema.partial();

/**
 * Schema for completing an encounter (finishing SOAP note)
 */
export const CompleteEncounterSchema = z.object({
  id: uuid,
  periodEnd: dateTime.optional(),
  subjective: nonEmptyString('Subjective', 5000).optional(),
  objective: nonEmptyString('Objective', 5000).optional(),
  assessment: nonEmptyString('Assessment', 5000).optional(),
  plan: nonEmptyString('Plan', 5000).optional(),
  status: z.literal('finished'),
});

// Export inferred types
export type CreateEncounterInput = z.infer<typeof CreateEncounterSchema>;
export type UpdateEncounterInput = z.infer<typeof UpdateEncounterSchema>;
export type CompleteEncounterInput = z.infer<typeof CompleteEncounterSchema>;
