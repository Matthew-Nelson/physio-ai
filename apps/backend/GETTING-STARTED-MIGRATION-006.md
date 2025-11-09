# Getting Started with Migration 006 - FHIR Baseline

**Date**: 2025-11-09
**Migration**: 006_fhir_baseline.sql
**Status**: ✅ APPLIED (2025-11-08)

---

## What is Migration 006?

Migration 006 is a **clean slate refactor** that:
- Refactors ROM: `rom_sessions` → `observations` (generic, FHIR-aligned)
- Refactors ROM: `rom_keyframes` → `media_attachments` (generic)
- Adds 9 baseline FHIR resources (14 new tables total)
- Creates backup tables for rollback capability
- Enables USCDI v3 compliance (currently 38% → target 85%+)

**IMPORTANT**: This is safe to run at MVP stage (no production data). See `documentation/DATABASE-MIGRATIONS-GUIDE.md` for full context.

---

## Prerequisites

1. **PostgreSQL running** locally (version 12+)
2. **Database exists**: `physio_ai` or `physio_ai_hipaa` (adjust DATABASE_URL in .env)
3. **Backup your local database** (optional but recommended):
   ```bash
   # Use your actual database name (physio_ai or physio_ai_hipaa)
   pg_dump physio_ai_hipaa > backup_before_006_$(date +%Y%m%d).sql
   ```

---

## Quick Start (Option A: Run All Migrations)

**Recommended for first-time setup or if syncing with team:**

```bash
# 1. Drop and recreate database (ONLY if you have no important local data)
dropdb physio_ai
createdb physio_ai

# 2. Run all migrations (001-006 in order)
npm run build:backend

# 3. Verify migration succeeded
psql physio_ai_hipaa -c "\dt"  # Should show 28 tables

# 4. Check for errors
psql physio_ai_hipaa -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
```

**Expected tables after migration** (28 total):
- Foundation: organizations, users, audit_logs, user_sessions
- Clinical: patients, encounters, conditions, allergy_intolerances, medications, goals
- Observations: observations, media_attachments, functional_assessments
- Care Coordination: coverage, care_plans, care_plan_goals, care_plan_conditions, care_teams, care_team_members
- Treatment: cases, appointments, exercises, exercise_prescriptions, exercise_sessions, prescribed_exercises
- System: schema_migrations (migration tracking)
- Backup: rom_sessions_backup_20251109, rom_keyframes_backup_20251109

---

## Quick Start (Option B: Run Only Migration 006)

**If you already have a local database and want to apply just 006:**

```bash
# 1. Backup current database
pg_dump physio_ai > backup_before_006.sql

# 2. Run migration 006 directly
psql physio_ai < apps/backend/migrations/006_fhir_baseline.sql

# 3. Verify migration succeeded
psql physio_ai -c "SELECT * FROM encounters LIMIT 1;"  # Should work (empty table is OK)
psql physio_ai -c "SELECT * FROM conditions LIMIT 1;"  # Should work

# 4. Check backup tables exist
psql physio_ai -c "SELECT COUNT(*) FROM rom_sessions_backup_20251109;"
```

---

## What Changed (Database Schema)

### **Dropped Tables** (Refactored into new structure):
- `rom_sessions` → Replaced by `observations`
- `rom_keyframes` → Replaced by `media_attachments`

### **Backup Tables Created**:
- `rom_sessions_backup_20251109` (for rollback)
- `rom_keyframes_backup_20251109` (for rollback)

### **New Tables Added** (14 total):

#### **Clinical Documentation**:
1. `encounters` - Clinical visits (FHIR Encounter)
2. `conditions` - Diagnosis/problem list (FHIR Condition)
3. `allergy_intolerances` - Patient allergies (FHIR AllergyIntolerance)
4. `medications` - Current medication list (FHIR MedicationStatement)
5. `goals` - Treatment goals (FHIR Goal)

#### **Observations & Assessments**:
6. `observations` - Generic clinical observations: ROM, vitals (FHIR Observation) - **REPLACES rom_sessions**
7. `media_attachments` - Encrypted media storage (FHIR Media) - **REPLACES rom_keyframes**
8. `functional_assessments` - Outcome measures: ODI, LEFS, QuickDASH (FHIR Observation)

