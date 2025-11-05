/**
 * Common Validation Patterns
 *
 * Reusable Zod validators shared across all domains.
 * These provide consistent validation rules for common field types.
 */

import { z } from 'zod';

/**
 * Validates email format
 * Max length 255 characters (standard database limit)
 */
export const email = z
  .string()
  .email('Invalid email format')
  .max(255, 'Email must be 255 characters or less');

/**
 * Validates UUID v4 format
 * Used for all ID fields in the system
 */
export const uuid = z.string().uuid('Invalid ID format');

/**
 * Validates phone number format
 * Supports international format (E.164): +[country code][number]
 * Minimum 7 digits, maximum 15 digits (E.164 standard)
 * Optional field
 */
export const phone = z
  .string()
  .regex(/^\+?[1-9]\d{6,14}$/, 'Invalid phone number format')
  .optional();

/**
 * Validates ISO 8601 date-time string
 * Used for timestamp fields
 */
export const dateString = z
  .string()
  .datetime({ message: 'Invalid date format. Use ISO 8601 format' });

/**
 * Creates a non-empty string validator with custom field name
 * @param fieldName - Name of the field for error messages
 * @param max - Maximum length (default: 255)
 */
export const nonEmptyString = (fieldName: string, max = 255) =>
  z
    .string()
    .min(1, `${fieldName} is required`)
    .max(max, `${fieldName} must be ${max} characters or less`);

/**
 * Validates positive integer
 * @param fieldName - Name of the field for error messages
 */
export const positiveInt = (fieldName: string) =>
  z.number().int().positive(`${fieldName} must be a positive integer`);

/**
 * Validates password strength
 * Requirements:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 */
export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');
