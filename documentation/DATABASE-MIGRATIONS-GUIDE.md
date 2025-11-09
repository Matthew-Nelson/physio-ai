# Database Migrations Guide for Physio AI

**Last Updated**: 2025-11-09
**Audience**: Backend engineers, database administrators, product managers

This guide explains how database migrations work in Physio AI, how to create them, and best practices for managing schema changes.

---

## Table of Contents

1. [What are Database Migrations?](#what-are-database-migrations)
2. [Why Not One Schema File?](#why-not-one-schema-file)
3. [How Migrations Work in Physio AI](#how-migrations-work-in-physio-ai)
4. [Migration Files Explained](#migration-files-explained)
5. [Creating New Migrations](#creating-new-migrations)
6. [Migration 006: FHIR Baseline (Clean Slate)](#migration-006-fhir-baseline-clean-slate)
7. [Best Practices](#best-practices)
8. [Rollback Strategies](#rollback-strategies)
9. [Common Patterns](#common-patterns)

---

## What are Database Migrations?

**Database migrations are version-controlled schema changes** that transform your database from one state to another.

Think of migrations like Git commits for your database schema:
- Each migration is a numbered file (001, 002, 003...)
- Each migration runs **once** and is tracked
- Migrations are **ordered** and run sequentially
- Migrations can be **rolled back** (with proper planning)

### Example: Evolution of a Table

```sql
-- Migration 001: Initial patients table
CREATE TABLE patients (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255)
);

-- Migration 002: Add phone number
ALTER TABLE patients ADD COLUMN phone VARCHAR(20);

-- Migration 003: Add date of birth
ALTER TABLE patients ADD COLUMN date_of_birth DATE;
```

Each migration builds on the previous one, creating a **history** of schema changes.

---

## Why Not One Schema File?

**Short answer**: You can't safely modify a production database schema by replacing it with a new file.

### The Problem with "One Schema File"

Imagine you have a production database with 10,000 patients:

```sql
-- Current production schema (schema-v1.sql)
CREATE TABLE patients (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255)
);
```

Now you want to add a `phone` column. With "one schema file" approach:

```sql
-- New schema file (schema-v2.sql)
CREATE TABLE patients (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(20)  -- NEW COLUMN
);
```

**How do you apply this?**

1. **Option A: Drop and recreate table** ❌
   ```sql
   DROP TABLE patients;  -- ❌ DELETES ALL 10,000 PATIENTS!
   CREATE TABLE patients (...);
   ```
   **Result**: All data lost. Not acceptable.

2. **Option B: Manual ALTER command** ⚠️
   ```sql
   ALTER TABLE patients ADD COLUMN phone VARCHAR(20);
   ```
   **Problem**: You have to manually figure out what changed between v1 and v2 schemas. Error-prone and doesn't scale.

3. **Option C: Migrations** ✅
   ```sql
   -- Migration 002_add_phone.sql
   ALTER TABLE patients ADD COLUMN phone VARCHAR(20);
   ```
   **Result**: Schema updated, all data preserved, change is tracked.

### Why Migrations Win

| Approach | Preserves Data | Version Control | Automated | Rollback-able |
|----------|----------------|----------------|-----------|---------------|
| Drop & Recreate | ❌ No | ❌ No | ✅ Yes | ❌ No |
| Manual ALTER | ✅ Yes | ❌ No | ❌ No | ❌ Hard |
| **Migrations** | ✅ **Yes** | ✅ **Yes** | ✅ **Yes** | ✅ **Yes** |

---

## How Migrations Work in Physio AI

### Current Setup

**Location**: `apps/backend/migrations/`

**Migration Files** (as of 2025-11-09):
```
apps/backend/migrations/
├── 001_initial_tables.sql          # Organizations, users, patients, cases
├── 002_rom_sessions.sql            # ROM sessions and keyframes
├── 003_appointments.sql            # Appointments and scheduling
├── 004_exercises_refactor.sql      # Exercise system (replaced old structure)
├── 005_indexes_and_constraints.sql # Performance indexes
└── 006_fhir_baseline.sql           # FHIR baseline refactor (NEW - 2025-11-09)
```

**Migration Runner**: `apps/backend/migrate-database.js`

**Execution**: Migrations run automatically during `npm run build:backend`

### Migration Tracking ✅ IMPLEMENTED

**Current State** (as of 2025-11-09):
- Migrations tracked via `schema_migrations` table (auto-created by migrate-database.js)
- Migrations run **alphabetically** by filename
- Already-applied migrations are **skipped automatically**
- Transaction-based execution (rollback on failure)
- Checksum validation (detects file changes after application)

**Schema Migrations Table**:
```sql
CREATE TABLE schema_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) UNIQUE NOT NULL,
  checksum VARCHAR(64) NOT NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  execution_time_ms INTEGER NOT NULL,
  applied_by VARCHAR(255) DEFAULT 'system'
);
```

**How It Works**:
- `migrate-database.js` auto-creates tracking table on first run
- Each migration is recorded with filename, checksum, timestamp, execution time
- On subsequent runs, already-applied migrations are skipped
- Checksums validate that migration files haven't changed after being applied

---

## Migration Files Explained

### Migration 001: Initial Tables

**Purpose**: Bootstrap database with core tables
**Tables Created**: organizations, users, patients, cases, audit_logs, user_sessions

**Key Insight**: This is the "starting point" - everything begins here.

### Migration 002: ROM Sessions

**Purpose**: Add ROM (Range of Motion) analysis feature
**Tables Created**: rom_sessions, rom_keyframes

**Note**: This migration is **replaced** by Migration 006 (rom_sessions → observations, rom_keyframes → media_attachments).

### Migration 003: Appointments

**Purpose**: Add scheduling system
**Tables Created**: appointments

**Note**: Migration 006 adds `encounter_id` column to link appointments to encounters.

### Migration 004: Exercises Refactor

**Purpose**: Refactor exercise system
**Pattern**: **BREAKING CHANGE** - Drops old tables and recreates

```sql
-- Migration 004 pattern
DROP TABLE IF EXISTS exercise_logs CASCADE;
DROP TABLE IF EXISTS exercise_prescriptions CASCADE;
DROP TABLE IF EXISTS exercises CASCADE;

-- Then recreates with new structure
CREATE TABLE exercises (...);
```

**Important**: This shows the pattern of "start fresh" when structure is fundamentally wrong. Only safe at MVP stage with no production data.

### Migration 005: Indexes and Constraints

**Purpose**: Performance optimization
**Changes**: Adds indexes for common queries, foreign key constraints

**Key Insight**: Performance migrations can be added **after** functionality is working.

### Migration 006: FHIR Baseline (NEW - 2025-11-09)

**Purpose**: **CLEAN SLATE REFACTOR** - FHIR-aligned baseline + 9 missing structures
**Size**: ~1,500 lines (largest migration)

**What It Does**:
1. **Refactors ROM**: rom_sessions → observations (generic), rom_keyframes → media_attachments (generic)
2. **Adds 9 baseline FHIR resources**: encounters, conditions, allergy_intolerances, medications, goals, coverage, observations, media_attachments, care_plans, care_teams, functional_assessments
3. **Backup existing data**: Creates backup tables (rom_sessions_backup_20251109, rom_keyframes_backup_20251109)
4. **Alters existing tables**: Adds encounter_id to appointments, primary_coverage_id to cases
5. **Comprehensive indexes**: Performance indexes for all new tables

**Why Clean Slate?**
- MVP phase, no production data
- Adding 9 tables anyway (perfect time for refactoring)
- ROM confusion (session table mixing measurements + SOAP + ML analysis)
- Future-proof with FHIR alignment

See [Migration 006: FHIR Baseline (Clean Slate)](#migration-006-fhir-baseline-clean-slate) section below for details.

---

## Creating New Migrations

### Step 1: Decide What Changes

Ask yourself:
- Am I adding a new table? (CREATE TABLE)
- Am I adding a column to existing table? (ALTER TABLE ADD COLUMN)
- Am I changing a column type? (ALTER TABLE ALTER COLUMN)
- Am I adding an index? (CREATE INDEX)
- Am I dropping something? (DROP TABLE / DROP COLUMN) ⚠️ **DANGEROUS**

### Step 2: Number Your Migration

**Convention**: `00X_description.sql`

**Next Available**: `007` (as of 2025-11-09)

**Naming Examples**:
- `007_add_provider_table.sql`
- `008_add_patient_insurance_column.sql`
- `009_create_messaging_tables.sql`

### Step 3: Write the Migration

**Template**:
```sql
-- ============================================================================
-- Migration 007: [Short Description]
-- Date: YYYY-MM-DD
-- Description: [Detailed explanation of what this migration does and why]
-- ============================================================================

BEGIN;

-- Your changes here
CREATE TABLE example (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ...
);

-- Verification (optional but recommended)
DO $$
BEGIN
  -- Check that table was created
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'example') THEN
    RAISE EXCEPTION 'Migration failed: example table not created';
  END IF;
END $$;

COMMIT;
```

### Step 4: Test Locally

**ALWAYS test migrations on a local database copy first!**

```bash
# 1. Backup your local database
pg_dump physio_ai > backup_before_migration.sql

# 2. Run migration
npm run build:backend

# 3. Verify changes
psql physio_ai -c "\dt"  # List tables
psql physio_ai -c "SELECT * FROM your_new_table LIMIT 5;"

# 4. If migration fails, restore backup
psql physio_ai < backup_before_migration.sql
```

### Step 5: Create Rollback Plan

**For every migration, document how to reverse it.**

**Example**:
```sql
-- Migration 007: Add provider table
CREATE TABLE providers (...);

-- Rollback (separate file: 007_rollback.sql):
DROP TABLE providers CASCADE;
```

**Store rollback in comments or separate file.**

---

## Migration 006: FHIR Baseline (Clean Slate)

Migration 006 is special - it's a **clean slate refactor** at MVP stage.

### What is a "Clean Slate" Migration?

**Clean Slate** = Drop existing tables and recreate with better structure.

**When it's OK**:
- ✅ MVP phase with no production data
- ✅ Fundamental architecture change needed (e.g., FHIR alignment)
- ✅ Adding many new tables anyway (9 in this case)
- ✅ Existing structure causes confusion (ROM sessions mixing concerns)

**When it's NOT OK**:
- ❌ Production system with real patient data
- ❌ Minor schema changes (use ALTER TABLE instead)

### Migration 006 Structure

```sql
-- STEP 1: BACKUP (for rollback capability)
CREATE TABLE rom_sessions_backup_20251109 AS SELECT * FROM rom_sessions;
CREATE TABLE rom_keyframes_backup_20251109 AS SELECT * FROM rom_keyframes;

-- STEP 2: DROP TABLES BEING REFACTORED
DROP TABLE IF EXISTS rom_keyframes CASCADE;
DROP TABLE IF EXISTS rom_sessions CASCADE;

-- STEP 3: CREATE CORE FHIR BASELINE RESOURCES
-- (14 new tables)
CREATE TABLE encounters (...);
CREATE TABLE conditions (...);
CREATE TABLE allergy_intolerances (...);
CREATE TABLE medications (...);
CREATE TABLE goals (...);
CREATE TABLE coverage (...);
CREATE TABLE observations (...);        -- Replaces rom_sessions (generic)
CREATE TABLE media_attachments (...);   -- Replaces rom_keyframes (generic)
CREATE TABLE care_plans (...);
CREATE TABLE care_plan_goals (...);
CREATE TABLE care_plan_conditions (...);
CREATE TABLE care_teams (...);
CREATE TABLE care_team_members (...);
CREATE TABLE functional_assessments (...);

-- STEP 4: ALTER EXISTING TABLES
ALTER TABLE appointments ADD COLUMN encounter_id UUID REFERENCES encounters(id);
ALTER TABLE cases ADD COLUMN primary_coverage_id UUID REFERENCES coverage(id);

-- STEP 5: CREATE INDEXES
CREATE INDEX idx_encounters_patient ON encounters(patient_id);
-- ... 50+ indexes for all new tables

-- STEP 6: VERIFICATION QUERIES
DO $$
BEGIN
  -- Verify all expected tables created
  IF NOT EXISTS (...) THEN
    RAISE EXCEPTION 'Migration failed';
  END IF;
END $$;
```

### Why Observations Table Replaces ROM Sessions

**Old Structure (rom_sessions)**:
```sql
CREATE TABLE rom_sessions (
  -- Measurements (Observation concern)
  flexion_degrees DECIMAL(5,2),
  extension_degrees DECIMAL(5,2),

  -- SOAP notes (Encounter concern - should be in encounters!)
  subjective TEXT,
  objective TEXT,
  assessment TEXT,
  plan TEXT,

  -- ML analysis (Feature-specific implementation detail)
  keypoints JSONB,
  ml_analysis JSONB,

  -- Wrong linkage (should link to encounter, not case)
  case_id UUID  -- ❌ Should be encounter_id!
);
```

**Problems**:
1. **Violates Single Responsibility Principle**: One table doing 3 different jobs
2. **Not FHIR-aligned**: ROM should be Observation, SOAP should be part of Encounter
3. **Feature bleed**: ML analysis details in core schema
4. **Wrong relationships**: Linked to cases (episodes) instead of encounters (visits)

**New Structure (observations + media_attachments)**:
```sql
-- Generic observations table (FHIR-aligned)
CREATE TABLE observations (
  -- Observation details
  observation_type VARCHAR(100),  -- 'rom', 'vital-signs', 'functional-assessment'
  loinc_code VARCHAR(20),         -- Standard medical coding
  value_quantity DECIMAL(10,2),   -- Measurement value
  value_unit VARCHAR(50),          -- Unit (degrees, mmHg, etc.)
  components JSONB,                -- Multi-part (flexion + extension)

  -- Context
  body_site VARCHAR(100),          -- 'right-knee', 'lumbar-spine'
  method VARCHAR(100),             -- 'goniometer', 'mediapipe'

  -- Correct linkage
  encounter_id UUID REFERENCES encounters(id),  -- ✅ Linked to visit!

  -- No SOAP fields (those belong in encounters table)
  -- No ML analysis (that's in media_attachments)
);

-- Generic media attachments (FHIR-aligned)
CREATE TABLE media_attachments (
  -- What resource is this attached to?
  resource_type VARCHAR(50),      -- 'observation', 'encounter', 'patient'
  resource_id UUID,               -- Foreign key to the resource

  -- Attachment details
  attachment_type VARCHAR(50),    -- 'video-keyframes', 'image', 'pdf'
  encrypted_data JSONB,           -- For keyframes

  -- Works for ROM and ANY future feature needing attachments
);
```

**Benefits**:
1. ✅ **Separation of Concerns**: Observations = measurements, Media = attachments, Encounters = SOAP
2. ✅ **FHIR-Compliant**: Directly maps to FHIR Observation resource
3. ✅ **Generic**: Works for ROM, vitals, labs, functional assessments (future-proof)
4. ✅ **Correct Relationships**: Observations linked to encounters (visits) not cases (episodes)

### Data Migration Strategy (Optional: Future Migration)

Migration 006 creates backup tables but doesn't migrate data automatically. If you have production ROM data to migrate, create a future migration (e.g., 007 or later) to handle data migration:

```sql
-- Example: Data migration from rom_sessions_backup to observations
INSERT INTO observations (
  patient_id,
  encounter_id,  -- Need to create encounters first!
  observation_type,
  components,
  body_site,
  ...
)
SELECT
  patient_id,
  NULL,  -- TODO: Create encounter from appointment
  'rom',
  jsonb_build_array(
    jsonb_build_object('type', 'flexion', 'value', flexion_degrees),
    jsonb_build_object('type', 'extension', 'value', extension_degrees)
  ),
  body_site,
  ...
FROM rom_sessions_backup_20251109;
```

**Why separate migration?**
- Migration 006 is already 1,500 lines (complex enough)
- Data migration requires business logic (create encounters, link to appointments)
- Can be tested thoroughly before running on production (when we have production data)

---

## Best Practices

### 1. Make Migrations Idempotent (When Possible)

**Idempotent** = Can run multiple times without errors or side effects.

**Good (Idempotent)**:
```sql
CREATE TABLE IF NOT EXISTS patients (...);
ALTER TABLE patients ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
```

**Bad (Not Idempotent)**:
```sql
CREATE TABLE patients (...);  -- Fails if table already exists
ALTER TABLE patients ADD COLUMN phone VARCHAR(20);  -- Fails if column exists
```

### 2. Use Transactions

Wrap migrations in BEGIN/COMMIT to ensure all-or-nothing execution:

```sql
BEGIN;

CREATE TABLE foo (...);
CREATE TABLE bar (...);

COMMIT;  -- Only commits if all statements succeed
```

If any statement fails, entire transaction rolls back.

### 3. Add Comments

Future you (and your team) will thank you:

```sql
-- Add phone column to support SMS notifications (Story #123)
ALTER TABLE patients ADD COLUMN phone VARCHAR(20);
```

### 4. Create Indexes After Data

For large tables, create indexes **after** inserting data:

```sql
-- Insert data first
INSERT INTO large_table SELECT * FROM source_table;

-- Then create index
CREATE INDEX idx_large_table_user_id ON large_table(user_id);
```

Faster than creating index first and updating it row-by-row.

### 5. Test Rollback Procedure

If you document a rollback, **test it**:

```bash
# 1. Apply migration
npm run build:backend

# 2. Apply rollback
psql physio_ai < 007_rollback.sql

# 3. Verify rollback worked
psql physio_ai -c "SELECT * FROM dropped_table;"  # Should error
```

### 6. Never Edit Old Migrations

Once a migration has run in **any environment** (dev, staging, production), **never edit it**.

**Why?** Other developers or environments may have already run it. Editing creates inconsistencies.

**Instead**: Create a new migration to fix the issue.

**Example**:
```sql
-- Migration 007: Add email column
ALTER TABLE patients ADD COLUMN email VARCHAR(255);

-- OOPS! Forgot to add NOT NULL constraint

-- ❌ DON'T edit migration 007
-- ✅ DO create migration 008
-- Migration 008: Add NOT NULL constraint to email
ALTER TABLE patients ALTER COLUMN email SET NOT NULL;
```

### 7. Keep Migrations Small

**Prefer**: Many small migrations over one giant migration.

**Good**:
- `007_add_provider_table.sql`
- `008_add_provider_indexes.sql`
- `009_migrate_provider_data.sql`

**Bad**:
- `007_add_entire_provider_system.sql` (200 lines, does everything)

**Why?** Small migrations are easier to review, test, and rollback.

---

## Rollback Strategies

### Strategy 1: Document Rollback in Comments

```sql
-- Migration 007: Add provider table
CREATE TABLE providers (
  id UUID PRIMARY KEY,
  name VARCHAR(255)
);

-- ROLLBACK:
-- DROP TABLE providers CASCADE;
```

### Strategy 2: Separate Rollback File

```
migrations/
├── 007_add_provider_table.sql
└── 007_rollback.sql
```

### Strategy 3: Backup Tables (Like Migration 006)

```sql
-- Backup before drop
CREATE TABLE old_table_backup AS SELECT * FROM old_table;

-- Drop table
DROP TABLE old_table;

-- Create new table
CREATE TABLE old_table (...);

-- ROLLBACK:
-- DROP TABLE old_table;
-- CREATE TABLE old_table AS SELECT * FROM old_table_backup;
```

### What CAN'T Be Rolled Back

Some migrations are **irreversible without data loss**:

```sql
-- ❌ Can't rollback without losing new data:
ALTER TABLE patients DROP COLUMN old_column;

-- ❌ Can't rollback without losing precision:
ALTER TABLE patients ALTER COLUMN age TYPE INTEGER;  -- Was DECIMAL

-- ❌ Can't rollback without losing records:
DELETE FROM patients WHERE status = 'inactive';
```

**Solution**: Don't do destructive migrations on production data. Use feature flags to deprecate instead.

---

## Common Patterns

### Pattern 1: Add Column with Default

```sql
ALTER TABLE patients ADD COLUMN phone VARCHAR(20) DEFAULT NULL;
```

Safe - adds column, all existing rows get NULL.

### Pattern 2: Add NOT NULL Column (Requires Default)

```sql
ALTER TABLE patients ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'active';
```

Safe - all existing rows get 'active'.

### Pattern 3: Rename Column

```sql
ALTER TABLE patients RENAME COLUMN old_name TO new_name;
```

**Warning**: Breaks application code! Coordinate with code deployment.

### Pattern 4: Change Column Type

```sql
-- For compatible types (VARCHAR to TEXT)
ALTER TABLE patients ALTER COLUMN notes TYPE TEXT;

-- For incompatible types (requires USING)
ALTER TABLE patients ALTER COLUMN age TYPE INTEGER USING age::INTEGER;
```

**Warning**: Can fail if data doesn't convert. Test thoroughly!

### Pattern 5: Add Foreign Key

```sql
-- Add column first
ALTER TABLE appointments ADD COLUMN patient_id UUID;

-- Populate data (if needed)
UPDATE appointments SET patient_id = ...;

-- Add foreign key constraint
ALTER TABLE appointments ADD CONSTRAINT fk_appointments_patient
  FOREIGN KEY (patient_id) REFERENCES patients(id);
```

### Pattern 6: Create Index Concurrently (For Large Tables)

```sql
-- Regular index creation locks table (blocks writes)
CREATE INDEX idx_patients_email ON patients(email);

-- Concurrent index creation doesn't lock table
CREATE INDEX CONCURRENTLY idx_patients_email ON patients(email);
```

Use CONCURRENTLY for production databases with active traffic.

---

## Summary: Key Takeaways

1. **Migrations are version control for database schema** - Each numbered file is a schema change that runs once and is tracked.

2. **Can't use "one schema file"** - Production databases can't be dropped and recreated. Migrations preserve data while evolving schema.

3. **Physio AI uses sequential numbered migrations** - Currently files 001-006, run alphabetically, no tracking table yet (future enhancement).

4. **Migration 006 is a clean slate refactor** - Only safe at MVP stage with no production data. Refactors ROM into FHIR-aligned observations + media_attachments, adds 9 baseline structures.

5. **Always test migrations locally first** - Backup database, run migration, verify changes, test rollback.

6. **Never edit old migrations** - Once run, they're immutable. Create new migrations to fix issues.

7. **Make migrations idempotent when possible** - Use IF NOT EXISTS, IF EXISTS to allow safe re-runs.

8. **Document rollback procedures** - Every migration should have a rollback plan (even if it's "not reversible").

---

## Next Steps

**For this project**:
1. ✅ Migration 006 implemented (FHIR baseline + 14 new tables)
2. ✅ Migration 006 applied locally (28 tables total)
3. ✅ Migration tracking system implemented (schema_migrations table auto-created)
4. 📋 Optional: Create data migration from rom_sessions_backup → observations (if needed for production data)
5. 📚 Document migration conventions in CONTRIBUTING.md (future enhancement)

**For developers**:
- Read this guide before creating migrations
- Always backup before running migrations
- Test rollback procedures
- Keep migrations small and focused
- Document the "why" not just the "what"

**For product managers**:
- Understand that migrations preserve production data (unlike "starting fresh")
- Clean slate migrations only safe at MVP stage
- Plan for migration testing time before production deployments
- Be aware of deployment coordination (code + database must match)
