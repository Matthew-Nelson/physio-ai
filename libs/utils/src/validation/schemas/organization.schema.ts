/**
 * Organization Validation Schemas
 *
 * Zod schemas for organization-related inputs.
 * These provide runtime validation for organization profile management.
 */

import { z } from 'zod';
import { uuid, email, phone, nonEmptyString } from '../validators/common.js';

/**
 * Enum for organization types
 */
export const OrganizationTypeEnum = z.enum(['SOLO', 'SMALL_CLINIC', 'LARGE_CLINIC']);

/**
 * Schema for updateOrganization mutation
 * Validates organization profile updates
 */
export const UpdateOrganizationSchema = z.object({
  name: nonEmptyString('Organization name', 200).optional(),
  type: OrganizationTypeEnum.optional(),
  email: email.optional(),
  phone: phone, // Already optional from common validator
});

/**
 * Schema for acceptHipaaAgreement mutation
 * Validates HIPAA agreement acceptance
 */
export const AcceptHipaaAgreementSchema = z.object({
  organizationId: uuid,
});

// Export inferred types
export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationSchema>;
export type AcceptHipaaAgreementInput = z.infer<typeof AcceptHipaaAgreementSchema>;