#### **Care Coordination**:
9. `coverage` - Insurance coverage (FHIR Coverage)
10. `care_plans` - Formal treatment plans (FHIR CarePlan)
11. `care_plan_goals` - Junction table (care plans ↔ goals)
12. `care_plan_conditions` - Junction table (care plans ↔ conditions)
13. `care_teams` - Multi-disciplinary teams (FHIR CareTeam)
14. `care_team_members` - Team member roles

### **Altered Tables** (Columns added):
- `appointments.encounter_id` - Links appointment to actual encounter
- `cases.primary_coverage_id` - Links episode to primary insurance coverage

---

## Next Steps: Backend Implementation

Migration 006 creates the **schema** (tables, columns, indexes). Now you need to implement the **domain layer** (repositories, resolvers, GraphQL API).

### **Phase 1: Implement 6 Backend Domains** (Weeks 1-3)

See `epics/active/*.json` for detailed story breakdowns.

**Priority Order**:
1. **Conditions** (P0, Week 1) - `apps/backend/src/domains/conditions/`
   - conditions.types.ts
   - conditions.schema.ts
   - conditions.repository.ts
   - conditions.resolvers.ts
   - __tests__/conditions.repository.test.ts

2. **Allergies** (P0, Week 1) - `apps/backend/src/domains/allergy-intolerances/`
3. **Medications** (P0, Week 2) - `apps/backend/src/domains/medications/`
4. **Encounters** (P0, Week 2) - `apps/backend/src/domains/encounters/`
5. **Goals** (P1, Week 3) - `apps/backend/src/domains/goals/`
6. **Coverage** (P1, Week 3) - `apps/backend/src/domains/coverage/`

**Pattern to Follow** (from existing domains):
```typescript
// Example: conditions.repository.ts
import { BaseRepository } from '../shared/base-repository';

export class ConditionsRepository extends BaseRepository<Condition, ConditionDBRow> {
  protected tableName = 'conditions';

  protected mapToEntity(row: ConditionDBRow): Condition {
    return {
      id: row.id,
      patientId: row.patient_id,
      icd10Code: row.icd10_code,
      // ... map all fields from snake_case to camelCase
    };
  }

  async findByPatient(patientId: string, organizationId: string): Promise<Condition[]> {
    const { rows } = await this.db.query(
      'SELECT * FROM conditions WHERE patient_id = $1 AND organization_id = $2',
      [patientId, organizationId]
    );
    return rows.map(this.mapToEntity);
  }

  // Add custom methods: findActive, findByEncounter, etc.
}
```

See existing domains (`patients/`, `appointments/`, `cases/`) for complete examples.

---

## Testing Your Changes

### **1. Repository Tests** (Required for each domain)

```typescript
// __tests__/conditions.repository.test.ts
describe('ConditionsRepository', () => {
  it('should create condition with ICD-10 code', async () => {
    const condition = await repo.create({
      patientId: 'patient-uuid',
      organizationId: 'org-uuid',
      icd10Code: 'M25.561',
      textDescription: 'Pain in right knee',
      clinicalStatus: 'active',
      // ...
    });
    expect(condition.id).toBeDefined();
    expect(condition.icd10Code).toBe('M25.561');
  });

  it('should enforce multi-tenancy', async () => {
    // Create condition in org A
    const condition = await repo.create({ organizationId: 'org-a', ... });

    // Query from org B should not find it
    const results = await repo.findByPatient(patientId, 'org-b');
    expect(results).toHaveLength(0);
  });

  // 15-20 tests per domain covering CRUD, multi-tenancy, business logic
});
```

### **2. Run Tests**

```bash
# Run all backend tests
npm test -w @physio-ai/backend

# Run specific domain tests
npm test -w @physio-ai/backend -- conditions

# Run with coverage
npm run test:coverage
```

### **3. Manual Testing (Apollo Sandbox)**

