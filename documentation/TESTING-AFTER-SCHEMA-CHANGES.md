# Testing After Schema Changes

## Pattern for Fixing Schema-Related Test Failures

When database schema changes break tests, follow this systematic approach to restore test coverage while preserving test intent.

---

## The Process

### 1. **Identify Schema Mismatches**

**Goal**: Understand what changed in the database schema.

**Actions**:
- Read the migration file (e.g., `migrations/001_uscdi_v3_complete_baseline.sql`)
- Compare old column names vs. new column names
- Note added/removed columns
- Document data type changes

**Example** (Migration 001 - Audit Logs):
```
OLD SCHEMA:
- hash → NEW: log_hash
- previous_hash → NEW: previous_log_hash
- timestamp → NEW: created_at
- user_role, user_email → REMOVED (denormalized fields - now use JOINs)
```

---

### 2. **Update Data Access Layer First**

**Goal**: Fix repositories/services that interact with the database.

**Actions**:
- Update `INSERT` statements with new column names
- Update `SELECT` queries with new column names
- Update `ORDER BY` clauses
- Fix entity mapping functions (snake_case → camelCase)
- Replace denormalized fields with JOINs where needed

**Example** (AuditService):
```typescript
// OLD
await query('SELECT hash FROM audit_logs ORDER BY timestamp DESC')

// NEW
await query('SELECT log_hash FROM audit_logs ORDER BY created_at DESC')
```

---

### 3. **Update Test Setup Utilities**

**Goal**: Fix seed functions and test data generators.

**Actions**:
- Update `seed*()` functions in `tests/setup.ts`
- Fix column names in test `INSERT` statements
- Handle field splits (e.g., `name` → `first_name`, `last_name`)
- Update default values to match new schema constraints

**Example** (seedUser):
```typescript
// OLD
INSERT INTO users (name, ...)
VALUES ('Test User', ...)

// NEW
INSERT INTO users (first_name, last_name, ...)
VALUES ('Test', 'User', ...)
```

---

### 4. **Update Test Assertions**

**Goal**: Fix test expectations to match new schema.

**Actions**:
- Update `SELECT` queries in test assertions
- Fix column name references (e.g., `result.rows[0].timestamp` → `result.rows[0].created_at`)
- Add JOINs where denormalized fields were removed
- Update `ORDER BY` clauses in test queries

**Example** (Test Assertion):
```typescript
// OLD
const result = await client.query(`
  SELECT user_role FROM audit_logs
  WHERE user_id = $1
  ORDER BY timestamp DESC
`, [userId]);
expect(result.rows[0].user_role).toBe('CLINICIAN');

// NEW
const result = await client.query(`
  SELECT u.role
  FROM audit_logs a
  JOIN users u ON a.user_id = u.id
  WHERE a.user_id = $1
  ORDER BY a.created_at DESC
`, [userId]);
expect(result.rows[0].role).toBe('CLINICIAN');
```

---

### 5. **Run Tests Incrementally**

**Goal**: Verify each fix works before moving on.

**Actions**:
- Run single test file: `npm run test:backend -- path/to/test.test.ts`
- Fix errors one category at a time (e.g., all "column does not exist" errors first)
- Re-run after each fix to confirm progress
- Move to next test file once current file passes

**Example Workflow**:
```bash
# 1. Run test to see failures
npm run test:backend -- tests/unit/audit-logging.test.ts

# 2. Fix data access layer (AuditService)
# 3. Re-run to see progress
npm run test:backend -- tests/unit/audit-logging.test.ts

# 4. Fix test setup (seedUser, seedOrganization)
# 5. Re-run again
npm run test:backend -- tests/unit/audit-logging.test.ts

# 6. Fix remaining test assertions
# 7. Final run - all tests pass!
npm run test:backend -- tests/unit/audit-logging.test.ts
```

---

## Key Principles

1. **Preserve Test Intent**: Don't change what the test is verifying, only how it queries the data
2. **Maintain Coverage**: Keep all existing tests passing
3. **Update Systematically**: Fix one layer at a time (repository → setup → assertions)
4. **Test Frequently**: Run tests after each change to catch regressions early
5. **Document Changes**: Note schema differences for future reference

---

## Common Schema Change Patterns

### Column Renames
```typescript
// Pattern: Find and replace in queries and assertions
timestamp → created_at
hash → log_hash
previous_hash → previous_log_hash
```

### Field Splits
```typescript
// Pattern: Split single field into multiple
name → first_name + last_name

// In seed functions:
user.first_name || user.name?.split(' ')[0] || 'Test'
user.last_name || user.name?.split(' ').slice(1).join(' ') || 'User'
```

### Denormalization Removal
```typescript
// Pattern: Replace direct column access with JOINs
// OLD: SELECT user_role FROM audit_logs
// NEW: SELECT u.role FROM audit_logs a JOIN users u ON a.user_id = u.id
```

### Added Constraints
```typescript
// Pattern: Update seed functions to provide required values
// If new column is NOT NULL, provide default in seed function
```

---

## Checklist

Use this checklist when fixing schema-related test failures:

- [ ] Read migration file to understand schema changes
- [ ] Update repository/service layer (INSERTs, SELECTs, ORDER BY)
- [ ] Update mapping functions (DB row → domain entity)
- [ ] Update seed functions in `tests/setup.ts`
- [ ] Update test assertions (column names, JOINs, ORDER BY)
- [ ] Run tests to verify all pass
- [ ] Document any tricky changes for team reference

---

## Example: Audit Logging Test Suite Fix

**Migration 001 Changes**:
- `users.name` → `users.first_name` + `users.last_name`
- `organizations.hipaa_agreed` → `organizations.hipaa_agreement_signed`
- `audit_logs.hash` → `audit_logs.log_hash`
- `audit_logs.previous_hash` → `audit_logs.previous_log_hash`
- `audit_logs.timestamp` → `audit_logs.created_at`
- `audit_logs.user_role`, `audit_logs.user_email` → REMOVED

**Files Updated**:
1. `src/database/auth-repositories.ts` (AuditService)
2. `tests/setup.ts` (seedUser, seedOrganization)
3. `tests/unit/audit-logging.test.ts` (all test assertions)

**Result**: 23/23 tests passing ✅

---

## Tools & Commands

### Run specific test file
```bash
npm run test:backend -- tests/unit/audit-logging.test.ts
```

### Run all backend tests
```bash
npm run test:backend
```

### Run tests with watch mode (for iterative fixing)
```bash
npm test -- --watch
```

### Check schema
```bash
psql $DATABASE_URL -c "\d table_name"
```

---

## Notes

- This pattern works for any schema change (not just audit logs)
- Always test locally before committing
- Consider adding integration tests that verify schema matches expectations
- Document breaking changes in migration files for future reference
