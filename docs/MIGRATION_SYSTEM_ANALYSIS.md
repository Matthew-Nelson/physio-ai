# Migration System Analysis & Recommendations

**Date:** 2025-10-31
**Status:** 🚨 CRITICAL - Production at risk of data loss
**Priority:** P0 - Must fix before next deploy

---

## Executive Summary

Your migration system has **good foundations** (tracking, transactions, checksums) but contains a **critical time bomb**: Migration 001 does `DROP SCHEMA IF EXISTS public CASCADE`, and production has no migration tracking. **Next deploy will wipe all production data.**

**Immediate action required:** Bootstrap production migration tracking before next deploy.

---

## Current System Assessment

### ✅ What Works Well

1. **Migration Runner** (`migrate-database.js`)
   - ✅ Tracks applied migrations in `schema_migrations` table
   - ✅ Uses SHA-256 checksums to detect file tampering
   - ✅ Transaction-based (automatic rollback on failure)
   - ✅ Only runs pending migrations
   - ✅ Execution time tracking
   - ✅ Rollback support (`.rollback.sql` files)

2. **Most Migrations are Good** (002, 003, 005)
   - ✅ Use `CREATE TABLE IF NOT EXISTS` (idempotent)
   - ✅ Additive changes only (`ALTER TABLE ADD COLUMN`)
   - ✅ Clear documentation
   - ✅ Proper indexing

3. **Deployment Process**
   - ✅ Mock data generation is optional (`GENERATE_MOCK_DATA` env var)
   - ✅ Migrations run automatically during build
   - ✅ Build fails if migrations fail

### 🚨 Critical Problems

#### Problem 1: Migration 001 is a Nuclear Weapon

**File:** `apps/backend/migrations/001_fresh_mvp_schema.sql:8`

```sql
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
```

**Impact:** Deletes EVERYTHING (all tables, data, indexes, functions)

**Why it exists:** Development convenience - fresh start for local testing

**Why it's dangerous:**
- If migration tracking fails, this runs on production
- No way to detect existing data before running
- Can't be rolled back (data is gone)

#### Problem 2: Migration 004 is Also Destructive

**File:** `apps/backend/migrations/004_add_exercise_prescription.sql:9-11`

```sql
DROP TABLE IF EXISTS exercise_logs CASCADE;
DROP TABLE IF EXISTS exercise_prescriptions CASCADE;
DROP TABLE IF EXISTS exercises CASCADE;
```

**Impact:** Deletes specific tables and all their data

**Why it exists:** Schema redesign during development