```bash
# Start backend
npm run dev:backend

# Open Apollo Sandbox: http://localhost:4000/graphql

# Test mutation
mutation {
  createCondition(input: {
    patientId: "patient-uuid"
    icd10Code: "M25.561"
    textDescription: "Pain in right knee"
    clinicalStatus: "active"
    verificationStatus: "confirmed"
  }) {
    id
    icd10Code
    textDescription
  }
}
```

---

## Rollback Plan

If migration 006 causes issues:

### **Option A: Restore from Backup**
```bash
dropdb physio_ai
createdb physio_ai
psql physio_ai < backup_before_006.sql
```

### **Option B: Use Backup Tables**
```sql
-- Drop new tables
DROP TABLE IF EXISTS encounters CASCADE;
DROP TABLE IF EXISTS conditions CASCADE;
-- ... drop all 14 new tables

-- Restore old tables from backup
CREATE TABLE rom_sessions AS SELECT * FROM rom_sessions_backup_20251109;
CREATE TABLE rom_keyframes AS SELECT * FROM rom_keyframes_backup_20251109;

-- Drop backups
DROP TABLE rom_sessions_backup_20251109;
DROP TABLE rom_keyframes_backup_20251109;
```

---

## Troubleshooting

### **Migration fails with "table already exists"**

Migration 006 uses `IF NOT EXISTS` for idempotency, so this shouldn't happen. If it does:

```bash
# Check which tables exist
psql physio_ai -c "\dt"

# If migration partially ran, drop new tables and retry
psql physio_ai -c "DROP TABLE IF EXISTS encounters CASCADE;"
# ... drop all new tables
psql physio_ai < apps/backend/migrations/006_fhir_baseline.sql
```

### **"relation does not exist" errors in code**

You're trying to query a table that doesn't exist. Verify migration ran:

```bash
psql physio_ai -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
```

If `encounters`, `conditions`, etc. are missing, run migration:

```bash
npm run build:backend
```

### **Multi-tenancy tests failing**

Ensure `organization_id` is set in all queries:

```typescript
// ❌ WRONG (no multi-tenancy)
SELECT * FROM conditions WHERE patient_id = $1

// ✅ CORRECT (enforces multi-tenancy)
SELECT * FROM conditions WHERE patient_id = $1 AND organization_id = $2
```

---

## Questions?

**Documentation**:
- [DATABASE-MIGRATIONS-GUIDE.md](../../documentation/DATABASE-MIGRATIONS-GUIDE.md) - How migrations work
- [20-WEEK-IMPLEMENTATION-STRATEGY.md](../../documentation/20-WEEK-IMPLEMENTATION-STRATEGY.md) - Complete roadmap
- [EMR-BASELINE-DATA-STRUCTURES-GAP-ANALYSIS.md](../../EMR-BASELINE-DATA-STRUCTURES-GAP-ANALYSIS.md) - Why we need each structure

**Epic Stories**:
- `epics/active/conditions-problem-list.json` - Conditions domain (5 stories)
- `epics/active/allergies-medications.json` - Allergies + Medications domains (7 stories)
- `epics/active/goals-outcome-tracking.json` - Goals domain (6 stories)
- `epics/active/coverage-insurance.json` - Coverage domain (6 stories)
- `epics/active/encounters-clinical-documentation-system.json` - Encounters domain (14 stories)

**Contact**: Reach out to Matthew (product) or check `CLAUDE.md` for AI assistant guidance.

---

## ✅ Migration 006 Status

**Applied**: 2025-11-08 21:35:32
**Execution Time**: 56ms
**Result**: ✅ SUCCESS
**Tables Created**: 28 (24 FHIR-aligned + 4 system/backup)
**Migration Tracking**: ✅ Enabled (schema_migrations table)

**Verification**:
```bash
psql physio_ai_hipaa -c "SELECT COUNT(*) FROM schema_migrations;"
# Expected: 6 migrations applied (001-006)

psql physio_ai_hipaa -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
# Expected: 28 tables listed
```

**Next Steps**: Implement backend domains (start with Conditions - see epic stories above)

---

**Ready to start implementing!** Migration 006 is complete. Begin with the Conditions domain, and we're on our way to USCDI v3 compliance! 🚀
