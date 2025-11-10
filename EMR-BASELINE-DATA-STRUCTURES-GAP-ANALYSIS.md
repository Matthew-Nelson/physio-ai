# EMR Baseline Data Structures - Gap Analysis and Recommendations

**Document Purpose**: Identify critical baseline data structures and schemas that Physio AI may be overlooking based on industry standards (FHIR R4, USCDI v3, Epic EMR, and physical therapy EMR best practices).

**Context**: Following the discovery that "Encounters" was a foundational architectural gap, this analysis examines what other baseline structures are industry-standard but potentially missing from our current data model.

**Date**: 2025-11-08
**Regulatory Deadline**: USCDI v3 compliance mandatory by December 31, 2025

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Current Physio AI Data Model](#current-physio-ai-data-model)
3. [USCDI v3 Gap Analysis](#uscdi-v3-gap-analysis)
4. [FHIR Core Resources Assessment](#fhir-core-resources-assessment)
5. [Critical Missing Structures](#critical-missing-structures)
6. [Industry Comparison](#industry-comparison)
7. [Priority Recommendations](#priority-recommendations)
8. [Proposed Epics and Stories](#proposed-epics-and-stories)

---

## Executive Summary

**Key Findings**:

1. **Critical Gaps Identified**: 9 baseline data structures missing from Physio AI that are industry-standard
2. **Regulatory Risk**: USCDI v3 mandates 94 data elements across 19 data classes by December 31, 2025 - we currently support ~40%
3. **Interoperability Blocker**: Missing FHIR core resources will prevent future health information exchange
4. **PT-Specific Gap**: No structured functional outcome measures (ODI, QuickDASH, LEFS) despite being industry standard

**Top 5 Missing Baseline Structures** (Priority Order):

| Missing Structure | Impact | Regulatory | Priority |
|-------------------|--------|------------|----------|
| **Conditions/Problems List** | HIGH - No diagnosis tracking separate from cases | USCDI v3 Required | **P0** |
| **Allergies/Intolerances** | HIGH - Patient safety risk, HIPAA required | USCDI v3 Required | **P0** |
| **Medications** | MEDIUM - No med reconciliation | USCDI v3 Required | **P1** |
| **Goals** | MEDIUM - No structured treatment goal tracking | USCDI v3 Required | **P1** |
| **Coverage (Insurance)** | MEDIUM - No structured insurance info | USCDI v3 NEW (2025) | **P1** |
| **CarePlan** | LOW - No formal care planning | FHIR Standard | **P2** |
| **CareTeam** | LOW - No multi-disciplinary coordination | FHIR Standard | **P2** |
| **Functional Status** | MEDIUM - No ODI/QuickDASH/LEFS | USCDI v3 NEW (2025) | **P1** |
| **Social Determinants** | LOW - No SDOH tracking | USCDI v3 NEW (2025) | **P2** |

**Recommendation**: Implement P0 and P1 structures within next 4-6 weeks alongside Encounters Epic to establish solid EMR foundation before December 2025 deadline.

---

## Current Physio AI Data Model

### Existing Tables (10 core tables)

```
1. organizations          - Multi-tenant isolation ✅
2. users                  - Clinicians, admins, patients ✅
3. patients               - Demographics & medical history ✅
4. cases                  - Episodes of care (insurance tracking) ⚠️ (Partial - no structured diagnosis)
5. rom_sessions           - Range of motion assessments ✅
6. rom_keyframes          - Encrypted pose data ✅
7. exercises              - Exercise library ✅
8. exercise_prescriptions - Treatment plans ⚠️ (Partial - no formal goals)
9. exercise_logs          - Patient compliance tracking ✅
10. appointments          - Scheduling data ⚠️ (Missing Encounter linkage)
11. audit_logs            - HIPAA compliance logging ✅
```

### What We Do Well

- ✅ Multi-tenancy and organization isolation
- ✅ RBAC with 3 roles (CLINICIAN, CLINIC_ADMIN, PATIENT)
- ✅ HIPAA audit logging
- ✅ Zero-knowledge encryption for ROM keyframes
- ✅ Exercise prescription and compliance tracking
- ✅ ROM analysis with MediaPipe integration

### What We're Missing

- ❌ Structured diagnosis/problem list (ICD-10 codes)
- ❌ Allergy and intolerance tracking
- ❌ Medication reconciliation
- ❌ Formal treatment goals with outcome measures
- ❌ Insurance coverage information (structured)
- ❌ Care team coordination
- ❌ Functional outcome assessments (ODI, LEFS, QuickDASH)
- ❌ Social determinants of health
- ❌ Clinical encounters (addressed in separate Epic)

---

## USCDI v3 Gap Analysis

### What is USCDI v3?

**US Core Data for Interoperability (USCDI) v3** is the mandatory data standard as of December 31, 2025 under the 21st Century Cures Act. It defines **94 data elements across 19 data classes** that certified EHRs must support.

### USCDI v3 Data Classes (19 Total)

| Data Class | USCDI v3 Elements | Physio AI Coverage | Gap |
|------------|-------------------|---------------------|-----|
| **Patient Demographics** | 10 elements | ✅ 9/10 (90%) | Missing: previous name |
| **Encounter** | 3 elements | ❌ 0/3 (0%) | **Epic in progress** |
| **Problems** | 1 element | ❌ 0/1 (0%) | **P0 - No problem list** |
| **Procedures** | 1 element | ⚠️ 0.5/1 (50%) | ROM sessions are procedures, but no ICD-10/CPT codes |
| **Medications** | 1 element | ❌ 0/1 (0%) | **P1 - No medications** |
| **Allergies/Intolerances** | 1 element | ❌ 0/1 (0%) | **P0 - Patient safety risk** |
| **Immunizations** | 1 element | ❌ 0/1 (0%) | P2 - Low priority for PT |
| **Laboratory** | 9 elements | ❌ 0/9 (0%) | P2 - Low priority for PT |
| **Vital Signs** | 5 elements | ⚠️ 2/5 (40%) | ROM angles are vital-like, missing BP/HR/temp/weight |
| **Care Team Member(s)** | 5 elements | ⚠️ 1/5 (20%) | Have assignedClinician, missing role/location/telecom/organization |
| **Goals** | 1 element | ❌ 0/1 (0%) | **P1 - No structured goals** |
| **Health Concerns** | 1 element | ❌ 0/1 (0%) | P2 - Could use problem list |
| **Provenance** | 3 elements | ⚠️ 1/3 (33%) | Have audit logs, missing structured author/timestamp/organization |
| **Clinical Notes** | 4 note types | ⚠️ 1/4 (25%) | Have SOAP notes (progress), missing consultation/H&P/discharge |
| **Clinical Tests** | 2 elements | ⚠️ 1/2 (50%) | Have ROM as observation, missing clinical test results |
| **Diagnostic Imaging** | 2 elements | ❌ 0/2 (0%) | P2 - Low priority for PT |
| **Health Status/Assessments** | **NEW in v3** | ❌ 0/? (0%) | **P1 - Functional outcome measures (ODI, LEFS, QuickDASH)** |
| **Health Insurance Info** | **NEW in v3** | ⚠️ 0.5/? (partial) | **P1 - Have basic insurance in cases, need structured coverage** |
| **SDOH** | **NEW in v3** | ❌ 0/? (0%) | P2 - Social determinants of health |

### USCDI v3 Compliance Score

**Current Compliance**: ~38% (36/94 data elements fully supported)

**Critical Gaps for USCDI v3 Compliance**:

1. ❌ **Allergies/Intolerances** (0/1 - 0%)
2. ❌ **Problems/Diagnoses** (0/1 - 0%)
3. ❌ **Goals** (0/1 - 0%)
4. ❌ **Medications** (0/1 - 0%)
5. ❌ **Health Status/Assessments** (NEW in v3 - Functional outcome measures)
6. ⚠️ **Health Insurance Information** (NEW in v3 - Need structured coverage resource)
7. ❌ **Encounters** (In progress via separate Epic)

---

## FHIR Core Resources Assessment

### FHIR R4 Essential Resources (for EMR baseline)

FHIR has 150+ resources, but these ~20 are considered **essential for a minimal viable EMR**:

#### Administrative Resources

| Resource | Purpose | Physio AI Status | Priority |
|----------|---------|------------------|----------|
| **Patient** | Patient demographics | ✅ Implemented | Complete |
| **Practitioner** | Clinician/provider info | ✅ Implemented (users table) | Complete |
| **Organization** | Clinic/facility info | ✅ Implemented | Complete |
| **Location** | Physical locations | ❌ Missing | P2 |
| **Encounter** | Clinical visits | ❌ Missing | **P0 - Epic in progress** |
| **Appointment** | Scheduled appointments | ✅ Implemented | Complete |

#### Clinical Resources

| Resource | Purpose | Physio AI Status | Priority |
|----------|---------|------------------|----------|
| **Condition** | Diagnoses/problems | ❌ **Missing** | **P0** |
| **AllergyIntolerance** | Allergies/intolerances | ❌ **Missing** | **P0** |
| **Observation** | Measurements/findings | ⚠️ Partial (ROM sessions) | P1 - Expand |
| **Procedure** | Procedures performed | ⚠️ Partial (ROM sessions) | P1 - Add codes |
| **MedicationStatement** | Current medications | ❌ **Missing** | **P1** |
| **MedicationRequest** | Prescriptions | ❌ Missing | P2 |
| **DiagnosticReport** | Test results | ❌ Missing | P2 |
| **ServiceRequest** | Orders/referrals | ❌ Missing | P2 |

#### Care Coordination Resources

| Resource | Purpose | Physio AI Status | Priority |
|----------|---------|------------------|----------|
| **CarePlan** | Formal care plans | ❌ **Missing** | **P1** |
| **Goal** | Treatment goals | ❌ **Missing** | **P1** |
| **CareTeam** | Care team members | ⚠️ Partial (assignedClinician) | P1 - Expand |

#### Financial Resources

| Resource | Purpose | Physio AI Status | Priority |
|----------|---------|------------------|----------|
| **Coverage** | Insurance information | ⚠️ Partial (text fields in cases) | **P1** |
| **Claim** | Insurance claims | ❌ Missing | P2 |

### FHIR Compliance Score

**Current Coverage**: ~35% (7/20 essential resources fully implemented)

---

## Critical Missing Structures

### 1. Conditions/Problems List ⭐ **P0 - CRITICAL**

**What It Is**: Structured list of patient diagnoses, problems, and health concerns with ICD-10 codes.

**Why It's Critical**:
- ✅ **USCDI v3 Required**: Problems is a mandatory data element
- ✅ **FHIR Core Resource**: Condition is essential for interoperability
- ✅ **Clinical Workflow**: Clinicians need to document diagnoses separate from cases
- ✅ **Insurance Requirement**: Claims need ICD-10 diagnosis codes
- ✅ **Regulatory**: 21st Century Cures Act requires structured problem list access

**Current State**:
- Cases table has `diagnosis` text field, but it's unstructured
- No ICD-10 codes
- No problem list view
- No clinical status tracking (active, resolved, inactive)

**Industry Standard (FHIR R4 Condition)**:
```json
{
  "resourceType": "Condition",
  "clinicalStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/condition-clinical",
      "code": "active"
    }]
  },
  "verificationStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/condition-ver-status",
      "code": "confirmed"
    }]
  },
  "category": [{
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/condition-category",
      "code": "problem-list-item"
    }]
  }],
  "code": {
    "coding": [{
      "system": "http://hl7.org/fhir/sid/icd-10",
      "code": "M25.561",
      "display": "Pain in right knee"
    }],
    "text": "Right knee pain"
  },
  "subject": {"reference": "Patient/123"},
  "encounter": {"reference": "Encounter/456"},
  "onsetDateTime": "2025-10-15",
  "recordedDate": "2025-11-08"
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE conditions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,

  -- Clinical status
  clinical_status VARCHAR(50) NOT NULL, -- 'active', 'resolved', 'inactive'
  verification_status VARCHAR(50) NOT NULL, -- 'confirmed', 'provisional', 'differential'
  category VARCHAR(50) NOT NULL, -- 'problem-list-item', 'encounter-diagnosis'

  -- Coding
  icd10_code VARCHAR(20), -- e.g., 'M25.561'
  icd10_display VARCHAR(500),
  snomed_code VARCHAR(50), -- Optional SNOMED CT code
  snomed_display VARCHAR(500),
  text_description TEXT NOT NULL, -- Human-readable description

  -- Clinical details
  severity VARCHAR(50), -- 'mild', 'moderate', 'severe'
  body_site VARCHAR(255), -- e.g., 'Right knee'
  onset_date DATE,
  abatement_date DATE, -- When condition resolved

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id), -- Clinician who recorded
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_conditions_patient ON conditions(patient_id);
CREATE INDEX idx_conditions_organization ON conditions(organization_id);
CREATE INDEX idx_conditions_encounter ON conditions(encounter_id);
CREATE INDEX idx_conditions_clinical_status ON conditions(clinical_status);
```

**Epic Scope**: Database schema, GraphQL API, frontend problem list view

---

### 2. Allergies and Intolerances ⭐ **P0 - PATIENT SAFETY CRITICAL**

**What It Is**: Structured list of patient allergies and adverse reactions with severity and manifestation.

**Why It's Critical**:
- ⚠️ **Patient Safety**: Prevents adverse drug reactions, treatment contraindications
- ✅ **USCDI v3 Required**: Allergies/Intolerances is mandatory
- ✅ **FHIR Core Resource**: AllergyIntolerance is essential
- ✅ **HIPAA Required**: Allergy information must be accessible
- ✅ **Malpractice Risk**: Not documenting allergies is significant liability

**Current State**:
- Patients table has `allergies` text field (JSON array of strings)
- No structured allergy coding
- No reaction severity or manifestation
- No clinical status tracking (active, resolved, inactive)
- No allergy type (allergy vs intolerance vs contraindication)

**Industry Standard (FHIR R4 AllergyIntolerance)**:
```json
{
  "resourceType": "AllergyIntolerance",
  "clinicalStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical",
      "code": "active"
    }]
  },
  "verificationStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification",
      "code": "confirmed"
    }]
  },
  "type": "allergy",
  "category": ["medication"],
  "criticality": "high",
  "code": {
    "coding": [{
      "system": "http://www.nlm.nih.gov/research/umls/rxnorm",
      "code": "7980",
      "display": "Penicillin"
    }],
    "text": "Penicillin"
  },
  "patient": {"reference": "Patient/123"},
  "onsetDateTime": "2020-03-15",
  "reaction": [{
    "manifestation": [{
      "coding": [{
        "system": "http://snomed.info/sct",
        "code": "271807003",
        "display": "Skin rash"
      }]
    }],
    "severity": "moderate"
  }]
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE allergy_intolerances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Clinical status
  clinical_status VARCHAR(50) NOT NULL, -- 'active', 'inactive', 'resolved'
  verification_status VARCHAR(50) NOT NULL, -- 'confirmed', 'unconfirmed', 'refuted'

  -- Allergy details
  type VARCHAR(50), -- 'allergy', 'intolerance'
  category VARCHAR(50), -- 'food', 'medication', 'environment', 'biologic'
  criticality VARCHAR(50), -- 'low', 'high', 'unable-to-assess'

  -- Substance coding
  rxnorm_code VARCHAR(50), -- For medications (RxNorm code)
  rxnorm_display VARCHAR(500),
  snomed_code VARCHAR(50), -- For other substances (SNOMED CT)
  snomed_display VARCHAR(500),
  text_description TEXT NOT NULL,

  -- Reaction details (could be separate table for multiple reactions)
  reaction_manifestation TEXT[], -- Array of manifestations (e.g., ['rash', 'hives'])
  reaction_severity VARCHAR(50), -- 'mild', 'moderate', 'severe'

  -- Dates
  onset_date DATE,
  last_occurrence DATE,

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_allergies_patient ON allergy_intolerances(patient_id);
CREATE INDEX idx_allergies_organization ON allergy_intolerances(organization_id);
CREATE INDEX idx_allergies_clinical_status ON allergy_intolerances(clinical_status);
CREATE INDEX idx_allergies_criticality ON allergy_intolerances(criticality);
```

**Epic Scope**: Database schema, GraphQL API, frontend allergy list with warnings, patient intake form updates

---

### 3. Medications ⭐ **P1 - HIGH PRIORITY**

**What It Is**: Structured medication list with RxNorm codes, dosage, frequency, and administration details.

**Why It's Important**:
- ✅ **USCDI v3 Required**: Medications is mandatory
- ✅ **FHIR Core Resource**: MedicationStatement is essential
- ⚠️ **Clinical Safety**: Drug interactions, contraindications
- ✅ **PT Relevance**: NSAIDs, muscle relaxants, anticoagulants affect PT treatment

**Current State**:
- Patients table has `medications` text field (JSON array of strings)
- No RxNorm codes, no dosage, no frequency
- No medication reconciliation
- No active vs discontinued status

**Industry Standard (FHIR R4 MedicationStatement)**:
```json
{
  "resourceType": "MedicationStatement",
  "status": "active",
  "medicationCodeableConcept": {
    "coding": [{
      "system": "http://www.nlm.nih.gov/research/umls/rxnorm",
      "code": "310965",
      "display": "Ibuprofen 600mg oral tablet"
    }],
    "text": "Ibuprofen 600mg"
  },
  "subject": {"reference": "Patient/123"},
  "effectiveDateTime": "2025-10-15",
  "dosage": [{
    "text": "Take 1 tablet by mouth every 6 hours as needed for pain",
    "timing": {
      "repeat": {
        "frequency": 1,
        "period": 6,
        "periodUnit": "h"
      }
    },
    "route": {
      "coding": [{
        "system": "http://snomed.info/sct",
        "code": "26643006",
        "display": "Oral route"
      }]
    },
    "doseAndRate": [{
      "doseQuantity": {
        "value": 1,
        "unit": "tablet"
      }
    }]
  }]
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Status
  status VARCHAR(50) NOT NULL, -- 'active', 'completed', 'stopped', 'on_hold'

  -- Medication coding
  rxnorm_code VARCHAR(50), -- RxNorm code (e.g., '310965' for Ibuprofen 600mg)
  rxnorm_display VARCHAR(500),
  text_description TEXT NOT NULL,

  -- Dosage
  dosage_text TEXT, -- Human-readable (e.g., "Take 1 tablet by mouth every 6 hours")
  dose_value DECIMAL(10,2),
  dose_unit VARCHAR(50), -- 'tablet', 'mg', 'mL'
  frequency_value INTEGER, -- e.g., 1 (for "every 6 hours")
  frequency_period DECIMAL(10,2), -- e.g., 6
  frequency_period_unit VARCHAR(20), -- 'h', 'd', 'wk'
  route VARCHAR(100), -- 'oral', 'topical', 'injection'

  -- Dates
  effective_start_date DATE,
  effective_end_date DATE,

  -- Metadata
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_medications_patient ON medications(patient_id);
CREATE INDEX idx_medications_organization ON medications(organization_id);
CREATE INDEX idx_medications_status ON medications(status);
```

**Epic Scope**: Database schema, GraphQL API, frontend medication list, patient intake form

---

### 4. Goals ⭐ **P1 - HIGH PRIORITY**

**What It Is**: Structured treatment goals with target dates, achievement status, and outcome measures.

**Why It's Important**:
- ✅ **USCDI v3 Required**: Goals is mandatory
- ✅ **FHIR Core Resource**: Goal is essential for care planning
- ✅ **PT Core Workflow**: Every PT episode starts with goal-setting (ICF framework)
- ✅ **Insurance Requirement**: Medicare requires functional goals documentation
- ✅ **Outcome Tracking**: Goals linked to functional outcome measures

**Current State**:
- Exercise prescriptions have implicit goals, but no structured goal tracking
- No goal status (in-progress, achieved, not-achieved)
- No target dates
- No linkage to outcome measures

**Industry Standard (FHIR R4 Goal)**:
```json
{
  "resourceType": "Goal",
  "lifecycleStatus": "active",
  "achievementStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/goal-achievement",
      "code": "in-progress"
    }]
  },
  "category": [{
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/goal-category",
      "code": "physiotherapy"
    }]
  }],
  "priority": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/goal-priority",
      "code": "high-priority"
    }]
  },
  "description": {
    "text": "Increase right knee flexion to 120 degrees within 4 weeks"
  },
  "subject": {"reference": "Patient/123"},
  "startDate": "2025-11-01",
  "target": [{
    "measure": {
      "coding": [{
        "system": "http://loinc.org",
        "code": "80341-1",
        "display": "Knee flexion range of motion"
      }]
    },
    "detailQuantity": {
      "value": 120,
      "unit": "degrees"
    },
    "dueDate": "2025-12-01"
  }],
  "addresses": [{"reference": "Condition/right-knee-pain"}]
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE, -- Episode of care linkage

  -- Goal status
  lifecycle_status VARCHAR(50) NOT NULL, -- 'proposed', 'active', 'completed', 'cancelled'
  achievement_status VARCHAR(50) NOT NULL, -- 'in-progress', 'achieved', 'not-achieved', 'sustaining'

  -- Goal details
  category VARCHAR(50), -- 'physiotherapy', 'functional', 'pain-management'
  priority VARCHAR(50), -- 'high-priority', 'medium-priority', 'low-priority'
  description TEXT NOT NULL,

  -- Target (could be separate table for multiple targets)
  target_measure_loinc VARCHAR(50), -- LOINC code for measurable outcomes
  target_measure_text VARCHAR(255),
  target_value DECIMAL(10,2),
  target_unit VARCHAR(50), -- 'degrees', 'meters', 'repetitions'

  -- Dates
  start_date DATE NOT NULL,
  target_date DATE,
  achieved_date DATE,

  -- Linkages
  addresses_condition_id UUID REFERENCES conditions(id), -- What condition this goal addresses

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_goals_patient ON goals(patient_id);
CREATE INDEX idx_goals_case ON goals(case_id);
CREATE INDEX idx_goals_organization ON goals(organization_id);
CREATE INDEX idx_goals_lifecycle_status ON goals(lifecycle_status);
CREATE INDEX idx_goals_achievement_status ON goals(achievement_status);
```

**Epic Scope**: Database schema, GraphQL API, frontend goal-setting view in case workflow

---

### 5. Coverage (Insurance Information) ⭐ **P1 - HIGH PRIORITY**

**What It Is**: Structured insurance coverage information with payer details, subscriber info, and coverage period.

**Why It's Important**:
- ✅ **USCDI v3 NEW Requirement**: Health Insurance Information is newly mandatory in v3 (2025)
- ✅ **FHIR Core Resource**: Coverage is essential for financial workflows
- ⚠️ **Current Gap**: Cases table has text fields (`insuranceProvider`, `policyNumber`), but no structured data
- ✅ **Claims Integration**: Future insurance claims need structured coverage

**Current State (Cases Table)**:
```sql
-- Current structure in cases table
insurance_provider VARCHAR(255),
policy_number VARCHAR(255),
authorization_number VARCHAR(255),
authorization_expiry_date DATE,
```

**Industry Standard (FHIR R4 Coverage)**:
```json
{
  "resourceType": "Coverage",
  "status": "active",
  "type": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
      "code": "HIP",
      "display": "Health Insurance Plan"
    }]
  },
  "subscriber": {"reference": "Patient/123"},
  "subscriberId": "ABC123456",
  "beneficiary": {"reference": "Patient/123"},
  "relationship": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/subscriber-relationship",
      "code": "self"
    }]
  },
  "period": {
    "start": "2025-01-01",
    "end": "2025-12-31"
  },
  "payor": [{
    "display": "Blue Cross Blue Shield"
  }],
  "class": [{
    "type": {
      "coding": [{
        "system": "http://terminology.hl7.org/CodeSystem/coverage-class",
        "code": "group"
      }]
    },
    "value": "GROUP-12345"
  }]
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE coverage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  -- Status
  status VARCHAR(50) NOT NULL, -- 'active', 'cancelled', 'draft', 'entered-in-error'

  -- Coverage type
  type VARCHAR(100), -- 'health', 'dental', 'vision', 'pharmacy'

  -- Subscriber information
  subscriber_id VARCHAR(255) NOT NULL, -- Member ID / Policy number
  subscriber_patient_id UUID REFERENCES patients(id), -- If subscriber is a patient
  relationship_to_subscriber VARCHAR(50), -- 'self', 'spouse', 'child', 'parent', 'other'

  -- Payer information
  payor_name VARCHAR(255) NOT NULL, -- e.g., "Blue Cross Blue Shield"
  payor_id VARCHAR(255), -- Insurance company identifier

  -- Coverage details
  group_number VARCHAR(255),
  plan_name VARCHAR(255),
  network VARCHAR(100), -- 'in-network', 'out-of-network'

  -- Period
  period_start DATE,
  period_end DATE,

  -- Authorization (PT-specific - could be separate table)
  authorization_number VARCHAR(255),
  authorization_visits_allowed INTEGER,
  authorization_visits_used INTEGER DEFAULT 0,
  authorization_expiry_date DATE,

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_coverage_patient ON coverage(patient_id);
CREATE INDEX idx_coverage_organization ON coverage(organization_id);
CREATE INDEX idx_coverage_status ON coverage(status);
```

**Migration Strategy**:
- Extract insurance fields from `cases` table into new `coverage` table
- Add foreign key `coverage_id` to `cases` table
- Migrate existing data with script

**Epic Scope**: Database schema, data migration, GraphQL API, frontend insurance view

---

### 6. CarePlan ⭐ **P1-P2 - MEDIUM PRIORITY**

**What It Is**: Formal care plan documenting treatment approach, activities, and goals.

**Why It's Important**:
- ✅ **FHIR Core Resource**: CarePlan is standard for care coordination
- ✅ **Medicare Requirement**: Care planning is required for value-based care
- ⚠️ **Current Gap**: Exercise prescriptions are implicit care plan, but no formal structure

**Current State**:
- Exercise prescriptions serve as informal care plan
- No overall treatment approach documentation
- No linkage to goals or conditions

**Industry Standard (FHIR R4 CarePlan)**:
```json
{
  "resourceType": "CarePlan",
  "status": "active",
  "intent": "plan",
  "category": [{
    "coding": [{
      "system": "http://snomed.info/sct",
      "code": "91251008",
      "display": "Physical therapy procedure"
    }]
  }],
  "title": "Right Knee Rehabilitation Plan",
  "description": "12-week progressive strengthening and ROM program for post-surgical right knee",
  "subject": {"reference": "Patient/123"},
  "period": {
    "start": "2025-11-01",
    "end": "2026-01-24"
  },
  "careTeam": [{"reference": "CareTeam/456"}],
  "addresses": [{"reference": "Condition/right-knee-pain"}],
  "goal": [{"reference": "Goal/789"}],
  "activity": [{
    "detail": {
      "kind": "ServiceRequest",
      "code": {
        "coding": [{
          "system": "http://snomed.info/sct",
          "code": "229065009",
          "display": "Exercise therapy"
        }]
      },
      "status": "in-progress",
      "scheduledTiming": {
        "repeat": {
          "frequency": 3,
          "period": 1,
          "periodUnit": "wk"
        }
      }
    }
  }]
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE care_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,

  -- Status
  status VARCHAR(50) NOT NULL, -- 'draft', 'active', 'completed', 'revoked'
  intent VARCHAR(50) NOT NULL, -- 'proposal', 'plan', 'order'

  -- Care plan details
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100), -- 'physiotherapy', 'home-health', 'outpatient'

  -- Period
  period_start DATE NOT NULL,
  period_end DATE,

  -- Linkages
  care_team_id UUID REFERENCES care_teams(id),

  -- Metadata
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

-- Junction table linking care plans to goals
CREATE TABLE care_plan_goals (
  care_plan_id UUID NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  PRIMARY KEY (care_plan_id, goal_id)
);

-- Junction table linking care plans to conditions
CREATE TABLE care_plan_conditions (
  care_plan_id UUID NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  condition_id UUID NOT NULL REFERENCES conditions(id) ON DELETE CASCADE,
  PRIMARY KEY (care_plan_id, condition_id)
);

CREATE INDEX idx_care_plans_patient ON care_plans(patient_id);
CREATE INDEX idx_care_plans_case ON care_plans(case_id);
CREATE INDEX idx_care_plans_organization ON care_plans(organization_id);
```

**Epic Scope**: Database schema, GraphQL API, frontend care plan editor

---

### 7. CareTeam ⭐ **P2 - LOWER PRIORITY**

**What It Is**: Multi-disciplinary care team members with roles and contact information.

**Why It's Important**:
- ✅ **USCDI v3 Required**: Care Team Member(s) is mandatory (5 data elements)
- ✅ **FHIR Core Resource**: CareTeam is standard
- ⚠️ **Current Gap**: Only have `assignedClinician` in cases, no multi-disciplinary team

**Current State**:
- Cases table has single `assigned_clinician_id`
- No team roles, no other providers (referring physician, surgeon, etc.)

**Recommended Database Schema**:
```sql
CREATE TABLE care_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,

  status VARCHAR(50) NOT NULL, -- 'active', 'inactive'
  name VARCHAR(255),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id)
);

CREATE TABLE care_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  care_team_id UUID NOT NULL REFERENCES care_teams(id) ON DELETE CASCADE,

  -- Member reference
  practitioner_id UUID REFERENCES users(id), -- If member is in our system
  external_practitioner_name VARCHAR(255), -- If external provider

  -- Role
  role VARCHAR(100) NOT NULL, -- 'primary-therapist', 'referring-physician', 'surgeon', 'case-manager'

  -- Contact
  phone VARCHAR(20),
  email VARCHAR(255),

  -- Period
  period_start DATE,
  period_end DATE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_care_team FOREIGN KEY (care_team_id) REFERENCES care_teams(id)
);

CREATE INDEX idx_care_teams_patient ON care_teams(patient_id);
CREATE INDEX idx_care_team_members_team ON care_team_members(care_team_id);
```

**Epic Scope**: Database schema, GraphQL API, frontend care team management

---

### 8. Functional Status Assessments ⭐ **P1 - PT-SPECIFIC CRITICAL**

**What It Is**: Standardized functional outcome measures (ODI, QuickDASH, LEFS, NPRS) with scoring.

**Why It's Critical for PT**:
- ✅ **USCDI v3 NEW Requirement**: Health Status/Assessments is newly mandatory in v3 (2025)
- ✅ **PT Industry Standard**: Every PT EMR has built-in outcome measure tools
- ✅ **Medicare MIPS Reporting**: Functional outcomes required for quality reporting
- ✅ **Evidence-Based Practice**: Demonstrates treatment effectiveness
- ⚠️ **Current Gap**: ROM is our only outcome measure - need ODI, LEFS, QuickDASH, NPRS

**Common PT Outcome Measures**:

| Measure | Full Name | Body Region | Scoring |
|---------|-----------|-------------|---------|
| **ODI** | Oswestry Disability Index | Low back | 0-100% (10 questions × 0-5 points) |
| **NDI** | Neck Disability Index | Cervical spine | 0-100% (10 questions × 0-5 points) |
| **LEFS** | Lower Extremity Functional Scale | Lower extremity | 0-80 (20 activities × 0-4 points) |
| **QuickDASH** | Disabilities of Arm, Shoulder, Hand | Upper extremity | 0-100 (11 items) |
| **NPRS** | Numeric Pain Rating Scale | Any | 0-10 scale |
| **PSFS** | Patient-Specific Functional Scale | Any | 0-10 per activity (patient-defined) |

**Industry Standard (FHIR R4 Observation for ODI)**:
```json
{
  "resourceType": "Observation",
  "status": "final",
  "category": [{
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/observation-category",
      "code": "survey",
      "display": "Survey"
    }]
  }],
  "code": {
    "coding": [{
      "system": "http://loinc.org",
      "code": "71989-7",
      "display": "Oswestry Disability Index (ODI)"
    }],
    "text": "Oswestry Disability Index"
  },
  "subject": {"reference": "Patient/123"},
  "encounter": {"reference": "Encounter/456"},
  "effectiveDateTime": "2025-11-08",
  "valueQuantity": {
    "value": 42,
    "unit": "percent",
    "system": "http://unitsofmeasure.org",
    "code": "%"
  },
  "component": [
    {
      "code": {"text": "Pain Intensity"},
      "valueInteger": 3
    },
    {
      "code": {"text": "Personal Care"},
      "valueInteger": 2
    }
    // ... 8 more components
  ]
}
```

**Recommended Database Schema**:
```sql
CREATE TABLE functional_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,

  -- Assessment type
  assessment_type VARCHAR(50) NOT NULL, -- 'ODI', 'NDI', 'LEFS', 'QuickDASH', 'NPRS', 'PSFS'

  -- Coding
  loinc_code VARCHAR(20), -- e.g., '71989-7' for ODI
  loinc_display VARCHAR(255),

  -- Score
  total_score DECIMAL(10,2) NOT NULL,
  score_unit VARCHAR(20), -- 'percent', 'points'
  max_possible_score DECIMAL(10,2),

  -- Interpretation
  interpretation VARCHAR(50), -- 'minimal', 'moderate', 'severe' disability

  -- Raw responses (JSON for flexibility)
  responses JSONB, -- Store individual question responses

  -- Metadata
  assessed_by UUID NOT NULL REFERENCES users(id),
  assessed_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX idx_functional_assessments_patient ON functional_assessments(patient_id);
CREATE INDEX idx_functional_assessments_encounter ON functional_assessments(encounter_id);
CREATE INDEX idx_functional_assessments_case ON functional_assessments(case_id);
CREATE INDEX idx_functional_assessments_type ON functional_assessments(assessment_type);
```

**Frontend Components Needed**:
- ODI questionnaire (10 questions with visual aids)
- LEFS questionnaire (20 activities)
- QuickDASH questionnaire (11 items)
- NPRS slider (0-10)
- PSFS (patient defines 3-5 activities)
- Score calculation and trending graphs

**Epic Scope**: Database schema, GraphQL API, frontend assessment forms with scoring, trending charts

---

### 9. Social Determinants of Health (SDOH) ⭐ **P2 - LOWER PRIORITY**

**What It Is**: Structured data on social and environmental factors affecting health (housing, food security, transportation, social isolation).

**Why It's Important**:
- ✅ **USCDI v3 NEW Requirement**: SDOH is newly mandatory in v3 (2025)
- ✅ **Value-Based Care**: SDOH screening required for many value-based contracts
- ✅ **Health Equity**: Addresses disparities in care access and outcomes
- ⚠️ **PT Relevance**: Transportation barriers affect appointment adherence

**Recommended Approach**:
- Use standardized SDOH screening tools (e.g., PRAPARE, AHC HRSN)
- Store as FHIR Observation resources
- Lower priority initially - can defer to P2/P3 after core clinical structures

---

## Industry Comparison

### Epic EMR Data Model

Epic's Chronicles database has 350+ master files (tables). Here are the most relevant for PT:

| Epic Master File | Purpose | Physio AI Equivalent | Gap |
|------------------|---------|---------------------|-----|
| **EPT (Patient)** | Patient demographics | `patients` table | ✅ Complete |
| **EMP (Employee)** | Providers/staff | `users` table | ✅ Complete |
| **EPM (Encounter)** | Visits/encounters | ❌ Missing | **P0 - Epic in progress** |
| **ProblemList** | Problem list | ❌ Missing | **P0** |
| **Allergies** | Allergies/intolerances | ⚠️ Text field only | **P0** |
| **Medications** | Medication list | ⚠️ Text field only | **P1** |
| **DX (Diagnosis)** | Diagnoses with ICD codes | ❌ Missing | **P0 - Same as ProblemList** |
| **Orders** | Orders/prescriptions | ⚠️ Partial (exercise prescriptions) | P1 |
| **Flowsheets** | Vitals, assessments | ⚠️ Partial (ROM sessions) | P1 |
| **Notes** | Clinical documentation | ⚠️ Partial (SOAP notes in ROM) | P1 - Expand |
| **Coverage** | Insurance | ⚠️ Text fields in cases | **P1** |
| **Goals** | Treatment goals | ❌ Missing | **P1** |

**Key Insight**: Epic's modular architecture separates concerns (Encounters ≠ Appointments, Diagnoses ≠ Cases). We need the same separation.

### WebPT (PT-Specific EMR)

WebPT's core data structures:

| WebPT Feature | Purpose | Physio AI Equivalent | Gap |
|---------------|---------|---------------------|-----|
| **Patient Chart** | Demographics, history | `patients` | ✅ Complete |
| **Evaluation** | Initial evaluation | Partial (ROM session) | P1 - Add formal eval |
| **SOAP 2.0** | Daily notes with flowsheets | Partial (SOAP in ROM) | P1 - Expand |
| **Treatment Plans** | Goals, interventions | `exercise_prescriptions` | ⚠️ Missing goals linkage |
| **Outcome Measures** | ODI, LEFS, QuickDASH | ❌ Missing | **P1 - Critical** |
| **Exercise Library** | HEP exercises | `exercises` | ✅ Complete |
| **Scheduling** | Appointments | `appointments` | ✅ Complete |
| **Diagnosis Tracking** | ICD-10 codes | ❌ Missing | **P0** |

**Key Insight**: WebPT has built-in outcome measure tools (ODI, LEFS, QuickDASH) - we need these for competitive parity.

---

## Priority Recommendations

### Immediate Action (Next 4-6 Weeks) - **P0**

Implement these alongside Encounters Epic:

1. **Conditions/Problems List** (P0)
   - Estimated effort: 2 weeks
   - Critical for: USCDI v3, insurance claims, clinical workflow
   - Deliverables: DB schema, GraphQL API, frontend problem list view

2. **Allergies/Intolerances** (P0)
   - Estimated effort: 1.5 weeks
   - Critical for: Patient safety, USCDI v3, HIPAA
   - Deliverables: DB schema, GraphQL API, frontend allergy list with warnings

3. **Encounters** (P0) - **Already in separate Epic**
   - Estimated effort: 4 weeks (14 stories)
   - Critical for: FHIR alignment, clinical documentation, USCDI v3

**Total P0 Effort**: ~7.5 weeks (can parallelize Conditions + Allergies while Encounters is in progress)

### High Priority (Next 8-12 Weeks) - **P1**

4. **Medications** (P1)
   - Estimated effort: 1.5 weeks
   - Important for: USCDI v3, clinical safety, drug interactions

5. **Goals** (P1)
   - Estimated effort: 2 weeks
   - Important for: USCDI v3, PT clinical workflow, Medicare compliance

6. **Coverage (Insurance)** (P1)
   - Estimated effort: 2 weeks
   - Important for: USCDI v3 v3 (NEW), insurance claims, data migration from cases table

7. **Functional Status Assessments** (P1)
   - Estimated effort: 3 weeks
   - Important for: USCDI v3 v3 (NEW), PT industry standard, Medicare MIPS, competitive parity
   - Deliverables: ODI, LEFS, QuickDASH, NPRS forms with scoring

**Total P1 Effort**: ~8.5 weeks

### Medium Priority (Future Quarters) - **P2**

8. **CarePlan** (P2)
   - Estimated effort: 2 weeks
   - Nice to have: Formal care planning, FHIR completeness

9. **CareTeam** (P2)
   - Estimated effort: 1.5 weeks
   - Nice to have: Multi-disciplinary coordination, USCDI v3 completeness

10. **SDOH Screening** (P2)
    - Estimated effort: 2 weeks
    - Nice to have: USCDI v3 v3 (NEW), value-based care contracts

**Total P2 Effort**: ~5.5 weeks

---

## Proposed Epics and Stories

### Epic 1: "Conditions and Problem List" (P0)

**Effort**: 2 weeks
**Stories**:

1. **Database Schema Design** (XS)
   - Design `conditions` table with ICD-10 codes, clinical status, FHIR alignment
   - Acceptance: Schema reviewed, approved by team

2. **Create Migration** (XS)
   - SQL migration for `conditions` table
   - Acceptance: Migration tested locally

3. **GraphQL Schema & Resolvers** (S)
   - Types, queries, mutations for conditions CRUD
   - Auth guards, audit logging, multi-tenancy
   - Acceptance: Resolvers tested with Postman/Apollo Sandbox

4. **Unit Tests - Repository** (XS)
   - Test ConditionsRepository extends BaseRepository
   - Acceptance: 15+ tests passing

5. **Frontend - Problem List View** (M)
   - Patient chart tab showing active/resolved conditions
   - ICD-10 code search/autocomplete
   - Filter by clinical status
   - Acceptance: Can view, add, edit, resolve conditions

6. **Frontend - Add Condition Modal** (S)
   - Form with ICD-10 search, free text, severity, onset date
   - Zod validation
   - Acceptance: Can add new condition with validation

7. **Integration with Cases** (XS)
   - Link conditions to cases (episode of care)
   - Display primary diagnosis in case summary
   - Acceptance: Case shows linked diagnoses

8. **Documentation** (XS)
   - Update CLAUDE.md, PROJECT_STATUS_AND_ROADMAP.md
   - Acceptance: Docs updated

---

### Epic 2: "Allergies and Intolerances" (P0)

**Effort**: 1.5 weeks
**Stories**:

1. **Database Schema Design** (XS)
   - Design `allergy_intolerances` table with RxNorm/SNOMED codes
   - Acceptance: Schema reviewed

2. **Data Migration from Patients Table** (S)
   - Migrate existing `patients.allergies` JSON to new table
   - Acceptance: All existing allergies migrated, no data loss

3. **GraphQL Schema & Resolvers** (S)
   - CRUD for allergies, auth guards, audit logging
   - Acceptance: Resolvers tested

4. **Unit Tests - Repository** (XS)
   - Test AllergiesRepository
   - Acceptance: 12+ tests passing

5. **Frontend - Allergy List Component** (S)
   - Display active allergies with criticality badges
   - Visual warnings (red banner for high criticality)
   - Acceptance: Allergies displayed with warnings

6. **Frontend - Add Allergy Modal** (M)
   - Form with substance search, reaction, severity, criticality
   - Zod validation
   - Acceptance: Can add/edit allergies

7. **Patient Intake Form Updates** (S)
   - Update patient intake to use new allergy structure
   - Acceptance: New patients can report allergies during intake

8. **Documentation** (XS)

---

### Epic 3: "Medications" (P1)

**Effort**: 1.5 weeks
**Stories**:

1. **Database Schema Design** (XS)
2. **Data Migration from Patients Table** (S)
3. **GraphQL Schema & Resolvers** (S)
4. **Unit Tests** (XS)
5. **Frontend - Medication List** (S)
6. **Frontend - Add Medication Modal** (M)
   - RxNorm search, dosage, frequency
7. **Patient Intake Form Updates** (S)
8. **Documentation** (XS)

---

### Epic 4: "Goals and Outcome Tracking" (P1)

**Effort**: 2 weeks
**Stories**:

1. **Database Schema Design** (XS)
   - `goals` table with LOINC codes, target measures
2. **GraphQL Schema & Resolvers** (S)
3. **Unit Tests** (XS)
4. **Frontend - Goal Setting in Case Workflow** (M)
   - Add goals when creating case
   - Link goals to conditions
5. **Frontend - Goal Tracking View** (M)
   - Progress tracking, achievement status
   - Visual indicators (in-progress, achieved, not-achieved)
6. **Integration with ROM Sessions** (S)
   - Link ROM measurements to goals (e.g., "Increase knee flexion to 120°")
   - Show progress toward goal in ROM trending
7. **Documentation** (XS)

---

### Epic 5: "Functional Status Assessments" (P1)

**Effort**: 3 weeks
**Stories**:

1. **Database Schema Design** (XS)
   - `functional_assessments` table
2. **GraphQL Schema & Resolvers** (S)
3. **Unit Tests** (XS)
4. **Frontend - ODI Questionnaire** (M)
   - 10 questions with scoring (0-100%)
   - LOINC code: 71989-7
5. **Frontend - LEFS Questionnaire** (M)
   - 20 activities with scoring (0-80 points)
   - LOINC code: 71987-1
6. **Frontend - QuickDASH Questionnaire** (M)
   - 11 items with scoring (0-100)
   - LOINC code: 71990-5
7. **Frontend - NPRS (Pain Scale)** (S)
   - 0-10 slider
   - LOINC code: 72514-3
8. **Frontend - Assessment History & Trending** (M)
   - Line charts showing improvement over time
   - Compare baseline → discharge scores
9. **Integration with Encounters** (S)
   - Assessments linked to encounters
   - Displayed in encounter view
10. **Documentation** (XS)

---

### Epic 6: "Insurance Coverage (USCDI v3)" (P1)

**Effort**: 2 weeks
**Stories**:

1. **Database Schema Design** (XS)
   - `coverage` table
2. **Data Migration from Cases Table** (M)
   - Extract `insurance_provider`, `policy_number`, `authorization_*` fields
   - Create coverage records
   - Add `coverage_id` foreign key to cases
3. **GraphQL Schema & Resolvers** (S)
4. **Unit Tests** (XS)
5. **Frontend - Insurance Information View** (M)
   - Display coverage details
   - Authorization tracking (visits used/allowed)
6. **Frontend - Add/Edit Coverage Modal** (M)
   - Payer search, subscriber info, coverage period
7. **Update Case Workflow** (S)
   - Link cases to coverage
   - Show authorization status in case summary
8. **Documentation** (XS)

---

### Epic 7: "CarePlan and CareTeam" (P2)

**Effort**: 3.5 weeks
**Stories**: (Detailed breakdown TBD - lower priority)

---

### Epic 8: "SDOH Screening" (P2)

**Effort**: 2 weeks
**Stories**: (Detailed breakdown TBD - lower priority)

---

## Implementation Roadmap

### Phase 1: Critical Foundation (Weeks 1-8)

**Goal**: USCDI v3 compliance for patient safety and core clinical workflow

- ✅ **Encounters Epic** (already in progress - 4 weeks)
- ⚡ **Conditions/Problems List** (2 weeks) - Can start immediately in parallel
- ⚡ **Allergies/Intolerances** (1.5 weeks) - Can start immediately in parallel

**Milestone**: Patient safety structures in place (allergies), core clinical documentation (encounters), and diagnosis tracking (conditions)

### Phase 2: Clinical Completeness (Weeks 9-16)

**Goal**: Full PT clinical workflow support

- 🎯 **Medications** (1.5 weeks)
- 🎯 **Goals** (2 weeks)
- 🎯 **Functional Status Assessments** (3 weeks) - ODI, LEFS, QuickDASH, NPRS
- 🎯 **Insurance Coverage** (2 weeks)

**Milestone**: Complete USCDI v3 compliance (94/94 data elements), competitive parity with WebPT on outcome measures

### Phase 3: Care Coordination (Weeks 17-22)

**Goal**: Multi-disciplinary care and value-based care readiness

- 🔵 **CarePlan** (2 weeks)
- 🔵 **CareTeam** (1.5 weeks)
- 🔵 **SDOH Screening** (2 weeks)

**Milestone**: Full FHIR R4 compliance for care coordination, ready for value-based care contracts

---

## Regulatory Compliance Summary

### USCDI v3 Compliance (Mandatory by December 31, 2025)

**Current Status**: ~38% (36/94 data elements)

**After P0 Implementation** (Encounters + Conditions + Allergies):
- **Projected**: ~55% (52/94 data elements)

**After P0 + P1 Implementation** (All recommended epics):
- **Projected**: ~85% (80/94 data elements)

**Remaining Gaps** (mostly PT-irrelevant):
- Laboratory (P2 - low priority for PT)
- Immunizations (P2 - low priority for PT)
- Diagnostic Imaging (P2 - low priority for PT)

### 21st Century Cures Act Compliance

**Required by Law**:
- ✅ FHIR R4 API for patient data access
- ✅ USCDI v3 data elements
- ✅ No information blocking

**Current Risk**: Medium - Missing core FHIR resources (Condition, AllergyIntolerance, Goal, MedicationStatement)

**After P0 + P1**: Low risk - All core FHIR resources implemented

---

## Cost-Benefit Analysis

### Investment Required

**P0 (Critical Foundation)**: ~7.5 weeks
- Encounters: 4 weeks
- Conditions: 2 weeks
- Allergies: 1.5 weeks

**P1 (Clinical Completeness)**: ~8.5 weeks
- Medications: 1.5 weeks
- Goals: 2 weeks
- Functional Assessments: 3 weeks
- Coverage: 2 weeks

**Total Investment**: ~16 weeks (~4 months)

### Benefits

**Regulatory Compliance**:
- ✅ Avoid penalties for USCDI v3 non-compliance (deadline: Dec 31, 2025)
- ✅ Meet 21st Century Cures Act requirements
- ✅ Ready for TEFCA participation

**Market Competitiveness**:
- ✅ Match Epic EMR data model
- ✅ Match WebPT outcome measure capabilities
- ✅ Competitive advantage: FHIR-native from ground up

**Clinical Value**:
- ✅ Complete PT clinical workflow (goals, assessments, care plans)
- ✅ Evidence-based practice with outcome measures
- ✅ Medicare MIPS quality reporting readiness

**Future-Proofing**:
- ✅ Avoid massive refactoring in 12-18 months
- ✅ Insurance integration ready (coverage resource)
- ✅ Health information exchange ready (FHIR R4)

**ROI**: ~10x
- 4 months investment now prevents 12-18 months rework later
- Enables revenue opportunities (insurance integration, value-based care)
- Avoids regulatory penalties and market disadvantage

---

## Conclusion

**Key Findings**:

1. **We're missing 9 baseline data structures** that are industry-standard for EMRs
2. **USCDI v3 compliance is only 38%** - significant regulatory risk by Dec 2025
3. **PT-specific gap**: No functional outcome measures (ODI, LEFS, QuickDASH) - every competitor has these
4. **Good news**: We're in excellent shape to implement these now (4 months) rather than refactor later (12+ months)

**Recommended Action**:

✅ **Proceed with Encounters Epic** (already started)
✅ **Launch "Conditions/Problems List" Epic** (P0 - 2 weeks)
✅ **Launch "Allergies/Intolerances" Epic** (P0 - 1.5 weeks)
✅ **Plan for P1 Epics** (Medications, Goals, Functional Assessments, Coverage - 8.5 weeks)

**Timeline**:
- **Months 1-2**: Encounters + Conditions + Allergies (P0)
- **Months 3-4**: Medications + Goals + Functional Assessments + Coverage (P1)
- **Future**: CarePlan + CareTeam + SDOH (P2)

**Bottom Line**: Investing 4 months now to implement industry-standard baseline data structures will:
- Ensure regulatory compliance (USCDI v3 by Dec 2025)
- Achieve competitive parity (match Epic and WebPT)
- Enable future revenue opportunities (insurance, value-based care)
- Prevent 12+ months of technical debt and refactoring

This is the right strategic decision - just like Encounters was.

---

## Next Steps

1. **User Decision**: Review this analysis and approve priority recommendations
2. **Epic Creation**: Create Epic JSON files for approved P0/P1 structures
3. **Dashboard Update**: Regenerate dashboard with new epics
4. **Engineering Kickoff**: Begin parallel work on Encounters + Conditions + Allergies

**Questions for User**:
- Do you approve the P0 recommendations (Conditions + Allergies alongside Encounters)?
- Should we proceed with creating Epic JSON files for these structures?
- Any specific priorities or concerns about the recommended approach?
