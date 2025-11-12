# Domain Testing Guide

**Purpose**: Guide for fixing domain test failures after schema migration changes.

**Context**: After the USCDI v3 schema migration (001_uscdi_v3_complete_baseline.sql), all domain tests need to be updated to match the new database schema.

---

## Pre-Work: Understanding the Schema

Before starting any domain, always:

1. **Read the migration file** for your domain's table(s):
   ```bash
   # Find your table definition
   grep -A 50 "CREATE TABLE <table_name>" apps/backend/migrations/001_uscdi_v3_complete_baseline.sql
   ```

2. **Key things to note**:
   - Column names (snake_case in DB)
   - Required vs optional columns (NOT NULL)
   - Default values
   - Foreign key relationships
   - Check constraints (valid enum values)
   - Whether table has `updated_by` column (important for updates!)

---

## Systematic Fix Process

### Step 1: Run the Test Suite

```bash
npm test -w @physio-ai/backend -- apps/backend/src/domains/<domain>/__tests__/*.test.ts
```

**What to look for**:
- Column mismatch errors (`column does not exist`)
- NOT NULL constraint violations
- Check constraint violations (wrong enum values)
- Generic "failed to update" errors (often means missing `updated_by`)

### Step 2: Update Type Definitions (`<domain>.types.ts`)

**Fix in this order**:

1. **Enums**: Match database CHECK constraints exactly
   - Database uses lowercase? Enum values must be lowercase
   - Example: `SCHEDULED = 'scheduled'` not `SCHEDULED = 'SCHEDULED'`

2. **DbEntity interface** (snake_case): Match database columns exactly
   ```typescript
   export interface DbAppointment {
     id: string;
     organization_id: string;
     appointment_date: Date;  // Match DB column names!
     duration_minutes: number;
     // ... etc
   }
   ```

3. **Domain entity interface** (camelCase): Match your API/GraphQL schema
   ```typescript
   export interface Appointment {
     id: string;
     organizationId: string;
     appointmentDate: string;  // ISO string for dates
     durationMinutes: number;
     // ... etc
   }
   ```

4. **Input interfaces**: Update to match new required/optional fields

**Common gotchas**:
- Date fields: DB uses `Date`, domain uses ISO `string`
- Optional fields: Use `| undefined` in domain, `| null` in DB interface
- Removed fields: Delete them entirely, don't make them optional

### Step 3: Update Repository (`<domain>.repository.ts`)

**Fix in this order**:

1. **mapToEntity() method**: Update all field mappings
   ```typescript
   protected mapToEntity(row: DbEntity): DomainEntity {
     return {
       id: row.id,
       fieldName: row.field_name,  // snake_case → camelCase
       date: row.date_field.toISOString(),  // Date → ISO string
       optional: row.optional_field || undefined,  // null → undefined
     };
   }
   ```

2. **create() method**: Update INSERT query
   - Match new column names
   - Add new required columns
   - Remove deleted columns
   - Check for default values (can omit if DB provides default)

3. **update() method**:
   - **CRITICAL**: Check if table has `updated_by` column!
   - If NO `updated_by`: Override the entire `update()` method (see Appointments example)
   - If YES `updated_by`: Use `super.update()` with field map

4. **Query methods**: Update all column references in WHERE/ORDER BY clauses
   - Example: `scheduled_start` → `appointment_date`

5. **Removed relationships**: Delete methods for removed foreign keys
   - Example: If `case_id` removed from appointments, delete `findByCase()` or update to use JOINs

**Update Method Template (for tables WITHOUT updated_by)**:
```typescript
override async update(
  id: string,
  input: UpdateInput,
  organizationId: string,
  _userId: string  // Prefix with _ if unused
): Promise<Entity> {
  try {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    // Build dynamic updates
    if (input.field !== undefined) {
      updates.push(`field_name = $${paramIndex++}`);
      values.push(input.field);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id, organizationId);

    const result = await query(
      `UPDATE ${this.tableName}
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Entity', id);
    }

    return this.mapToEntity(result.rows[0]);
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    throw new Error('Failed to update entity');
  }
}
```

### Step 4: Update Tests (`__tests__/<domain>.repository.test.ts`)

**Fix in this order**:

1. **Test data creation helpers**: Update INSERT queries
   - Fix organizations INSERT (needs 5 values for 5 columns)
   - Add missing required columns (e.g., `case_name` for cases)
   - Use valid enum values from CHECK constraints

2. **Test assertions**: Update expected fields
   - Remove assertions for deleted fields
   - Add assertions for new fields
   - Check enum values match new lowercase format

3. **Skip tests** for features requiring unimplemented domains
   ```typescript
   describe.skip('featureName', () => {
     // Add comment explaining why skipped
     it('test name', async () => {
       // Test code
     });
   });
   ```

**Common Test Fixes**:
```typescript
// BEFORE (old schema)
const appointment = await repository.create({
  patientId,
  caseId,
  scheduledStart: '2025-12-01T10:00:00Z',
  scheduledEnd: '2025-12-01T11:00:00Z',
  appointmentType: 'initial_eval',
}, orgId, clinicianId, clinicianId);

