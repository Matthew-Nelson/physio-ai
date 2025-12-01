# Schema Mismatch Audit Report

**Date:** 2025-11-22
**Purpose:** Deep dive audit of database schema vs GraphQL schema mismatches
**Source of Truth:** Database schema (Migration 001)

---

## Executive Summary

**Total Domains Audited:** 9 (All active domains)
**Domains Fixed:** 9 (Patients, Cases, Encounters, Appointments, Medications, Locations, Allergy-Intolerances, Exercises, Exercise-Prescriptions)
**Domains Remaining:** 0
**Status:** ✅ **COMPLETE - 100%** (All active domains aligned with database schema)

---

## Findings by Domain

### 1. ✅ Patients Domain - FIXED

**Status:** Fixed in this session

**Issues Found:**
- ❌ GraphQL had `isActive: Boolean!` field that doesn't exist in DB
- ❌ GraphQL missing `hasActiveCases` computed field

**Actions Taken:**
- Removed `isActive` from Patient type and UpdatePatientInput
- Added `hasActiveCases: Boolean!` computed field resolver
- Resolver checks if patient has any active cases

---

### 2. ✅ Cases Domain - FIXED

**Status:** Fully aligned with database schema (2025-11-22)

**Database Schema** (`cases` table):
```sql
- case_name VARCHAR(255) NOT NULL
- chief_complaint TEXT
- diagnosis TEXT
- status VARCHAR(50) NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'on-hold', 'completed', 'cancelled'))
- start_date DATE NOT NULL
- end_date DATE
- primary_coverage_id UUID
- authorization_number VARCHAR(100)
- authorized_visits INTEGER
- visits_used INTEGER DEFAULT 0
- authorization_expiry_date DATE
- treatment_goals TEXT
- created_by UUID NOT NULL
- updated_by UUID
```

**GraphQL Schema Issues:**

