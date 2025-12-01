# Schema Alignment Workflow

**Purpose:** Systematic process for aligning GraphQL schemas with database schema (source of truth)

**Date Created:** 2025-11-22

**Context:** After Migration 001 consolidated the database schema to be 100% USCDI v3 compliant, several GraphQL schemas were found to be out of sync with the database. This workflow ensures systematic alignment across all domains.

---

## Core Principles

1. **Database schema (Migration 001) is the source of truth**
   - Migration 001 is newer (November 2025)
   - 100% USCDI v3 compliant
   - Follows FHIR resource patterns

2. **Fix domains in dependency order**
   - Prevent cascading issues
   - Ensure referenced entities exist

3. **Comprehensive testing at each step**
   - Run tests after each domain
   - Ensure server starts successfully
   - Validate no build/lint errors

4. **Document everything**
   - Track progress in `schema-audit-findings.md`
   - Note oddities in `BACKEND_ODDITIES.md`
   - Document frontend breaking changes

---

## Per-Domain Workflow

### Step 1: Observe DB Schema as Source of Truth
- Read the table definition from `apps/backend/migrations/001_uscdi_v3_complete_baseline.sql`
- Note all columns, types, constraints, and CHECK constraints
- Identify required vs optional fields
- Note any USCDI/FHIR comments

### Step 2: Audit All Domain Files
Check the following files in `apps/backend/src/domains/{domain}/`:
- ✅ `{domain}.schema.ts` - GraphQL type definitions
- ✅ `{domain}.types.ts` - TypeScript interfaces (Entity + DbEntity)
- ✅ `{domain}.repository.ts` - Repository with `mapToEntity()` method
- ✅ `{domain}.resolvers.ts` - GraphQL resolvers
- ✅ `__tests__/{domain}.repository.test.ts` - Repository tests

Document mismatches for each file.

### Step 3: Update GraphQL Schema
- Update type definitions in `{domain}.schema.ts`
- Align field names with database columns (camelCase in GraphQL, snake_case in DB)
- Update enums to match DB CHECK constraints
- Add missing USCDI required fields
- Remove fields that don't exist in DB
- Update Input types (CreateInput, UpdateInput)

### Step 4: Update TypeScript Types
- Update `{domain}.types.ts` interfaces:
  - `{Domain}` interface (camelCase, for application layer)
  - `Db{Domain}` interface (snake_case, matches DB columns exactly)
  - `Create{Domain}Input` interface
  - `Update{Domain}Input` interface
- Ensure required vs optional fields match DB constraints
- Update enums to match DB

### Step 5: Update Repository
- Update `{domain}.repository.ts`:
  - Fix `mapToEntity()` method to map all DB columns correctly
  - Update `create()` method if field names changed
  - Update `update()` method and fieldMap if field names changed
  - Update any custom query methods
- Ensure all DB columns are properly mapped to entity fields

### Step 6: Update Resolvers
- Update `{domain}.resolvers.ts`:
  - Fix field resolvers if relationship fields changed
  - Update query/mutation resolvers if input types changed
  - Ensure proper error handling
  - Verify audit logging is in place

### Step 7: Update Test Cases
- Update `__tests__/{domain}.repository.test.ts`:
  - Fix test data to match new schema
  - Add tests for new fields (especially USCDI required fields)
  - Update assertions if field names changed
  - Ensure multi-tenancy tests still pass
  - Verify constraint tests (e.g., status enums)

### Step 8: Document Frontend Breaking Changes
- Create or update a `FRONTEND_MIGRATION_GUIDE.md` entry:
  - List GraphQL queries/mutations that will break
  - Document field name changes
  - Document removed fields (with suggested alternatives)
  - Document new required fields
  - Provide example query updates

### Step 9: Run Tests and Validate
```bash
# Run all backend tests
npm test -w @physio-ai/backend

# If tests fail, fix issues and re-run
# Do NOT proceed until all tests pass
```

### Step 10: Start Server (Runtime Validation)
```bash
# Start backend server
npm run dev:backend

# Watch for:
# - GraphQL schema compilation errors
# - Type errors
# - Missing resolver errors
# - Startup crashes

# Once server starts successfully and shows:
# "🚀 Server ready at http://localhost:4000/graphql"
# Stop the server (Ctrl+C) and proceed
```

### Step 11: Lint the Code
```bash
# Run linter
npm run lint

# Fix any linting errors before proceeding
# Common issues:
# - Unused imports
# - Inconsistent formatting
# - Missing return types
```

### Step 12: Build the Backend
```bash
# Build backend (compiles TypeScript)
npm run build:backend

# Watch for:
# - TypeScript compilation errors
# - Type mismatches
# - Missing imports
# - Path resolution issues

# Do NOT proceed until build succeeds
```