expect(appointment.caseId).toBe(caseId);
expect(appointment.status).toBe('SCHEDULED');

// AFTER (new schema)
const appointment = await repository.create({
  patientId,
  appointmentDate: '2025-12-01T10:00:00Z',
  durationMinutes: 60,
  appointmentType: 'initial-eval',
}, orgId, clinicianId, clinicianId);

// caseId removed - don't test it
expect(appointment.status).toBe('scheduled');  // lowercase!
```

### Step 5: Lint and Final Check

1. **Fix linting issues**:
   ```bash
   npx eslint /Users/matthewnelson/Workspace/physio-ai/apps/backend/src/domains/<domain>
   ```

   Common fixes:
   - Unused parameters: Prefix with `_` (e.g., `_userId`)
   - `any` types: Change to `unknown` or specific type

2. **Run tests again**:
   ```bash
   npm test -w @physio-ai/backend -- apps/backend/src/domains/<domain>/__tests__/*.test.ts
   ```

3. **Verify test output**:
   - All tests passing or intentionally skipped
   - Check test count matches expectations
   - No errors, only expected warnings

---

## Common Pitfalls & Solutions

### ❌ "INSERT has more target columns than expressions"
**Problem**: INSERT specifies more columns than values provided

**Solution**: Count columns in INSERT statement, ensure VALUES has same number

### ❌ "null value in column X violates not-null constraint"
**Problem**: Required column missing from INSERT

**Solution**: Check schema for NOT NULL columns, add to INSERT

### ❌ "column does not exist"
**Problem**: Query references old column name

**Solution**: Update query to use new column name from migration

### ❌ "new row violates check constraint"
**Problem**: Enum value doesn't match CHECK constraint

**Solution**: Use exact values from CHECK constraint (usually lowercase)

### ❌ "Failed to update" (generic error)
**Problem**: Usually means `updated_by` column missing

**Solution**: Override `update()` method entirely (see template above)

### ❌ Tests fail in BaseRepository
**Problem**: BaseRepository assumes `updated_by` exists

**Solution**: Override the problematic method in your repository

---

## Example: Appointments Domain

See completed example at:
- `apps/backend/src/domains/appointments/appointment.types.ts`
- `apps/backend/src/domains/appointments/appointment.repository.ts`
- `apps/backend/src/domains/appointments/__tests__/appointment.repository.test.ts`

**Key changes made**:
- Enum values: `SCHEDULED` → `'scheduled'`
- Columns: `scheduled_start/end` → `appointment_date` + `duration_minutes`
- Removed: `case_id`, `rom_session_id`, `cancellation_reason`
- Added: `encounter_id`, `reason`
- Override: Complete `update()` method (no `updated_by` column)

---

## Checklist

Before marking domain complete:

- [ ] All test files run without errors
- [ ] Passing tests >= 80% (skips are OK if documented)
- [ ] No linting errors (warnings OK)
- [ ] Types match database schema exactly
- [ ] Repository methods use correct column names
- [ ] Enum values match CHECK constraints
- [ ] Update method handles missing `updated_by` (if applicable)
- [ ] Test data creation works (organizations, users, patients, etc.)

---

## Quick Reference: Key Files

1. **Schema source of truth**: `apps/backend/migrations/001_uscdi_v3_complete_baseline.sql`
2. **Base repository**: `apps/backend/src/domains/shared/base-repository.ts`
3. **Error classes**: `apps/backend/src/domains/shared/errors.ts`
4. **Test setup**: `apps/backend/tests/setup.ts`

---

## Getting Help

If stuck:
1. Read the migration file for your table
2. Check completed domains (appointments, patients) for patterns
3. Look at BaseRepository to understand assumptions
4. Check error messages for specific column/constraint names
