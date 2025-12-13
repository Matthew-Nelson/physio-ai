/**
 * Schema Alignment Integration Tests
 *
 * Purpose: Catch drift between GraphQL schema and database schema
 * Run: npm test -- schema-alignment
 *
 * These tests validate that GraphQL type definitions match database table columns.
 *
 * ## How This Works
 *
 * 1. Query the database `information_schema.columns` to get actual table columns
 * 2. Use GraphQL introspection to get GraphQL type fields
 * 3. Convert DB column names (snake_case) to expected GraphQL names (camelCase)
 * 4. Compare and report any mismatches
 *
 * ## Allowed Exceptions
 *
 * - **allowedExtraGraphQLFields**: Fields in GraphQL that legitimately don't exist in DB
 *   - Field resolvers (relationships like `patient`, `organization`, `clinician`)
 *   - Computed fields (like `hasActiveCases`, `activeCases`)
 *
 * - **allowedMissingGraphQLFields**: Fields in DB that we choose not to expose in GraphQL
 *   - Audit fields like `createdBy`, `updatedBy` (used internally but not exposed)
 *
 * ## When Tests Fail
 *
 * If a test fails, it means schema drift has been detected:
 * 1. Review the error messages to see which fields are mismatched
 * 2. Determine if it's:
 *    - A bug (GraphQL field with no corresponding DB column)
 *    - Missing field (DB column not exposed in GraphQL)
 *    - Legitimate exception (add to allowedExtraGraphQLFields or allowedMissingGraphQLFields)
 *
 * ## Updating for New Domains
 *
 * When adding a new domain, copy the Patient Domain test and:
 * 1. Change table name and GraphQL type name
 * 2. Add field resolvers to allowedExtraGraphQLFields
 * 3. Add audit fields to allowedMissingGraphQLFields if needed
 */

import { query } from '../database/db';
import { typeDefs } from '../schema';
import { buildSchema, GraphQLObjectType, GraphQLSchema } from 'graphql';

/**
 * Helper: Get database table columns
 */
async function getTableColumns(tableName: string): Promise<DatabaseColumn[]> {
  const result = await query(
    `
    SELECT
      column_name,
      data_type,
      is_nullable,
      column_default
    FROM information_schema.columns
    WHERE table_name = $1
    AND table_schema = 'public'
    ORDER BY ordinal_position
    `,
    [tableName]
  );

  return result.rows.map((row) => ({
    name: row.column_name,
    type: row.data_type,
    nullable: row.is_nullable === 'YES',
    default: row.column_default,
  }));
}

interface DatabaseColumn {
  name: string;
  type: string;
  nullable: boolean;
  default: string | null;
}

/**
 * Helper: Get GraphQL type fields
 */
function getGraphQLTypeFields(schema: GraphQLSchema, typeName: string): string[] {
  const type = schema.getType(typeName);
  if (!type || !(type instanceof GraphQLObjectType)) {
    throw new Error(`Type ${typeName} not found or not an object type`);
  }

  const fields = type.getFields();
  return Object.keys(fields);
}

/**
 * Helper: Convert snake_case to camelCase
 * Handles both letters and numbers (address_line1 → addressLine1, address_line_2 → addressLine2)
 */
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z0-9])/gi, (_, char) => char.toUpperCase());
}

/**
 * Helper: Compare database columns to GraphQL fields
 */