### Step 13: Update Checklist
- Update `schema-audit-findings.md`:
  - Mark domain as ✅ FIXED
  - List changes made
  - Note any decisions made
  - Update summary counts

### Step 14: Commit the Code
Follow git commit protocol from CLAUDE.md:
```bash
# Check status
git status

# Review changes
git diff

# Stage changes
git add apps/backend/src/domains/{domain}/

# Commit with detailed message
git commit -m "$(cat <<'EOF'
Fix {Domain} schema alignment with database

Aligned GraphQL schema, TypeScript types, repository, and resolvers
with database schema (Migration 001).

Changes:
- Updated GraphQL schema to match DB columns
- Fixed field name mappings in repository
- Added missing USCDI required fields
- Updated tests to match new schema

Fields changed:
- [list major field changes]

Breaking changes:
- [list breaking changes for frontend]

Tests: X passing
Linting: Clean
TypeScript: Compiled successfully

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

### Step 15: Note Any Oddities
- Document in `BACKEND_ODDITIES.md`:
  - Antipatterns (e.g., direct SQL in resolvers)
  - Inconsistencies (e.g., some domains use audit logging, others don't)
  - Dead code (e.g., commented-out functions)
  - Missing error handling
  - Security concerns (e.g., no input sanitization)
  - Performance issues (e.g., N+1 queries without DataLoader)
  - TODO comments that indicate incomplete features

---

## Domain Fix Order

Fix in this order to respect dependencies:

### Priority 1: Critical
1. **Cases** - Most critical, many breaking changes

### Priority 2: Moderate
2. **Appointments** - Model conflict (single date + duration vs start/end)
3. **Medications** - Missing USCDI v3 required fields

### Already Fixed
- ✅ **Patients** - Fixed in initial session (removed `isActive`, added `hasActiveCases`)

---

## Decisions Made

### Appointments Domain Model
**Decision:** Align GraphQL with DB model (Option A)
- Use `appointmentDate` (single timestamp) + `durationMinutes`
- Remove `scheduledStart`, `scheduledEnd`, `actualStart`, `actualEnd`
- **Rationale:** DB model is simpler and sufficient for most scheduling needs

---

## Testing Strategy

### Must-Pass Criteria for Each Domain
- ✅ All unit tests passing
- ✅ All repository tests passing
- ✅ Server starts without errors
- ✅ No linting errors
- ✅ Backend builds successfully (TypeScript compiles)

### Manual Testing Checklist (Optional but Recommended)
- [ ] Test GraphQL query in Apollo Sandbox
- [ ] Test GraphQL mutation in Apollo Sandbox
- [ ] Verify error messages are user-friendly
- [ ] Check audit logs are created properly

---

## Common Issues and Solutions

### Issue: TypeScript type errors after schema change
**Solution:** Update all three type definitions:
- GraphQL schema (`.schema.ts`)
- TypeScript interfaces (`.types.ts`)
- Repository mapping (`mapToEntity()`)

### Issue: Tests fail with "column does not exist"
**Solution:** Check that:
- Repository uses correct DB column names (snake_case)
- Field mappings in `update()` method are correct
- Test data matches new schema

### Issue: GraphQL schema compilation fails
**Solution:** Check that:
- All referenced types exist (e.g., `Patient`, `Case`, `User`)
- Enum values are defined
- Input types match mutation signatures

### Issue: Server starts but GraphQL queries fail
**Solution:** Check that:
- Resolvers return data in the shape expected by GraphQL schema
- Field resolvers are defined for relationship fields
- DataLoader batching is working for N+1 prevention

---

## Progress Tracking

Track progress in `schema-audit-findings.md`:

```markdown
## Fix Progress

- ✅ Patients Domain - Fixed 2025-11-22
- 🔄 Cases Domain - In Progress
- ⏳ Appointments Domain - Pending
- ⏳ Medications Domain - Pending
```

---

## Rollback Strategy

If a domain fix causes critical issues:

1. **Immediate:** Revert the commit
   ```bash
   git revert HEAD
   ```

2. **Document:** Note the issue in `BACKEND_ODDITIES.md`

3. **Investigate:** Understand the root cause

4. **Re-attempt:** Fix the underlying issue and try again

---

## Completion Criteria

All domains are considered "aligned" when:
- ✅ All GraphQL schemas match database tables
- ✅ All TypeScript types match database schema
- ✅ All repositories correctly map DB columns to entities
- ✅ All tests passing
- ✅ No build or lint errors
- ✅ Server starts successfully
- ✅ Frontend migration guide is complete

---

## Notes

- This workflow assumes database schema (Migration 001) is correct and complete
- Any database changes should go through migration system (Migration 002, etc.)
- GraphQL schema should NEVER add fields that don't exist in database
- All USCDI required fields in database MUST be exposed in GraphQL
