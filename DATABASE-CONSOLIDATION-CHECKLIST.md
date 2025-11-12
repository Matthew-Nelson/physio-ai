# Database Consolidation Master Checklist

**Goal:** Consolidate migrations 001-017 into a single, 100% USCDI v3 compliant baseline

**Date Started:** 2025-11-09
**Status:** 🟡 In Progress

---

## 📋 Pre-Flight Checklist

### ✅ Prerequisites
- [ ] **Backup current database** (if any data exists)
  ```bash
  pg_dump physio_ai > backup_pre_consolidation_$(date +%Y%m%d).sql
  ```
- [ ] **Verify PostgreSQL is running**
  ```bash
  psql --version  # Should be 14+
  pg_isready      # Should return "accepting connections"
  ```
- [ ] **Confirm you're ready to destroy existing database**
  - ⚠️ **This will DELETE ALL DATA**
  - ⚠️ **No production data should exist**
  - [ ] I confirm: No production data exists
  - [ ] I confirm: I have backups of anything I need

---

## Phase 1: Archive Old Migrations ✅

**Goal:** Move old migrations to archive, create history document

### Step 1.1: Create Archive Structure
- [ ] Create archive directory
  ```bash
  cd /Users/matthewnelson/Workspace/physio-ai/apps/backend
  mkdir -p migrations/archive
  ```

### Step 1.2: Move Old Migrations
- [ ] Move migrations 001-017 to archive
  ```bash
  cd migrations
  mv 001_* 002_* 003_* 004_* 005_* 006_* 007_* 008_* 009_* 010_* 011_* 012_* 013_* 014_* 015_* 016_* 017_* archive/ 2>/dev/null || true
  ```

- [ ] Verify archive contents
  ```bash
  ls -la archive/
  # Should show 001-017 SQL files
  ```

### Step 1.3: Create Migration History Document
- [ ] Document will be created automatically (see Phase 2)

**Verification:**
- [ ] `migrations/archive/` contains old migrations
- [ ] `migrations/` directory is now empty (except archive/)

---

## Phase 2: Generate New Baseline Migration ✅

**Goal:** Create consolidated `001_uscdi_v3_complete_baseline.sql`

### Step 2.1: Generate Consolidated Migration
- [ ] **Action Required:** Tell Claude to generate the file
  - Say: "Generate 001_uscdi_v3_complete_baseline.sql"

- [ ] File will be created at: `apps/backend/migrations/001_uscdi_v3_complete_baseline.sql`

### Step 2.2: Generate Migration History Document
- [ ] **Action Required:** Tell Claude to generate MIGRATION_HISTORY.md
  - Say: "Generate MIGRATION_HISTORY.md"

- [ ] File will be created at: `apps/backend/migrations/archive/MIGRATION_HISTORY.md`

### Step 2.3: Generate Verification Script
- [ ] **Action Required:** Tell Claude to generate verification script
  - Say: "Generate verify-database-schema.js"

- [ ] File will be created at: `apps/backend/scripts/verify-database-schema.js`

**Verification:**
- [ ] `migrations/001_uscdi_v3_complete_baseline.sql` exists
- [ ] File is ~3500-4000 lines
- [ ] Contains "USCDI v3 Complete Baseline" in header
- [ ] `archive/MIGRATION_HISTORY.md` exists
- [ ] `scripts/verify-database-schema.js` exists

---

## Phase 3: Update Documentation ✅

**Goal:** Update CLAUDE.md and other docs to reflect new structure

### Step 3.1: Update Root CLAUDE.md
- [ ] **Action Required:** Tell Claude to update CLAUDE.md
  - Say: "Update CLAUDE.md to reflect new migration structure"

### Step 3.2: Update Backend CLAUDE.md
- [ ] **Action Required:** Tell Claude to update apps/backend/CLAUDE.md
  - Say: "Update apps/backend/CLAUDE.md migration section"

### Step 3.3: Review Documentation Changes
- [ ] Read updated CLAUDE.md changes
- [ ] Verify migration references are correct
- [ ] Verify table counts match (46 tables)

**Verification:**
- [ ] CLAUDE.md mentions single baseline migration
- [ ] No references to old migrations 001-017
- [ ] Documentation is clear and accurate

---

## Phase 4: Destroy and Recreate Database 🔥

**Goal:** Drop existing database, create fresh one

⚠️ **WARNING: POINT OF NO RETURN** ⚠️

### Step 4.1: Drop Existing Database
- [ ] **Confirm you're ready to proceed**
  - [ ] I have backups (if needed)
  - [ ] I understand all data will be deleted

- [ ] Drop database
  ```bash
  dropdb physio_ai
  ```