function compareSchemas(
  dbColumns: DatabaseColumn[],
  graphqlFields: string[],
  options: {
    // Fields in GraphQL that don't exist in DB (computed fields, resolvers)
    allowedExtraGraphQLFields?: string[];
    // Fields in DB that shouldn't be in GraphQL (internal, audit fields we choose not to expose)
    allowedMissingGraphQLFields?: string[];
    // Custom field name mappings (if snake_case → camelCase isn't enough)
    fieldMappings?: Record<string, string>;
  } = {}
): {
  valid: boolean;
  errors: string[];
} {
  const {
    allowedExtraGraphQLFields = [],
    allowedMissingGraphQLFields = [],
    fieldMappings = {},
  } = options;

  const errors: string[] = [];

  // Convert DB columns to expected GraphQL field names
  const expectedGraphQLFields = dbColumns
    .map((col) => fieldMappings[col.name] || snakeToCamel(col.name))
    .filter((field) => !allowedMissingGraphQLFields.includes(field));

  // Check for missing fields in GraphQL
  for (const expectedField of expectedGraphQLFields) {
    if (!graphqlFields.includes(expectedField)) {
      errors.push(`Missing in GraphQL: ${expectedField} (from DB column)`);
    }
  }

  // Check for extra fields in GraphQL that don't exist in DB
  for (const graphqlField of graphqlFields) {
    const isInDB = expectedGraphQLFields.includes(graphqlField);
    const isAllowedExtra = allowedExtraGraphQLFields.includes(graphqlField);

    if (!isInDB && !isAllowedExtra) {
      errors.push(`Extra in GraphQL: ${graphqlField} (not in DB)`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Build GraphQL schema from typeDefs
 */
let schema: GraphQLSchema;
beforeAll(() => {
  // Combine all type definitions into a single string
  const schemaString = Array.isArray(typeDefs) ? typeDefs.join('\n') : typeDefs;
  schema = buildSchema(schemaString);
});

/**
 * Tests
 */
describe('Schema Alignment - Database vs GraphQL', () => {
  describe('Patient Domain', () => {
    it('should have aligned Patient type and patients table', async () => {
      const dbColumns = await getTableColumns('patients');
      const graphqlFields = getGraphQLTypeFields(schema, 'Patient');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships) that don't exist as DB columns
        allowedExtraGraphQLFields: [
          'organization',           // Resolved from organizationId
          'assignedClinician',      // Resolved from assignedClinicianId
          'user',                   // Resolved from userId
          'activeCases',            // Computed field (query)
          'hasActiveCases',         // Computed field (boolean)
          'cases',                  // Related cases (query)
          'exercisePrescriptions',  // Related exercise prescriptions (query)
        ],
        // Audit fields not exposed in GraphQL (internal use only)
        allowedMissingGraphQLFields: ['createdBy', 'updatedBy'],
      });

      if (!result.valid) {
        console.error('Patient schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('Case Domain', () => {
    it('should have aligned Case type and cases table', async () => {
      const dbColumns = await getTableColumns('cases');
      const graphqlFields = getGraphQLTypeFields(schema, 'Case');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'patient',                // Resolved from patientId
          'organization',           // Resolved from organizationId
          'location',               // Resolved from locationId
          'createdBy',              // User resolver (not the DB column)
          'updatedBy',              // User resolver (not the DB column)
          'primaryCoverage',        // Resolved from primaryCoverageId
          'appointments',           // Related appointments (query)
          'exercisePrescriptions',  // Related exercise prescriptions (query)
        ],
        // No missing fields - all DB columns exposed in GraphQL
        allowedMissingGraphQLFields: [],
      });

      if (!result.valid) {
        console.error('Case schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('Encounter Domain', () => {
    it('should have aligned Encounter type and encounters table', async () => {
      const dbColumns = await getTableColumns('encounters');
      const graphqlFields = getGraphQLTypeFields(schema, 'Encounter');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'patient',        // Resolved from patientId
          'case',           // Resolved from caseId (note: DB has appointment_id, case_id)
          'location',       // Resolved from locationId
          'clinician',      // Resolved from clinicianId
          'organization',   // Resolved from organizationId
          'appointment',    // Resolved from appointmentId
          'createdBy',      // User resolver (not the DB column)
          'recordedByUser', // User resolver (not the DB column)
          'signer',         // Resolved from signedBy (enc2-001)
          'amendments',     // JSONB field (enc2-001)
        ],
        // DB fields not exposed in GraphQL
        allowedMissingGraphQLFields: ['appointmentId', 'caseId'],
      });

      if (!result.valid) {
        console.error('Encounter schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('Appointment Domain', () => {
    it('should have aligned Appointment type and appointments table', async () => {
      const dbColumns = await getTableColumns('appointments');
      const graphqlFields = getGraphQLTypeFields(schema, 'Appointment');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'patient',        // Resolved from patientId
          'clinician',      // Resolved from clinicianId
          'location',       // Resolved from locationId
          'organization',   // Resolved from organizationId
          'encounter',      // Resolved from encounterId
        ],
        // No missing fields - all DB columns exposed in GraphQL
        allowedMissingGraphQLFields: [],
      });

      if (!result.valid) {
        console.error('Appointment schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('Medication Domain', () => {
    it('should have aligned Medication type and medications table', async () => {
      const dbColumns = await getTableColumns('medications');
      const graphqlFields = getGraphQLTypeFields(schema, 'Medication');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'patient',         // Resolved from patientId
          'organization',    // Resolved from organizationId
          'prescriber',      // Resolved from prescriberId
          'encounter',       // Resolved from encounterId
          'recordedByUser',  // User resolver
        ],
        // DB audit fields not exposed in GraphQL
        allowedMissingGraphQLFields: ['createdBy', 'updatedBy'],
      });

      if (!result.valid) {
        console.error('Medication schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('AllergyIntolerance Domain', () => {
    it('should have aligned AllergyIntolerance type and allergy_intolerances table', async () => {
      const dbColumns = await getTableColumns('allergy_intolerances');
      const graphqlFields = getGraphQLTypeFields(schema, 'AllergyIntolerance');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'patient',         // Resolved from patientId
          'organization',    // Resolved from organizationId
          'recorder',        // Resolved from recorderId
          'recordedByUser',  // User resolver (alias for recorder)
        ],
        // DB audit fields not exposed in GraphQL
        allowedMissingGraphQLFields: ['createdBy', 'updatedBy'],
      });

      if (!result.valid) {
        console.error('AllergyIntolerance schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('Location Domain', () => {
    it('should have aligned Location type and locations table', async () => {
      const dbColumns = await getTableColumns('locations');
      const graphqlFields = getGraphQLTypeFields(schema, 'Location');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'organization',   // Resolved from organizationId
          'name',           // GraphQL field (DB may have different column name)
        ],
        // DB audit fields not exposed in GraphQL
        allowedMissingGraphQLFields: ['createdBy', 'updatedBy'],
      });

      if (!result.valid) {
        console.error('Location schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('Exercise Domain', () => {
    it('should have aligned Exercise type and exercises table', async () => {
      const dbColumns = await getTableColumns('exercises');
      const graphqlFields = getGraphQLTypeFields(schema, 'Exercise');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'organization',   // Resolved from organizationId
        ],
        // No missing fields - all DB columns exposed in GraphQL
        allowedMissingGraphQLFields: [],
      });

      if (!result.valid) {
        console.error('Exercise schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });

  describe('ExercisePrescription Domain', () => {
    it('should have aligned ExercisePrescription type and exercise_prescriptions table', async () => {
      const dbColumns = await getTableColumns('exercise_prescriptions');
      const graphqlFields = getGraphQLTypeFields(schema, 'ExercisePrescription');

      const result = compareSchemas(dbColumns, graphqlFields, {
        // Field resolvers (relationships)
        allowedExtraGraphQLFields: [
          'patient',              // Resolved from patientId
          'clinician',            // Resolved from clinicianId (DB has prescribed_by)
          'case',                 // Resolved from caseId
          'encounter',            // Resolved from encounterId
          'prescribedExercises',  // Related prescribed exercises (query)
          'clinicianId',          // Alias for prescribedBy
          'prescriptionName',     // Maps to prescription_name
          'frequencyPerWeek',     // Field in GraphQL
          'notes',                // Field in GraphQL
        ],
        // DB fields not exposed or mapped differently in GraphQL
        allowedMissingGraphQLFields: ['prescribedBy'],  // GraphQL uses clinicianId instead
        // Custom mapping: DB has prescription_name, name
        fieldMappings: {
          name: 'prescriptionName',  // DB column 'name' may map to prescriptionName
        },
      });

      if (!result.valid) {
        console.error('ExercisePrescription schema drift detected:');
        result.errors.forEach((err) => console.error(`  - ${err}`));
      }

      expect(result.valid).toBe(true);
    });
  });
});

/**
 * Summary Test - Ensure all critical tables are tested
 */
describe('Schema Alignment - Coverage', () => {
  it('should test all critical domain tables', async () => {
    const criticalTables = [
      'patients',
      'cases',
      'encounters',
      'appointments',
      'medications',
      'allergy_intolerances',
      'locations',
      'exercises',
      'exercise_prescriptions',
    ];

    // Verify all tables exist in database
    for (const tableName of criticalTables) {
      const columns = await getTableColumns(tableName);
      expect(columns.length).toBeGreaterThan(0);
    }
  });

  it('should have GraphQL types for all critical domains', () => {
    const criticalTypes = [
      'Patient',
      'Case',
      'Encounter',
      'Appointment',
      'Medication',
      'AllergyIntolerance',
      'Location',
      'Exercise',
      'ExercisePrescription',
    ];

    for (const typeName of criticalTypes) {
      const type = schema.getType(typeName);
      expect(type).toBeDefined();
      expect(type).toBeInstanceOf(GraphQLObjectType);
    }
  });
});