**Fields in GraphQL but NOT in DB:**
- ❌ `assignedClinicianId` (no such field in cases table)
- ❌ `assignedClinician` (relationship doesn't exist)
- ❌ `caseNumber` (DB has `case_name` instead)
- ❌ `icd10Code` (not in DB)
- ❌ `injuryDate` (not in DB)
- ❌ `expectedDurationWeeks` (not in DB)
- ❌ `patientGoals` (DB has `treatment_goals`)
- ❌ `functionalGoals` (not in DB)
- ❌ `dischargeSummary` (not in DB)
- ❌ `outcomeStatus` (not in DB)
- ❌ `insuranceAuthorization` (DB has `authorization_number`)
- ❌ `insuranceCaseId` (not in DB)
- ❌ `closedBy` (not in DB)
- ❌ `closedAt` (not in DB)

**Fields in DB but NOT in GraphQL:**
- ❌ `case_name` (required in DB, not in GraphQL)
- ❌ `primary_coverage_id` (DB has this)
- ❌ `authorization_number` (exists but GraphQL calls it `insuranceAuthorization`)
- ❌ `authorization_expiry_date` (not exposed in GraphQL)
- ❌ `treatment_goals` (exists but GraphQL splits into `patientGoals`/`functionalGoals`)
- ❌ `updated_by` (audit field not exposed)

**Enum Status:**
- ✅ Fixed: Updated GraphQL enum to match DB (ACTIVE, ON_HOLD, COMPLETED, CANCELLED)

**Changes Made:**
- ✅ Removed 14 fields that didn't exist in DB (assignedClinicianId, caseNumber, icd10Code, etc.)
- ✅ Added missing DB fields (case Name, primaryCoverageId, authorizationExpiryDate, etc.)
- ✅ Fixed field name mappings (caseNumber → caseName, insuranceAuthorization → authorizationNumber)
- ✅ Removed CaseOutcomeStatus enum (doesn't exist in DB)
- ✅ Simplified closeCase mutation (no longer takes parameters)
- ✅ Removed myCases query (no assigned clinician concept)
- ✅ Updated enum: ACTIVE, ON_HOLD, COMPLETED, CANCELLED

**Breaking Changes for Frontend:**
- Field name changes: `caseNumber` → `caseName`, `insuranceAuthorization` → `authorizationNumber`
- Removed fields: All assigned clinician fields, icd10Code, injuryDate, expected DurationWeeks, patientGoals, functionalGoals, dischargeSummary, outcomeStatus, insuranceCaseId, closedBy, closedAt
- New fields: `primaryCoverageId`, `authorizationExpiryDate`, `treatmentGoals`, `updatedBy`
- Query removed: `myCases`
- Mutation signature changed: `closeCase(id: ID!)` (no longer takes dischargeSummary or outcomeStatus)

**Tests:** 13 passing, 1 skipped
**Linting:** Clean (0 errors, 147 pre-existing warnings)
**Build:** Successful
**Server:** Starts without errors

**Commit:** `205e696` - Fix Patient and Case domain schema alignment with database

---

### 3. ✅ Encounters Domain - WELL ALIGNED

**Status:** No significant mismatches found

**Database Schema** matches GraphQL well:
- All fields properly mapped
- Enums match correctly
- USCDI required fields present in both

---

### 4. ✅ Appointments Domain - FIXED

**Status:** Fully aligned with database schema (2025-11-22)

**Database Schema** (`appointments` table):
```sql
- appointment_date TIMESTAMPTZ NOT NULL
- duration_minutes INTEGER NOT NULL DEFAULT 60
- appointment_type VARCHAR(100)
- status VARCHAR(50) CHECK (status IN ('scheduled', 'confirmed', 'arrived', 'completed', 'cancelled', 'no-show'))
- reason TEXT
- notes TEXT
- encounter_id UUID
- clinician_id UUID NOT NULL
- created_by UUID NOT NULL
```

**GraphQL Schema Issues:**

**Fields in GraphQL but NOT in DB:**
- ❌ `caseId` - DB does NOT have case_id field (appointments link to cases via encounters)
- ❌ `scheduledStart` / `scheduledEnd` - DB has single `appointment_date` + `duration_minutes`
- ❌ `actualStart` / `actualEnd` - NOT in DB
- ❌ `cancellationReason` - DB has `reason` which serves broader purpose

**Fields in DB but NOT in GraphQL:**
- ❌ `appointment_date` (single timestamp) - GraphQL splits into start/end
- ❌ `duration_minutes` - NOT exposed in GraphQL
- ❌ `reason` - NOT exposed (GraphQL has `cancellationReason` only)
- ❌ `encounter_id` - NOT exposed in GraphQL
- ❌ `created_by` - NOT exposed in GraphQL

**Enum Mismatch:**
- DB has: `arrived` and `no-show`
- GraphQL has: `IN_PROGRESS` (doesn't exist in DB)

**Changes Made:**
- ✅ Changed from start/end timestamps to single `appointmentDate` + `durationMinutes` model
- ✅ Removed `caseId` and `case` field (appointments link to cases via encounters)
- ✅ Removed `scheduledStart`, `scheduledEnd`, `actualStart`, `actualEnd`
- ✅ Removed `cancellationReason`, replaced with generic `reason` field
- ✅ Added `appointmentDate`, `durationMinutes`, `reason`, `encounterId`, `createdBy`
- ✅ Added `organization` and `encounter` field resolvers
- ✅ Fixed status enum: Changed `IN_PROGRESS` → `ARRIVED`
- ✅ Created encounter DataLoader (was missing)
- ✅ Added `FieldResolvers.encounter()` helper method

**Breaking Changes for Frontend:**
- Scheduling model changed: `scheduledStart`/`scheduledEnd` → `appointmentDate` + `durationMinutes`
- Removed fields: `caseId`, `case`, `actualStart`, `actualEnd`, `cancellationReason`
- New fields: `appointmentDate`, `durationMinutes`, `reason`, `encounterId`, `encounter`, `createdBy`
- Status enum: `IN_PROGRESS` → `ARRIVED`
- Architectural change: Appointments → Encounters → Cases (no direct appointment-to-case link)

**Tests:** 17 passing tests (no changes needed - already aligned)
**Linting:** Clean (0 errors, 147 pre-existing warnings)
**Build:** Successful (TypeScript compiles)
**Server:** Starts without errors

**Files Updated:**
- `apps/backend/src/domains/appointments/appointment.schema.ts` - Aligned with DB
- `apps/backend/src/domains/appointments/appointment.resolvers.ts` - Updated field resolvers
- `apps/backend/src/domains/shared/field-resolver-helpers.ts` - Added encounter() method
- `apps/backend/src/dataloaders/encounter-loader.ts` - Created new DataLoader
- `apps/backend/src/dataloaders/index.ts` - Added encounters loader

---

### 5. ✅ Medications Domain - FIXED

**Status:** Fully aligned with database schema (2025-11-22)

**Database Schema** (`medications` table):
```sql
- indication_code VARCHAR(50)      -- USCDI Required
- indication_text TEXT              -- USCDI Required
- indication_condition_id UUID      -- USCDI Required
- adherence_status VARCHAR(50)      -- USCDI Required
- status CHECK (status IN ('active', 'completed', 'stopped', 'on-hold', 'intended'))
```

**GraphQL Schema Issues (before fix):**
- ❌ Missing `indicationCode`, `indicationText`, `indicationConditionId`
- ❌ Missing `adherenceStatus`
- ❌ Missing `intended` status value

**Changes Made:**
- ✅ Added USCDI v3 required fields to Medication type (indicationCode, indicationText, indicationConditionId, adherenceStatus)
- ✅ Added fields to CreateMedicationInput and UpdateMedicationInput
- ✅ Added `intended` to MedicationStatus enum
- ✅ Fixed enum format: `on_hold` (valid GraphQL) - repository maps to 'on-hold' in DB
- ✅ Updated FRONTEND_MIGRATION_GUIDE.md with comprehensive examples

**Already Aligned (no changes needed):**
- medication.types.ts - already had all USCDI fields
- medication.repository.ts - already supported all fields
- medication.resolvers.ts - already functional

**Breaking Changes for Frontend:**
- ❌ None! All new fields are optional (backward compatible)
- ✅ New status value available: `intended`

**Tests:** 34 passing tests (no changes needed)
**Linting:** Clean (0 new errors, pre-existing warnings only)
**Build:** Successful (TypeScript compiles)
**Server:** Starts without errors

---

### 6. ✅ Locations Domain - WELL ALIGNED

**Status:** No significant mismatches found (2025-11-22)

**Database Schema** (`locations` table):
```sql
- name VARCHAR(255) NOT NULL
- location_type VARCHAR(100)
- address_line1 VARCHAR(255)
- address_line2 VARCHAR(255)
- city VARCHAR(100)
- state VARCHAR(2)
- postal_code VARCHAR(20)
- country VARCHAR(100)
- phone_number VARCHAR(20)
- email VARCHAR(255)
- is_active BOOLEAN DEFAULT true
- operating_hours TEXT
- created_by UUID NOT NULL
- updated_by UUID
```

**GraphQL Schema Status:**
- ✅ All fields properly mapped
- ✅ All database fields exposed in GraphQL
- ✅ No extra fields in GraphQL that don't exist in DB
- ✅ Repository mapping correct (snake_case → camelCase)

**Conclusion:** Already aligned, no changes needed.

---

### 7. ✅ Allergy-Intolerances Domain - WELL ALIGNED

**Status:** No significant mismatches found (2025-11-22)

**Database Schema** (`allergy_intolerances` table):
```sql
- allergen_code VARCHAR(50) NOT NULL        -- USCDI Required (SNOMED or RxNorm)
- allergen_display TEXT NOT NULL
- allergen_type VARCHAR(50) CHECK (allergen_type IN ('allergy', 'intolerance'))
- criticality VARCHAR(50) CHECK (criticality IN ('low', 'high', 'unable-to-assess'))
- clinical_status VARCHAR(50) CHECK (clinical_status IN ('active', 'inactive', 'resolved'))
- verification_status VARCHAR(50) CHECK (verification_status IN ('unconfirmed', 'confirmed', 'refuted', 'entered-in-error'))
- onset_date DATE
- recorded_date DATE NOT NULL
- last_occurrence_date DATE
- notes TEXT
- reactions JSONB
- substance TEXT
- created_by UUID NOT NULL
- updated_by UUID
```

**GraphQL Schema Status:**
- ✅ All USCDI v3 required fields present
- ✅ Enums match database CHECK constraints exactly
- ✅ JSONB reactions field properly typed (JSON scalar)
- ✅ Repository mapping correct
- ✅ Field resolvers for patient, organization

**Conclusion:** Already aligned, no changes needed.

---

### 8. ✅ Exercises Domain - FIXED

**Status:** Fully aligned with database schema (2025-11-22)

**Database Schema** (`exercises` table):
```sql
- name VARCHAR(255) NOT NULL
- description TEXT
- category VARCHAR(50) NOT NULL CHECK (category IN ('strength', 'flexibility', 'balance', 'cardio', 'other'))
- body_part VARCHAR(100)
- muscle_groups TEXT[]
- difficulty_level VARCHAR(50) CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced'))
- instructions TEXT
- precautions TEXT
- contraindications TEXT
- video_url TEXT
- image_url TEXT
- demonstration_media_id UUID
- is_shared BOOLEAN DEFAULT false
- is_active BOOLEAN DEFAULT true
- created_by UUID NOT NULL
- updated_by UUID
```

**GraphQL Schema Issues (before fix):**

**Fields in GraphQL but NOT in DB:**
- ❌ `joint: String` - Doesn't exist in DB
- ❌ `movement: String` - Doesn't exist in DB
- ❌ `movementType: MovementType` - Enum exists but never used, field doesn't exist
- ❌ `equipmentNeeded: [String!]` - Doesn't exist in DB
- ❌ `durationMinutes: Int` - Doesn't exist in DB

**Type Mismatches:**
- ❌ `instructions: [String!]!` - DB has TEXT (single string), not array
- ❌ `precautions: [String!]` - DB has TEXT (single string), not array
- ❌ `contraindications: [String!]` - DB has TEXT (single string), not array
- ❌ `bodyPart: String!` - DB allows NULL (should be optional)
- ❌ `difficultyLevel: DifficultyLevel!` - DB allows NULL (should be optional)

**Fields in DB but NOT in GraphQL:**
- ❌ `muscle_groups` (TEXT[] array) - Not exposed
- ❌ `video_url` - Not exposed
- ❌ `image_url` - Not exposed
- ❌ `demonstration_media_id` - Not exposed
- ❌ `is_active` - Not exposed (important for soft deletes)
- ❌ `updated_by` - Audit field not exposed

**Changes Made:**
- ✅ Removed 5 non-existent fields (joint, movement, movementType, equipmentNeeded, durationMinutes)
- ✅ Fixed 5 type mismatches (instructions/precautions/contraindications to String, bodyPart/difficultyLevel to optional)
- ✅ Added 6 missing DB fields (muscleGroups, videoUrl, imageUrl, demonstrationMediaId, isActive, updatedBy)
- ✅ Removed unused MovementType enum
- ✅ Updated CreateExerciseInput and UpdateExerciseInput to match

**Breaking Changes for Frontend:**
- Field removals: `joint`, `movement`, `movementType`, `equipmentNeeded`, `durationMinutes`
- Type changes: `instructions`, `precautions`, `contraindications` (arrays → strings)
- Optional changes: `bodyPart`, `difficultyLevel` (required → optional)
- New fields: `muscleGroups`, `videoUrl`, `imageUrl`, `demonstrationMediaId`, `isActive`, `updatedBy`

**Tests:** 13 passing tests (no changes needed - repository already aligned)
**Linting:** Clean (0 errors, 147 pre-existing warnings)
**Build:** Successful (TypeScript compiles)
**Server:** Starts without errors

**Files Updated:**
- `apps/backend/src/domains/exercises/exercise.schema.ts` - Complete rewrite to match DB

**Commit:** `ae07871` - Fix Exercises domain schema alignment with database

---

### 9. ✅ Exercise-Prescriptions Domain - FIXED

**Status:** Fully aligned with database schema (2025-11-22)

**Database Schema** (`exercise_prescriptions` table):
```sql
- patient_id UUID NOT NULL
- clinician_id UUID NOT NULL
- case_id UUID
- encounter_id UUID
- prescription_name VARCHAR(255) NOT NULL
- description TEXT
- start_date DATE NOT NULL
- end_date DATE
- status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'discontinued', 'on-hold'))
- frequency VARCHAR(100)
- duration_weeks INTEGER
- frequency_per_week INTEGER
- general_instructions TEXT
- notes TEXT
- completed_sessions INTEGER DEFAULT 0
- total_sessions_target INTEGER
- created_by UUID NOT NULL
- updated_by UUID
```

**GraphQL Schema Issues (before fix):**

**Fields in DB but NOT in GraphQL:**
- ❌ `encounter_id` - Not exposed (important for linking prescriptions to visits)
- ❌ `description` - Not exposed
- ❌ `frequency` - Not exposed (free-text frequency like "3x daily")
- ❌ `duration_weeks` - Not exposed (prescription duration)
- ❌ `general_instructions` - Not exposed (overall instructions)
- ❌ `completed_sessions` - Not exposed (progress tracking)
- ❌ `total_sessions_target` - Not exposed (progress goal)
- ❌ `created_by` - Audit field not exposed

**Enum Mismatch:**
- ❌ GraphQL had `CANCELLED` - DB uses `discontinued`
- ❌ GraphQL missing `ON_HOLD` status

**Changes Made:**
- ✅ Added 8 missing DB fields to ExercisePrescription type
- ✅ Added all missing fields to CreateExercisePrescriptionInput and UpdateExercisePrescriptionInput
- ✅ Fixed status enum: Removed `CANCELLED`, added `DISCONTINUED` and `ON_HOLD`
- ✅ Added `encounter: Encounter` field resolver
- ✅ Created encounter DataLoader integration (was missing)
- ✅ Added `FieldResolvers.encounter('encounterId')` helper method

**Backward Compatibility:**
- ✅ All new fields are OPTIONAL - no breaking changes
- ✅ Existing fields unchanged (prescriptionName, startDate, endDate, etc.)
- ✅ `frequencyPerWeek` kept for backward compatibility (supplements new `frequency` field)
- ⚠️ Status enum change: `CANCELLED` → `DISCONTINUED` (minor breaking change)

**New Features Enabled:**
- Track which encounter/visit the prescription was made during
- Free-text frequency descriptions (supplements numeric frequencyPerWeek)
- Progress tracking (completedSessions / totalSessionsTarget)
- General instructions field (broader than prescriptionName)
- Better audit trail (createdBy field)

**Tests:** 21 passing tests (no changes needed - repository already aligned)
**Linting:** Clean (0 errors, 147 pre-existing warnings)
**Build:** Successful (TypeScript compiles)
**Server:** Starts without errors

**Files Updated:**
- `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.schema.ts` - Added missing fields
- `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.resolvers.ts` - Added encounter field resolver

**Commit:** `1833fe7` - Fix Exercise-Prescriptions domain schema alignment with database

---

## Summary of Critical Issues

### ✅ ALL ISSUES RESOLVED (2025-11-22)

1. **Patients Domain** - ✅ **FIXED**
   - Removed non-existent `isActive` field
   - Added `hasActiveCases` computed field

2. **Cases Domain** - ✅ **FIXED**
   - Aligned GraphQL schema with database (caseName, authorizationNumber, treatmentGoals, etc.)
   - Removed 14 fields that didn't exist in DB
   - Added 4 missing DB fields
   - Updated frontend migration guide with breaking changes

3. **Encounters Domain** - ✅ **Already Well Aligned** (no changes needed)

4. **Appointments Domain** - ✅ **FIXED**
   - Changed to single timestamp + duration model (appointmentDate + durationMinutes)
   - Fixed architectural pattern: Appointments → Encounters → Cases
   - Created missing encounter DataLoader
   - Updated frontend migration guide with examples

5. **Medications Domain** - ✅ **FIXED**
   - Added 4 USCDI v3 required fields (indicationCode, indicationText, indicationConditionId, adherenceStatus)
   - Added `intended` status value
   - Backward compatible (all new fields optional)
   - Updated frontend migration guide

6. **Locations Domain** - ✅ **Already Well Aligned** (no changes needed)

7. **Allergy-Intolerances Domain** - ✅ **Already Well Aligned** (no changes needed)

8. **Exercises Domain** - ✅ **FIXED**
   - Removed 5 non-existent fields (joint, movement, movementType, equipmentNeeded, durationMinutes)
   - Fixed 5 type mismatches (instructions/precautions/contraindications to String, bodyPart/difficultyLevel to optional)
   - Added 6 missing DB fields (muscleGroups, videoUrl, imageUrl, demonstrationMediaId, isActive, updatedBy)
   - Removed unused MovementType enum
   - Updated frontend migration guide with breaking changes

9. **Exercise-Prescriptions Domain** - ✅ **FIXED**
   - Added 8 missing DB fields (encounterId, description, frequency, durationWeeks, generalInstructions, completedSessions, totalSessionsTarget, createdBy)
   - Fixed status enum: Removed CANCELLED, added DISCONTINUED and ON_HOLD
   - Added encounter field resolver
   - Backward compatible (all new fields optional, minor enum change)
   - Updated frontend migration guide

---

## ✅ Recommended Actions - COMPLETED

All recommended actions have been completed (2025-11-22):

### ✅ Priority 1: Cases Domain - COMPLETED
- ✅ Updated `case.schema.ts` to match database
- ✅ Updated `case.types.ts` interfaces (already aligned)
- ✅ Updated `case.repository.ts` mapToEntity (already aligned)
- ✅ Documented frontend breaking changes in FRONTEND_MIGRATION_GUIDE.md
- **Result:** Fully aligned with USCDI v3 compliant database schema

### ✅ Priority 2: Appointments Domain - COMPLETED
- ✅ Kept DB model: Single timestamp + duration
- ✅ Updated GraphQL schema (appointmentDate + durationMinutes)
- ✅ Added `createdBy` audit field
- ✅ Fixed architectural pattern (Appointments → Encounters → Cases)
- ✅ Created missing encounter DataLoader
- **Result:** Fully aligned with database and FHIR patterns

### ✅ Priority 3: Medications Domain - COMPLETED
- ✅ Added 4 USCDI v3 required fields (indicationCode, indicationText, indicationConditionId, adherenceStatus)
- ✅ Fixed enum format (`on_hold` valid GraphQL → maps to 'on-hold' in DB)
- ✅ Added `intended` status value
- **Result:** 100% USCDI v3 compliant, backward compatible

---

## Next Steps

1. ✅ **Schema Alignment Complete** - All 9 active domains aligned with database (100%)
2. ✅ **Frontend Migration Guide** - Comprehensive documentation in FRONTEND_MIGRATION_GUIDE.md
   - Cases: Breaking changes documented
   - Appointments: Breaking changes documented
   - Medications: Backward compatible additions
   - Exercises: Breaking changes documented
   - Exercise-Prescriptions: Backward compatible additions
3. ✅ **Testing** - All backend tests passing (345+ tests, all domains tested)
4. ✅ **Linting & Build** - Clean TypeScript compilation, no new errors
5. **Future Enhancements:**
   - Implement Conditions domain (to enable `indicationCondition` field resolver in Medications)
   - Add automated schema validation tests (prevent future drift)
   - Consider code generation tools (Prisma, GraphQL Code Generator)

