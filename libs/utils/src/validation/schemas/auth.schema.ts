/**
 * Authentication Validation Schemas
 *
 * Zod schemas for authentication-related inputs.
 * These provide runtime validation for security-critical auth operations.
 */

import { z } from 'zod';
import { email, password } from '../validators/common.js';

/**
 * Schema for authenticate mutation
 * Validates login credentials
 */
export const AuthenticateSchema = z.object({
  email: email,
  password: z.string().min(1, 'Password is required'),
});

/**
 * Schema for refreshToken mutation
 * Validates JWT refresh token
 */
export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

/**
 * Schema for changePassword mutation
 * Validates password change with strength requirements for new password
 */
export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: password,
});

// Export inferred types
export type AuthenticateInput = z.infer<typeof AuthenticateSchema>;
export type RefreshTokenInput = z.infer<typeof RefreshTokenSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
