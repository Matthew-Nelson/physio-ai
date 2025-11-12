/**
 * Encounter Domain
 *
 * Public exports for the encounter domain (clinical visits and documentation).
 * USCDI v3 Data Class #5 (Encounter Information).
 */

export * from './encounter.types';
export * from './encounter.repository';
export * from './encounter.resolvers';
export { encounterSchema } from './encounter.schema';
