/**
 * Common Validation Patterns
 *
 * Reusable Zod validators shared across all domains.
 * These provide consistent validation rules for common field types.
 */

import { z } from 'zod';

/**
 * Validates email format (required)
 * Max length 255 characters (standard database limit)
 * Automatically normalized to lowercase
 * Use this for fields where email is required (e.g., authentication)
 */
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Invalid email format')
  .max(255, 'Email must be 255 characters or less');

/**
 * Validates email format (optional)
 * Max length 255 characters (standard database limit)
 * Automatically normalized to lowercase
 * Allows empty string or undefined (treated as no email provided)
 * Use this for optional email fields in forms (e.g., patient profile)
 */
export const optionalEmail = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? undefined : trimmed.toLowerCase();
    }
    return val;
  },
  z.string().email('Invalid email format').max(255, 'Email must be 255 characters or less').optional()
);

/**
 * Validates UUID v4 format
 * Used for all ID fields in the system
 */
export const uuid = z.string().uuid('Invalid ID format');

/**
 * Validates phone number format (E.164) - required
 * Format: +[country code][number]
 * Country code: 1-3 digits
 * Total length: 8-15 characters (including +)
 * Example: +12025551234, +442071234567
 */
export const phone = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{6,14}$/, 'Phone number must be in E.164 format (e.g., +12025551234)');

/**
 * Validates phone number format (E.164) - optional
 * Format: +[country code][number]
 * Country code: 1-3 digits
 * Total length: 8-15 characters (including +)
 * Example: +12025551234, +442071234567
 * Allows empty string or undefined (treated as no phone provided)
 * Use this for optional phone fields in forms (e.g., patient profile)
 */
export const optionalPhone = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? undefined : trimmed;
    }
    return val;
  },
  z.string().regex(/^\+[1-9]\d{6,14}$/, 'Phone number must be in E.164 format (e.g., +12025551234)').optional()
);

/**
 * Validates ISO 8601 date string (date only, no time)
 * Format: YYYY-MM-DD
 * Used for dates like birth dates where time is not relevant
 * Example: 1990-01-15
 */
export const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format. Use YYYY-MM-DD format (e.g., 1990-01-15)')
  .refine((val: string) => {
    const parsed = new Date(val);
    return !isNaN(parsed.getTime());
  }, 'Invalid date value');

/**
 * Validates ISO 8601 date-time string with timezone
 * Format: YYYY-MM-DDTHH:mm:ss.sssZ or with timezone offset
 * Used for timestamps where time is relevant
 * Example: 2024-01-15T14:30:00Z
 */
export const dateTime = z
  .string()
  .datetime({ message: 'Invalid datetime format. Use ISO 8601 format (e.g., 2024-01-15T14:30:00Z)' });

/**
 * Creates a non-empty string validator with custom field name
 * Automatically trims whitespace
 * @param fieldName - Name of the field for error messages
 * @param max - Maximum length (default: 255)
 */
export const nonEmptyString = (fieldName: string, max = 255) =>
  z
    .string()
    .trim()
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
 * - Maximum 128 characters (prevents DoS attacks)
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 */
export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or less')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

/**
 * Validates non-negative integer (0 or positive)
 * @param fieldName - Name of the field for error messages
 */
export const nonNegativeInt = (fieldName: string) =>
  z.number().int().min(0, `${fieldName} must be 0 or greater`);

/**
 * Validates positive number (decimals allowed)
 * @param fieldName - Name of the field for error messages
 */
export const positiveNumber = (fieldName: string) =>
  z.number().positive(`${fieldName} must be a positive number`);

/**
 * Validates optional positive integer
 * @param fieldName - Name of the field for error messages
 */
export const optionalPositiveInt = (fieldName: string) =>
  z.number().int().positive(`${fieldName} must be a positive integer`).optional();

/**
 * Validates angle in degrees (0-360)
 * Used for range of motion measurements
 */
export const degreesAngle = z
  .number()
  .min(0, 'Angle must be between 0 and 360 degrees')
  .max(360, 'Angle must be between 0 and 360 degrees');

/**
 * Validates optional angle in degrees (0-360)
 * Used for range of motion measurements
 */
export const optionalDegreesAngle = degreesAngle.optional();

/**
 * Formats a Date object to ISO date string (YYYY-MM-DD)
 * Use this for DatePicker → form field value conversion
 * @param date - Date object to format
 * @returns ISO date string in YYYY-MM-DD format
 */
export const formatDateToISO = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parses an ISO date string (YYYY-MM-DD) to Date object
 * Use this for form field value → DatePicker conversion
 * @param dateString - ISO date string in YYYY-MM-DD format
 * @returns Date object or undefined if invalid
 */
export const parseISODate = (dateString: string | undefined): Date | undefined => {
  if (!dateString) return undefined;
  const parsed = new Date(dateString + 'T00:00:00');
  return isNaN(parsed.getTime()) ? undefined : parsed;
};
