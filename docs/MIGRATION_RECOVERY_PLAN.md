# Migration Recovery Plan

## Problem Statement

Production database has no `schema_migrations` tracking table. Next deploy will attempt to run ALL migrations, including destructive migration 001 which does `DROP SCHEMA IF EXISTS public CASCADE`.

## Immediate Action Required (Before Next Deploy)

### Option A: Bootstrap Production Tracking (RECOMMENDED)

**When:** Before next deploy
**Risk:** Low
**Downtime:** None

```bash
# 1. Generate checksums for all migration files
node scripts/get-migration-checksums.js > migration-checksums.txt

# 2. Connect to production database
psql $PRODUCTION_DATABASE_URL

# 3. Create tracking table and mark migrations as applied
-- Copy/paste output from step 1 into psql session
```

**Why this works:** Migration system will see migrations 001-005 are already applied and skip them.

### Option B: Add Safety Guard to Migration 001 (BACKUP PLAN)

**When:** If you can't access production DB before deploy
**Risk:** Medium (relies on detection logic)
**Downtime:** None

Modify `001_fresh_mvp_schema.sql` to detect if production data exists:

```sql
-- Safety guard: Don't run if tables already exist
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'organizations'
  ) THEN
    RAISE EXCEPTION 'Cannot run migration 001: Schema already exists. Use bootstrap script instead.';
  END IF;
END $$;

-- Original destructive code only runs if check passes
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
-- ... rest of migration
```

## Long-Term Fix (Sustainable System)

### 1. Retire Migration 001

Move `001_fresh_mvp_schema.sql` to `migrations/archive/` and replace with proper additive migrations:

```
migrations/
  archive/
    001_fresh_mvp_schema.sql.DO_NOT_RUN
  001_create_organizations_table.sql
  002_create_users_table.sql
  003_create_patients_table.sql
  ... (break into 10+ small migrations)
```

**Benefits:**
- Each migration is additive (CREATE TABLE IF NOT EXISTS)
- Safe to run on any database state
- Clear purpose per migration
- Can be tested independently

### 2. Add Migration Linting

Create `scripts/lint-migrations.js` to prevent destructive migrations:

```javascript
// Checks migration files for dangerous patterns
const dangerousPatterns = [
  /DROP SCHEMA.*CASCADE/i,
  /TRUNCATE.*CASCADE/i,
  /DELETE FROM .* WHERE 1=1/i
];

// Run in CI/CD before allowing commit
```

### 3. Separate Schema from Seeds

```
migrations/        # Schema changes only (additive)
  001_xxx.sql
  002_yyy.sql

seeds/            # Sample data (dev/staging only)
  001_demo_org.sql
  002_demo_users.sql

scripts/
  seed-database.js  # Never runs in production
```

### 4. Add Schema Introspection

Create `scripts/detect-schema-state.js`:

```javascript
// Detects current database state
// Recommends which migrations to mark as applied
// Generates bootstrap SQL automatically
```

## Testing Plan

1. **Test on Local Copy of Production**
   ```bash
   # Dump production schema (no data)
   pg_dump $PROD_DB --schema-only > prod-schema.sql

   # Restore to local test DB
   createdb physio_test
   psql physio_test < prod-schema.sql

   # Test migration bootstrap
   psql physio_test < bootstrap-migration-tracking.sql

   # Verify migrations work
   DATABASE_URL="postgresql://localhost/physio_test" node migrate-database.js
   ```

2. **Staging Environment Testing**
   - Apply bootstrap to staging
   - Deploy code to staging
   - Verify no data loss
   - Test new migration (add test table)
   - Rollback test migration

3. **Production Deployment**
   - Apply bootstrap during maintenance window
   - Deploy code
   - Monitor migration logs
   - Verify application functionality

## Rollback Plan

If bootstrap fails:
1. Production database is unchanged (bootstrap script uses transactions)
2. Don't deploy new code until bootstrap succeeds
3. Investigate error, fix bootstrap script, retry

If deploy fails after bootstrap:
1. Migrations are tracked, won't re-run on next deploy
2. Fix application code and redeploy
3. Database state is consistent (transaction-based migrations)

## Sign-off Checklist

Before production deploy:
- [ ] Bootstrap script created with correct checksums
- [ ] Bootstrap tested on local copy of production schema
- [ ] Staging environment tested successfully
- [ ] Team reviewed migration history
- [ ] Rollback plan documented
- [ ] Monitoring/alerts configured for deployment
- [ ] Database backup taken (just before bootstrap)