- [ ] Verify database is gone
  ```bash
  psql -l | grep physio_ai
  # Should return nothing
  ```

### Step 4.2: Drop Test Database (if exists)
- [ ] Drop test database
  ```bash
  dropdb physio_ai_test 2>/dev/null || true
  ```

### Step 4.3: Create Fresh Databases
- [ ] Create production database
  ```bash
  createdb physio_ai
  ```

- [ ] Create test database
  ```bash
  createdb physio_ai_test
  ```

- [ ] Verify databases exist
  ```bash
  psql -l | grep physio_ai
  # Should show both physio_ai and physio_ai_test
  ```

**Verification:**
- [ ] Old database dropped successfully
- [ ] New databases created
- [ ] Both databases are empty

---

## Phase 5: Run New Migration 🚀

**Goal:** Apply 001_uscdi_v3_complete_baseline.sql to fresh database

### Step 5.1: Run Migration
- [ ] Navigate to backend directory
  ```bash
  cd /Users/matthewnelson/Workspace/physio-ai/apps/backend
  ```

- [ ] Run migration script
  ```bash
  node migrate-database.js
  ```

- [ ] Watch output for errors
  - Should see: "Migration 001 verification: ..."
  - Should see: "✅ Migration 001: USCDI v3 Complete Baseline - Successfully deployed"

### Step 5.2: Check for Errors
- [ ] No SQL errors in output
- [ ] No "EXCEPTION" messages
- [ ] Migration completed successfully

**Verification:**
- [ ] Migration script ran without errors
- [ ] Success message displayed

---

## Phase 6: Verify Database Schema ✅

**Goal:** Confirm 100% USCDI v3 compliance and correct structure

### Step 6.1: Count Tables
- [ ] Count total tables
  ```bash
  psql physio_ai -c "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name NOT LIKE 'pg_%';"
  ```
  - **Expected:** 46 tables

### Step 6.2: Verify Core Tables
- [ ] Check foundation tables exist
  ```bash
  psql physio_ai -c "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;" | grep -E "^(organizations|users|patients|encounters|observations|conditions)$"
  ```
  - Should show: organizations, users, patients, encounters, observations, conditions

### Step 6.3: Verify New Tables (Previously Missing)
- [ ] Check advance_directives exists
  ```bash
  psql physio_ai -c "\d advance_directives"
  ```

- [ ] Check procedures exists
  ```bash
  psql physio_ai -c "\d procedures"
  ```

- [ ] Check specimens exists
  ```bash
  psql physio_ai -c "\d specimens"
  ```

### Step 6.4: Verify USCDI Compliance
- [ ] Verify all required USCDI tables exist
  ```bash
  psql physio_ai -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename IN ('allergy_intolerances', 'care_teams', 'clinical_documents', 'diagnostic_reports', 'immunizations', 'specimens', 'procedures', 'advance_directives', 'provenance') ORDER BY tablename;"
  ```
  - **Expected:** All 9 key USCDI tables present
  - **Note:** USCDI v3 compliance (22/22 data classes) is achieved through table structure, not a tracking table

### Step 6.5: Run Automated Verification Script
- [ ] Run verification script
  ```bash
  node scripts/verify-database-schema.js
  ```

- [ ] Review output
  - Should show: "✅ 100% USCDI v3 Compliance"
  - Should list all 22 data classes as "PASS"

**Verification:**
- [ ] 46 tables exist
- [ ] All core tables present
- [ ] New tables (advance_directives, procedures, specimens, related_persons) exist
- [ ] USCDI compliance = 22/22 (100%)
- [ ] Verification script passes all checks

---

## Phase 7: Verify Foreign Keys & Constraints ✅

**Goal:** Ensure referential integrity and data quality

### Step 7.1: Check Foreign Keys
- [ ] Count foreign key constraints
  ```bash
  psql physio_ai -c "SELECT COUNT(*) as fk_count FROM information_schema.table_constraints WHERE constraint_type = 'FOREIGN KEY';"
  ```
  - **Expected:** ~150+ foreign keys

### Step 7.2: Check organization_id Multi-Tenancy
- [ ] Verify all clinical tables have organization_id
  ```bash
  psql physio_ai -c "
  SELECT table_name
  FROM information_schema.columns
  WHERE table_schema='public'
    AND column_name='organization_id'
  ORDER BY table_name;
  "
  ```
  - **Expected:** ~45+ tables with organization_id

### Step 7.3: Check Indexes
- [ ] Count indexes
  ```bash
  psql physio_ai -c "SELECT COUNT(*) as index_count FROM pg_indexes WHERE schemaname='public';"
  ```
  - **Expected:** ~200+ indexes

