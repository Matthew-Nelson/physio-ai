/**
 * Enum Resolver Helper
 *
 * Centralized enum conversion for database → GraphQL enum format.
 *
 * Database stores enums in lowercase with hyphens (FHIR standard):
 *   - "active", "on-hold", "unable-to-assess"
 *
 * GraphQL requires enums in UPPERCASE with underscores (GraphQL spec):
 *   - "ACTIVE", "ON_HOLD", "UNABLE_TO_ASSESS"
 *
 * This helper provides a reusable field resolver for automatic conversion.
 */

/**
 * Creates a field resolver that converts database enum values to GraphQL enum format.
 *
 * Conversion rules:
 * 1. Convert to uppercase: "active" → "ACTIVE"
 * 2. Replace hyphens with underscores: "on-hold" → "ON_HOLD"
 *
 * @param fieldName - The field name to convert (default: 'status')
 * @returns Field resolver function for use in GraphQL resolvers
 *
 * @example
 * ```typescript
 * import { createEnumResolver } from '../shared/enum-resolver';
 *
 * export const appointmentResolvers = {
 *   Appointment: {
 *     status: createEnumResolver(),
 *     // For non-status enum fields:
 *     criticality: createEnumResolver('criticality'),
 *   }
 * };
 * ```
 */
export function createEnumResolver(fieldName: string = 'status') {
  return (parent: any) => {
    const value = parent[fieldName];

    if (typeof value === 'string') {
      // Convert lowercase/hyphenated to UPPERCASE_UNDERSCORED
      // Examples:
      //   "active" → "ACTIVE"
      //   "on-hold" → "ON_HOLD"
      //   "unable-to-assess" → "UNABLE_TO_ASSESS"
      return value.toUpperCase().replace(/-/g, '_');
    }

    // Return as-is if not a string (null, undefined, etc.)
    return value;
  };
}

/**
 * Creates a lowercase enum resolver (for enums that should stay lowercase).
 *
 * Some enums (like Medications, Allergies) are lowercase in both database AND GraphQL.
 * This helper only converts hyphens to underscores.
 *
 * @param fieldName - The field name to convert
 * @returns Field resolver function
 *
 * @example
 * ```typescript
 * export const medicationResolvers = {
 *   Medication: {
 *     status: createLowercaseEnumResolver(), // "on-hold" → "on_hold"
 *   }
 * };
 * ```
 */
export function createLowercaseEnumResolver(fieldName: string = 'status') {
  return (parent: any) => {
    const value = parent[fieldName];

    if (typeof value === 'string') {
      // Only replace hyphens, keep lowercase
      // Examples:
      //   "on-hold" → "on_hold"
      //   "entered-in-error" → "entered_in_error"
      return value.replace(/-/g, '_');
    }

    return value;
  };
}
