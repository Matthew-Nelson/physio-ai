/**
 * Validation Schemas Index
 *
 * Exports all Zod validation schemas for use in backend and frontend.
 */

// Auth schemas
export {
  AuthenticateSchema,
  RefreshTokenSchema,
  ChangePasswordSchema,
  type AuthenticateInput,
  type RefreshTokenInput,
  type ChangePasswordInput,
} from './auth.schema.js';

// Patient schemas
export {
  CreatePatientSchema,
  UpdatePatientSchema,
  type CreatePatientInput,
  type UpdatePatientInput,
} from './patient.schema.js';
