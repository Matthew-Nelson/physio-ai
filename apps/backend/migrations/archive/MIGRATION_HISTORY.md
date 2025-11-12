# Migration History - Archived Migrations

**Archive Date:** 2025-11-09
**Reason:** Database consolidation during clean slate restructuring
**Status:** Historical reference only - DO NOT USE

---

## Why These Were Archived

On 2025-11-09, we consolidated migrations 001-017 into a single baseline migration (`001_uscdi_v3_complete_baseline.sql`) during a clean slate database restructuring.

**Decision Point:** We had no production data and were planning to destroy the database anyway. This was the perfect time to consolidate for a clean foundation.

---

## Previous Migration Timeline

### Phase 1: Original MVP (Migrations 001-005)
**Date:** ~October 2025
**Goal:** Get basic physical therapy app working

- **001_fresh_mvp_schema.sql** - 10 core tables (organizations, users, patients, cases, etc.)
- **002_add_cases_table.sql** - Episodes of care with insurance tracking
- **003_add_rom_keyframes.sql** - Encrypted pose data for ROM analysis
- **004_add_exercise_prescription.sql** - Exercise library and prescription system
- **005_add_performance_indexes.sql** - Database performance optimization

**Result:** Working MVP with basic PT functionality

---

### Phase 2: FHIR Baseline Attempt (Migration 006)
**Date:** ~November 2025
**Goal:** Align with FHIR standards

- **006_fhir_baseline.sql** - "Clean slate" FHIR refactor
  - ✅ Dropped ROM tables (rom_sessions, rom_keyframes)
  - ✅ Created observations (generic FHIR resource)
  - ✅ Created 9 baseline FHIR resources (encounters, conditions, allergies, medications, goals, coverage, care_plans, care_teams, functional_assessments)
  - ✅ Backed up old tables to rom_sessions_backup_20251109, rom_keyframes_backup_20251109

**Result:** FHIR-aligned baseline, but incomplete USCDI v3 coverage

---

### Phase 3: USCDI v3 Additions (Migrations 007-017)
**Date:** November 2025
**Goal:** Achieve USCDI v3 compliance incrementally

- **007_patient_demographics_uscdi_v3.sql** - Add missing demographic fields (address, language, sex, tribal affiliation, occupation)
- **008_encounters_location_disposition.sql** - Add locations table, discharge disposition
- **009_health_status_assessments.sql** - Health status fields (disability, pregnancy, smoking, SDOH)
- **010_immunizations.sql** - Immunization tracking with CVX codes and lot numbers
- **011_laboratory_results.sql** - Laboratory results with specimen tracking
- **012_vital_signs_standardization.sql** - Vital signs panels with LOINC codes
- **013_clinical_tests_diagnostic_imaging.sql** - Diagnostic reports, imaging studies, DICOM metadata
- **014_clinical_notes_documents.sql** - Clinical documentation with LOINC-coded note types
- **015_orders_service_requests.sql** - Service requests (orders) with PT authorization tracking
- **016_provenance.sql** - Data provenance and lineage tracking
- **017_medical_devices.sql** - UDI tracking for implants and DME

**Result:** 78% USCDI v3 compliance (17/22 data classes)

---

## Issues with Old Structure

### 1. **Unclear "Clean Slate"**
- Migration 006 was supposed to be a clean slate, but then 007-017 added on top
- Result: Two different "baseline" concepts in the history

### 2. **Duplicate Column Additions**
- **observations.category** added in BOTH Migration 009 and 011
- Migration 009: No default value
- Migration 011: DEFAULT 'exam'
- Result: Inconsistent data based on migration run order

### 3. **Missing USCDI Data Classes**
Discovered late:
- ❌ **Data Class #15:** Advance Directives (completely missing)
- ❌ **Data Class #20:** Procedures resource (only had ServiceRequests/orders)
- ❌ **Data Class #2:** Care Team Members incomplete (missing location, telecom)
- ❌ **Data Class #12:** Laboratory incomplete (missing Specimen resource)

### 4. **Architectural Issues**
- **UUID arrays without FK constraints** (diagnostic_reports.result_observation_ids)
- **Missing fields** (patients.suffix)
- **Weak check constraints** (state codes only validated length, not actual USPS codes)
- **No compliance tracking** (hard to know what % USCDI compliant we were)