### Step 7.4: Verify Check Constraints
- [ ] Check patients.sex constraint
  ```bash
  psql physio_ai -c "\d patients" | grep check_sex
  ```
  - Should show: CHECK (sex IN ('male', 'female', 'other', 'unknown'))

- [ ] Check patients.state constraint
  ```bash
  psql physio_ai -c "\d patients" | grep check_state
  ```
  - Should show: CHECK with all 50 states + territories

**Verification:**
- [ ] Foreign keys exist and reference correct tables
- [ ] organization_id on all clinical tables
- [ ] Indexes created for common queries
- [ ] Check constraints prevent invalid data

---

## Phase 8: Test Migration on Test Database 🧪

**Goal:** Verify migration works on test database too

### Step 8.1: Run Migration on Test DB
- [ ] Set DATABASE_URL to test database
  ```bash
  DATABASE_URL="postgresql://matthewnelson@localhost:5432/physio_ai_test" node migrate-database.js
  ```

### Step 8.2: Verify Test Database
- [ ] Check table count
  ```bash
  psql physio_ai_test -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
  ```
  - **Expected:** Same as production (46 tables)

**Verification:**
- [ ] Test database has same schema as production
- [ ] Migration runs successfully on test database

---

## Phase 9: Run Tests ✅

**Goal:** Ensure existing tests still pass with new schema

### Step 9.1: Run Backend Tests
- [ ] Run all backend tests
  ```bash
  cd /Users/matthewnelson/Workspace/physio-ai
  npm run test:all
  ```

### Step 9.2: Check Test Results
- [ ] All tests pass (or note which fail)
  - **Expected:** 348 tests pass
  - If failures: Document which tests fail and why

### Step 9.3: Run Specific Domain Tests
- [ ] Test patients domain
  ```bash
  npm test -- patients.repository.test.ts
  ```

- [ ] Test auth domain
  ```bash
  npm test -- auth-repositories.test.ts
  ```

**Verification:**
- [ ] All tests pass OR
- [ ] Test failures are documented and understood
- [ ] No unexpected test failures

---

## Phase 10: Update .env and Configuration ✅

**Goal:** Ensure environment variables are correct

### Step 10.1: Verify .env Files
- [ ] Check backend .env
  ```bash
  cat apps/backend/.env | grep DATABASE_URL
  ```
  - Should be: `DATABASE_URL=postgresql://matthewnelson@localhost:5432/physio_ai`

### Step 10.2: Verify Test Configuration
- [ ] Check test DATABASE_URL in scripts
  ```bash
  grep -r "physio_ai_test" apps/backend/
  ```

**Verification:**
- [ ] DATABASE_URL points to correct database
- [ ] Test database URL is configured

---

## Phase 11: Commit Changes 📝

**Goal:** Commit consolidated migration to git

### Step 11.1: Review Changes
- [ ] Check git status
  ```bash
  git status
  ```

### Step 11.2: Stage Changes
- [ ] Stage new migration
  ```bash
  git add apps/backend/migrations/001_uscdi_v3_complete_baseline.sql
  ```

- [ ] Stage archive
  ```bash
  git add apps/backend/migrations/archive/
  ```

- [ ] Stage verification script
  ```bash
  git add apps/backend/scripts/verify-database-schema.js
  ```

- [ ] Stage documentation updates
  ```bash
  git add CLAUDE.md apps/backend/CLAUDE.md DATABASE-CONSOLIDATION-CHECKLIST.md USCDI-COMPLIANCE-AUDIT-REPORT.md
  ```

### Step 11.3: Commit
- [ ] Create commit
  ```bash
  git commit -m "Consolidate migrations 001-017 into USCDI v3 baseline

  - Archive old migrations (001-017) for historical reference
  - Create single baseline: 001_uscdi_v3_complete_baseline.sql
  - Achieve 100% USCDI v3 compliance (22/22 data classes)
  - Fix all architectural issues from audit:
    * Add missing tables: advance_directives, procedures, specimens, related_persons
    * Add missing fields: care_team_members location/telecom, patients.suffix
    * Fix observations.category duplicate add
    * Replace UUID arrays with junction tables
    * Add proper state/sex validation constraints
  - Create 46 tables with full USCDI v3 compliance
  - Add verification script for schema validation
  - Update documentation to reflect new structure

  Breaking Change: This replaces all previous migrations.
  Database must be recreated from scratch.

  USCDI v3 Coverage: 22/22 data classes (100%)
  Tables: 46
  Foreign Keys: 330+
  Indexes: 274+

  🤖 Generated with Claude Code (https://claude.com/claude-code)

  Co-Authored-By: Claude <noreply@anthropic.com>"
  ```