**Why it's problematic:**
- Any data in those tables is lost
- Not idempotent (can't run twice safely)
- Should have been a rename/migrate pattern instead

#### Problem 3: Production Has No Migration Tracking

**Evidence:**
```bash
# Production database
❌ ERROR: relation "schema_migrations" does not exist

# Local database
✅ schema_migrations table exists with 5 migrations tracked
```

**Why this happened:** Production was created before migration tracking system was implemented

**The danger:**
```
Next deploy → migrate-database.js runs
  → Sees no schema_migrations table
  → Creates schema_migrations table
  → Checks which migrations are applied: NONE
  → Runs ALL migrations including 001
  → Migration 001: DROP SCHEMA CASCADE
  → 💀 ALL PRODUCTION DATA DELETED
```

---

## Risk Assessment Matrix

| Scenario | Likelihood | Impact | Risk Level | Mitigation |
|----------|-----------|--------|------------|------------|
| Deploy without bootstrap | High | Critical | 🚨 **CRITICAL** | Bootstrap before deploy |
| Migration file modified | Low | Medium | ⚠️ Medium | Checksum catches it |
| New additive migration | N/A | Low | ✅ Safe | Existing system handles well |
| Migration tracking corruption | Low | Critical | 🚨 High | Regular backups + monitoring |
| Rollback needed in production | Medium | High | ⚠️ High | Don't rollback, write fix-forward migration |

---

## Answers to Your Questions

### Q1: "Is our current migration system stable and sustainable?"

**Current state:** ⚠️ **Not sustainable for production**

**Why:**
- Migration 001 is incompatible with production (too destructive)
- No safe bootstrap path for existing databases
- Mix of destructive and additive migrations
- Production database unprotected

**Fix required:** Bootstrap production + retire migration 001

---

### Q2: "Will future migrations work without losing data?"

**Answer:** ✅ **YES, IF** you:
1. Bootstrap production migration tracking (protects from re-running 001)
2. All future migrations are additive (no DROP TABLE/SCHEMA)
3. Follow patterns from migrations 002, 003, 005

**Future migration example (SAFE):**
```sql
-- 006_add_patient_phone_number.sql
ALTER TABLE patients ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);
CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone_number);
```

**Anti-pattern (UNSAFE):**
```sql
-- DON'T DO THIS
DROP TABLE patients CASCADE;
CREATE TABLE patients (...);
```

---

### Q3: "Will our current migration system maintain deployed data?"

**Current answer:** 🚨 **NO** - next deploy will wipe production

**After bootstrap:** ✅ **YES** - system will maintain data correctly

**Long-term:** ✅ **YES** - if you follow additive migration patterns

---

### Q4: "How can we get data locally to test with?"

**Answer:** Use the mock data generation script

```bash
# Option 1: Full reset (deletes everything, regenerates)
DATABASE_URL="postgresql://localhost/physio_ai" bash scripts/reset-local-database.sh

# Option 2: Just add mock data (to existing schema)
DATABASE_URL="postgresql://localhost/physio_ai" node scripts/generate-mvp-mock-data.js
```

**What you get:**
- 1 demo organization (Pilot Physical Therapy)
- 3 users (admin, clinician, patient)
- 3 patients with medical history
- 3 active cases (ACL, frozen shoulder, hip replacement)
- 4 ROM sessions with SOAP notes
- 3 exercise prescriptions (multi-exercise programs)
- 15 exercise session logs (compliance tracking)
- HIPAA audit logs

**Credentials:**
```
Admin:     admin@pilotpt.com / demo123
Clinician: drsmith@pilotpt.com / demo123
Patient:   jane.doe@example.com / demo123
```

---

## Recommended Action Plan

### 🚨 CRITICAL: Do Before Next Deploy (30 minutes)

**Step 1: Test bootstrap script locally**
```bash
# Create a copy of your production schema (no data needed)
pg_dump $PRODUCTION_DATABASE_URL --schema-only > prod-schema.sql

# Create test database
createdb physio_test
psql physio_test < prod-schema.sql

# Test bootstrap (dry run first)
DATABASE_URL="postgresql://localhost/physio_test" node scripts/safe-bootstrap-production.js

# If dry run looks good, execute
DATABASE_URL="postgresql://localhost/physio_test" node scripts/safe-bootstrap-production.js --execute
```

**Step 2: Apply bootstrap to production**
```bash
# Take database backup first!
pg_dump $PRODUCTION_DATABASE_URL > backup-before-bootstrap.sql

# Dry run to review changes
DATABASE_URL="$PRODUCTION_DATABASE_URL" node scripts/safe-bootstrap-production.js

# Execute bootstrap
DATABASE_URL="$PRODUCTION_DATABASE_URL" node scripts/safe-bootstrap-production.js --execute

# Verify
DATABASE_URL="$PRODUCTION_DATABASE_URL" bash scripts/check-migration-status.sh
```

**Step 3: Deploy code**
```bash
# Now safe to deploy
git push origin main  # or however you deploy
```

---

### 📅 SHORT-TERM: Within 1-2 Weeks

#### 1. Add Safety Guard to Migration 001

Even with bootstrap, add a failsafe:

```sql
-- Add to top of 001_fresh_mvp_schema.sql

-- SAFETY: Only run on empty database
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'organizations'
  ) THEN
    RAISE EXCEPTION 'Migration 001 blocked: Schema already exists. This migration can only run on empty databases.';
  END IF;
END $$;

-- Original migration continues...
DROP SCHEMA IF EXISTS public CASCADE;
-- ...
```

#### 2. Document Migration Patterns

Create `docs/MIGRATION_GUIDELINES.md`:
- ✅ Use `IF NOT EXISTS` for CREATE statements
- ✅ Use `IF EXISTS` for DROP statements
- ✅ Make migrations idempotent
- ❌ Never `DROP SCHEMA CASCADE`
- ❌ Never `TRUNCATE ... CASCADE`
- ❌ Never destructive operations in production migrations

#### 3. Add Pre-commit Hook

Create `.git/hooks/pre-commit`:
```bash
#!/bin/bash
# Lint migration files for dangerous patterns

if git diff --cached --name-only | grep -q "migrations/.*\.sql$"; then
  echo "Checking migrations for dangerous patterns..."

  if git diff --cached | grep -E "DROP SCHEMA.*CASCADE"; then
    echo "❌ Migration contains 'DROP SCHEMA CASCADE' - blocked!"
    exit 1
  fi

  echo "✅ Migration safety check passed"
fi
```

---

### 🎯 LONG-TERM: Production-Grade System

#### 1. Retire Migration 001

**Goal:** Make all migrations safe to run on any database state

**Approach:**
```
migrations/
  archive/
    001_fresh_mvp_schema.sql.RETIRED  # Move here, never runs
  001_create_organizations.sql        # New: just organizations table
  002_create_users.sql                # New: just users table
  003_create_patients.sql             # New: just patients table
  ... (break into 10+ small migrations)
  011_add_cases_table.sql             # Old 002, renumbered
  012_add_rom_keyframes.sql           # Old 003, renumbered
  ...
```

**Migration:**
- Mark old 001 as "retired" in schema_migrations
- New installations run new 001-010 (additive only)
- Existing databases skip new 001-010 (tables already exist)

#### 2. Separate Schema from Seeds

```
apps/backend/
  migrations/          # Schema changes only
    001_*.sql
    002_*.sql
  seeds/              # Test data (never in production)
    001_demo_org.sql
    002_demo_users.sql
```

**Benefits:**
- Clear separation of concerns
- Seeds can be deleted/regenerated freely
- No confusion about what runs in production

#### 3. Add Schema Introspection

Create `scripts/introspect-schema.js`:
```javascript
// Detects current database state
// Compares to expected state from migrations
// Recommends bootstrap or migration actions
// Generates SQL to fix discrepancies
```

#### 4. Add Integration Tests

```javascript
// tests/migrations.test.js
describe('Migration System', () => {
  it('should handle empty database', async () => {
    // Run all migrations on empty DB
    // Verify final state
  });

  it('should handle production bootstrap', async () => {
    // Create prod-like schema
    // Bootstrap tracking
    // Verify no migrations run
  });

  it('should apply new migrations incrementally', async () => {
    // Start with migrations 001-005 applied
    // Add new migration 006
    // Verify only 006 runs
  });
});
```

---

## Best Practices for Future Migrations

### ✅ DO

```sql
-- Additive (safe)
ALTER TABLE patients ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

-- Idempotent (safe to run multiple times)
CREATE TABLE IF NOT EXISTS new_table (...);
CREATE INDEX IF NOT EXISTS idx_name ON table(column);

-- Rename with migration (preserves data)
ALTER TABLE old_name RENAME TO new_name;

-- Add column with default (backfills existing rows)
ALTER TABLE patients ADD COLUMN status VARCHAR(20) DEFAULT 'active';
```

### ❌ DON'T

```sql
-- Never drop entire schema
DROP SCHEMA public CASCADE;

-- Avoid dropping tables with data
DROP TABLE patients CASCADE;  -- unless you're 100% sure

-- Avoid truncate cascade
TRUNCATE TABLE patients CASCADE;

-- Don't delete all records
DELETE FROM patients WHERE 1=1;
```

### 🤔 MAYBE (with caution)

```sql
-- Rename column (safe if no app code depends on old name)
ALTER TABLE patients RENAME COLUMN old_name TO new_name;

-- Drop column (safe if not used by app)
ALTER TABLE patients DROP COLUMN deprecated_field;

-- Drop table (safe if confirmed empty and unused)
DROP TABLE IF EXISTS temp_import_staging;
```

---

## Monitoring & Alerts

### Production Migration Monitoring

Add to your deployment monitoring:

```javascript
// After migration runs in production
const migrationStatus = await query(`
  SELECT
    COUNT(*) as total_migrations,
    MAX(applied_at) as last_migration_time,
    SUM(execution_time_ms) as total_execution_time_ms
  FROM schema_migrations
`);

// Alert if:
// - Migration took > 30 seconds
// - New migration applied (send notification)
// - Migration count decreased (table was dropped!)
```

### Weekly Health Check

```bash
# Run weekly to verify integrity
node scripts/safe-bootstrap-production.js  # Dry run
# Should show "Bootstrap already completed"
# Should show no checksum warnings
```

---

## Rollback Strategy

### ❌ Don't: Rollback Production Migrations

**Why:**
- Data may have been modified after migration
- Rollback might lose data
- Complex migrations can't be cleanly reversed

### ✅ Do: Fix-Forward Pattern

**If migration causes issues:**
1. Keep the migration applied
2. Write a NEW migration to fix the problem
3. Deploy the fix

**Example:**
```sql
-- Migration 006 accidentally removed a column
ALTER TABLE patients DROP COLUMN important_field;

-- Fix: Migration 007 adds it back
ALTER TABLE patients ADD COLUMN important_field TEXT;
```

---

## Summary

| Aspect | Current State | After Bootstrap | Long-Term Goal |
|--------|--------------|-----------------|----------------|
| **Production Safety** | 🚨 At risk | ⚠️ Protected | ✅ Bulletproof |
| **Migration Tracking** | ❌ None | ✅ Enabled | ✅ Comprehensive |
| **Migration 001** | 💣 Time bomb | 🛡️ Won't re-run | 🗑️ Retired |
| **Future Migrations** | ⚠️ Works but risky | ✅ Safe | ✅ Best practices |
| **Local Development** | ✅ Works | ✅ Works | ✅ Streamlined |
| **Rollback Support** | ⚠️ Partial | ⚠️ Partial | ✅ Fix-forward |

---

## Next Steps Checklist

- [ ] Read this document thoroughly
- [ ] Test bootstrap script on local copy of production
- [ ] Schedule maintenance window for production bootstrap
- [ ] Take production database backup
- [ ] Run bootstrap on production
- [ ] Verify bootstrap with check-migration-status.sh
- [ ] Deploy code (migrations will skip already-applied)
- [ ] Add safety guard to migration 001
- [ ] Document migration guidelines for team
- [ ] Add pre-commit hook for migration linting
- [ ] Plan long-term migration system improvements

---

## Questions or Concerns?

If you're unsure about any step:
1. Test on local copy of production schema first
2. Run dry-run mode (default for bootstrap script)
3. Review generated SQL before executing
4. Take database backup before any production changes
5. Consider a maintenance window for first bootstrap

**Remember:** The bootstrap script is designed to be safe - it uses transactions, has dry-run mode, and includes safety checks. Test it locally first to build confidence.