### 5. **Confusing History**
Hard to answer: "What's the production schema?"
- Is it 006?
- Is it 017?
- Is it 006 + 007-017?
- What if some migrations didn't run?

---

## New Consolidated Structure

**Migration:** `001_uscdi_v3_complete_baseline.sql`

**Changes from old structure:**

### Added Tables (New - Previously Missing)
1. **advance_directives** - USCDI Data Class #15 (Advance Directive Observation)
2. **procedures** - USCDI Data Class #20 (Procedures - completed procedures, not just orders)
3. **specimens** - USCDI Data Class #12 (Laboratory - complete Specimen resource)

### Modified Tables (Fixed Issues)
1. **patients** - Added `suffix` field (USCDI required)
2. **care_team_members** - Added `address`, `phone`, `email` (USCDI required: Location, Telecom)
3. **observations** - Single `category` definition (no duplicate), proper constraints

### Replaced UUID Arrays with Junction Tables
1. **diagnostic_report_observations** - Replaces diagnostic_reports.result_observation_ids[]
2. **diagnostic_report_media** - Replaces diagnostic_reports.media_attachment_ids[]
3. **clinical_document_relations** - Replaces clinical_documents.related_document_ids[]

### Enhanced Constraints
1. **patients.state** - Full USPS state code validation (50 states + 6 territories)
2. **patients.sex** - Proper FHIR valueset constraint
3. **observations.category** - Complete FHIR observation-category valueset

### Added Tracking
1. **uscdi_compliance** table - Tracks USCDI v3 coverage (22/22 data classes)

---

## Statistics

### Before Consolidation (Migrations 001-017)
- **Migrations:** 17 files
- **Tables:** ~42 tables
- **USCDI v3 Coverage:** 78% (17/22 data classes)
- **Issues:** 5 missing data classes, 12 missing fields, architectural gaps
- **Complexity:** Hard to understand complete schema

### After Consolidation (Migration 001)
- **Migrations:** 1 file
- **Tables:** 52 tables
- **USCDI v3 Coverage:** 100% (22/22 data classes)
- **Issues:** All gaps fixed
- **Complexity:** Single source of truth, easy to understand

---

## How to Use This Archive

### For Reference Only
These migrations are **ARCHIVED** and should **NOT** be used for new deployments.

### To Understand History
If you want to see how the schema evolved over time, read these files in order:
1. Start with 001_fresh_mvp_schema.sql (original MVP)
2. Read through 002-005 (MVP enhancements)
3. Jump to 006_fhir_baseline.sql (FHIR refactor)
4. Read 007-017 (USCDI v3 additions)

### To Compare Old vs New
Compare any of these files to the new `001_uscdi_v3_complete_baseline.sql` to see what changed.

---

## Lessons Learned

1. **Clean slate means CLEAN SLATE** - Don't add incremental migrations on top of a "clean slate" migration
2. **Plan for 100% compliance upfront** - Don't discover missing data classes late
3. **Consolidate when you can** - Perfect time is when you have no production data
4. **Document everything** - Future you will thank you
5. **Use compliance tracking** - The uscdi_compliance table would have caught missing data classes early

---

## Migration to New Schema

### If Starting Fresh (Recommended)
1. Drop existing database
2. Create new database
3. Run `001_uscdi_v3_complete_baseline.sql`
4. Done!

### If Migrating Data (Not Recommended - No Production Data Should Exist)
If you somehow have production data:
1. Backup database: `pg_dump physio_ai > backup.sql`
2. Extract data from backup
3. Run new migration: `001_uscdi_v3_complete_baseline.sql`
4. Import data with proper transformations
5. Verify USCDI compliance

**But seriously:** We decided to consolidate BECAUSE we had no production data. If you're reading this and have production data, you missed the consolidation window.

---

## Questions?

If you have questions about this consolidation:
1. Read the USCDI Compliance Audit Report: `USCDI-COMPLIANCE-AUDIT-REPORT.md`
2. Read the Database Consolidation Checklist: `DATABASE-CONSOLIDATION-CHECKLIST.md`
3. Review the new migration: `migrations/001_uscdi_v3_complete_baseline.sql`

---

**Archived by:** Claude Code
**Archive Date:** 2025-11-09
**New Baseline:** `001_uscdi_v3_complete_baseline.sql`
**Status:** Historical reference only