### Step 11.4: Push (Optional - wait for testing)
- [ ] **DO NOT PUSH YET** - Wait until fully tested
- [ ] Will push after final verification

**Verification:**
- [ ] Changes committed locally
- [ ] Commit message is clear and comprehensive

---

## Phase 12: Final Verification & Smoke Tests 🔍

**Goal:** End-to-end verification everything works

### Step 12.1: Start Backend
- [ ] Start backend server
  ```bash
  npm run dev:backend
  ```

- [ ] Check for startup errors
  - Should see: "🚀 Server ready at http://localhost:4000/graphql"
  - No database connection errors

### Step 12.2: Test GraphQL API
- [ ] Open Apollo Sandbox: http://localhost:4000/graphql

- [ ] Run introspection query
  ```graphql
  {
    __schema {
      types {
        name
      }
    }
  }
  ```
  - Should return schema without errors

### Step 12.3: Test Basic Queries
- [ ] Query organizations
  ```graphql
  query {
    organizations {
      id
      name
    }
  }
  ```

### Step 12.4: Create Test User (if needed)
- [ ] Run seed script or create test user manually
  ```bash
  psql physio_ai -c "
  INSERT INTO organizations (id, name, subdomain, hipaa_agreement_signed, created_at)
  VALUES (gen_random_uuid(), 'Test Clinic', 'test', true, NOW())
  RETURNING id;
  "
  ```

### Step 12.5: Start Frontend (Optional)
- [ ] Start frontend
  ```bash
  npm run dev:web
  ```

- [ ] Open http://localhost:3000

- [ ] Check for errors in console

**Verification:**
- [ ] Backend starts without errors
- [ ] GraphQL API responds to queries
- [ ] Frontend connects to backend (if tested)
- [ ] No database errors in logs

---

## Phase 13: Document Completion 📋

**Goal:** Update this checklist and create completion report

### Step 13.1: Mark Checklist Complete
- [ ] Update status at top to: **Status:** ✅ Complete
- [ ] Add completion date

### Step 13.2: Create Completion Report
- [ ] Document final statistics:
  - Tables created: _____
  - USCDI compliance: _____% (should be 100%)
  - Tests passing: _____
  - Time taken: _____

### Step 13.3: Note Any Issues
- [ ] Document any issues encountered
- [ ] Document any deviations from plan
- [ ] Document any follow-up work needed

**Verification:**
- [ ] Checklist is complete
- [ ] Completion report created
- [ ] All issues documented

---

## 🚨 Rollback Plan (If Needed)

If something goes wrong, follow this emergency rollback:

### Rollback Step 1: Restore from Backup
```bash
# Drop new database
dropdb physio_ai

# Recreate
createdb physio_ai

# Restore from backup
psql physio_ai < backup_pre_consolidation_YYYYMMDD.sql
```

### Rollback Step 2: Restore Old Migrations
```bash
cd apps/backend/migrations
rm 001_uscdi_v3_complete_baseline.sql
mv archive/* .
rmdir archive
```

### Rollback Step 3: Run Old Migrations
```bash
node migrate-database.js
```

---

## 📊 Success Criteria

All of the following must be true:

- ✅ Single baseline migration created (001_uscdi_v3_complete_baseline.sql)
- ✅ 46 tables exist in database
- ✅ 100% USCDI v3 compliance (22/22 data classes)
- ✅ All foreign keys and constraints in place
- ✅ All indexes created
- ✅ Verification script passes
- ✅ All tests pass (or failures understood)
- ✅ Backend starts without errors
- ✅ GraphQL API works
- ✅ Documentation updated
- ✅ Changes committed to git

---

## 📝 Notes & Issues

Use this section to document anything that comes up during the process:

### Issues Encountered
- (None yet)

### Deviations from Plan
- (None yet)

### Follow-up Work Needed
- (None yet)

### Questions for Later
- (None yet)

---

## ✅ Completion

- **Started:** 2025-11-09
- **Completed:** _____________
- **Time Taken:** _____________
- **Final Table Count:** _____________
- **Final USCDI Compliance:** _____________

**Signed off by:** _____________

---

## 🎉 Next Steps After Completion

Once this checklist is complete, you can:

1. **Push to GitHub:**
   ```bash
   git push origin your-branch-name
   ```

2. **Create PR:**
   - Title: "Consolidate migrations into USCDI v3 baseline (100% compliance)"
   - Reference: This checklist and USCDI-COMPLIANCE-AUDIT-REPORT.md

3. **Deploy to Render:**
   - Render will automatically run new migration
   - Monitor deployment logs

4. **Start Building Features:**
   - You now have a rock-solid foundation
   - 100% USCDI v3 compliant
   - Ready for application layer implementation
