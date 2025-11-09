# UI Workflows & Data Structure Interactions

**Last Updated**: 2025-11-09
**Purpose**: Explain how baseline data structures interact in clinician workflows

This document answers: "Why do we need each structure? How do clinicians interact with them? What are the workflows?"

---

## Quick Reference: Data Structure Purpose

| Structure | Why Needed | User Workflow | Regulatory |
|-----------|------------|---------------|------------|
| **Encounters** | Visits ≠ Appointments. Need actual clinical visit documentation. | Start encounter → capture ROM → document SOAP → complete | USCDI v3 |
| **Conditions** | Need ICD-10 diagnoses for insurance claims & clinical tracking | Add diagnosis → link to encounter → track active vs resolved | USCDI v3 |
| **Allergies** | Patient safety - prevent adverse reactions | Add allergy → see HIGH CRITICALITY warning banners | USCDI v3 |
| **Medications** | Drug interactions, treatment planning (NSAIDs affect PT) | Add medication → view current med list → check interactions | USCDI v3 |
| **Goals** | Every PT episode requires measurable treatment goals | Set goal → track progress → mark achieved | USCDI v3 |
| **Coverage** | Insurance authorization tracking, future claims | Add insurance → track visits used/allowed → renew auth | USCDI v3 |
| **CarePlan** | Formal treatment plan linking goals + conditions | Create plan → link goals → link conditions → activate | USCDI v3 |
| **CareTeam** | Multi-disciplinary coordination (surgeon, referring MD, PT) | Add team members → assign roles → track contact info | USCDI v3 |
| **Functional Assessments** | Standardized outcome measures (ODI, LEFS, QuickDASH) | Administer questionnaire → auto-score → track trends | USCDI v3 |

---

## Workflow 1: Complete Patient Journey (Initial Evaluation)

**Scenario**: New patient referred for right knee pain after ACL surgery.

### Step 1: Patient Intake (Demographics + Safety)

**Screen**: Patient Registration Form

**Data Structures Used**:
- `patients` table (demographics)
- `allergy_intolerances` table
- `medications` table

**UI Workflow**:
```
1. Clinician opens "Add New Patient" modal
2. Fills demographics: Name, DOB, email, phone
3. **Allergies section**: Clicks "Add Allergy"
   - Searches RxNorm: "Penicillin"
   - Selects criticality: "HIGH"
   - Adds reaction: "Anaphylaxis"
   - UI shows RED WARNING BANNER: "HIGH CRITICALITY ALLERGY"
4. **Medications section**: Clicks "Add Medication"
   - Searches RxNorm: "Ibuprofen 600mg"
   - Enters dosage: "Take 1 tablet every 6 hours as needed"
   - Saves
5. Saves patient
```

**Why This Matters**:
- ✅ RED WARNING BANNER prevents prescribing Penicillin-based antibiotics
- ✅ Ibuprofen is NSAID - affects modality selection (no e-stim with NSAIDs per protocol)
- ✅ Structured data (RxNorm codes) enables future drug interaction checking
- ✅ USCDI v3 compliance (Allergies + Medications required)

**Without These Structures**:
- ❌ Allergies in free text field → clinician might miss it
- ❌ No visual warnings → patient safety risk
- ❌ Medications unstructured → can't check interactions
- ❌ Not USCDI compliant → regulatory risk

---

### Step 2: Create Episode of Care (Case + Insurance)

**Screen**: New Case Modal

**Data Structures Used**:
- `cases` table
- `coverage` table (insurance)
- `conditions` table (diagnosis)

**UI Workflow**:
```
1. Clinician clicks "Create Case" from patient chart
2. **Diagnosis section**:
   - Searches ICD-10: "Right knee pain"
   - Selects: M25.561 - Pain in right knee
   - Adds to case as primary diagnosis
   - System creates Condition record (active status)
3. **Insurance section**:
   - Clicks "Select Insurance" or "Add New Coverage"
   - Enters: Payer="Blue Cross Blue Shield", Policy#="ABC123456"
   - **Authorization**: 12 visits allowed, expires 2026-03-01
   - System creates Coverage record
   - Links to case
4. Saves case
```

**Why This Matters**:
- ✅ ICD-10 code (M25.561) required for insurance claims
- ✅ Authorization tracking: System warns when 12 visits exhausted
- ✅ Structured diagnosis enables: Goals (what condition goal addresses), ROM linkage (ROM deficit → diagnosis), Care plans
- ✅ USCDI v3 compliance (Conditions + Coverage required)

**UI Display After Save**:
```
Case Summary Card:
┌─────────────────────────────────────────┐
│ Case #2025-001 - Right Knee Pain        │
│ Diagnosis: M25.561 - Pain in right knee │
│ Insurance: Blue Cross (ABC123456)       │
│ Authorization: ████░░░░░░░░ 4/12 visits │  ← Progress bar
│ Status: Active                          │
└─────────────────────────────────────────┘
```

**Without These Structures**:
- ❌ Diagnosis in free text → can't submit insurance claims (need ICD-10)
- ❌ No authorization tracking → accidentally exceed visits → claim denied
- ❌ Can't link diagnosis to ROM observations or goals

---

### Step 3: Initial Evaluation Encounter

**Screen**: Encounter View

**Data Structures Used**:
- `encounters` table
- `observations` table (ROM measurements)
- `media_attachments` table (ROM video keyframes)
- `goals` table

**UI Workflow**:
```
1. Clinician clicks "Start Encounter" from patient chart
   - System creates Encounter record (status: IN_PROGRESS)
   - Links to appointment (if scheduled)
   - Links to case

2. **ROM Assessment Tab**:
   - Clicks "Capture ROM" button
   - MediaPipe analyzes video in browser
   - Detects: Right knee flexion = 95° (normal: 140°)
   - **System highlights**: "Limited ROM detected (95° vs 140° normal)"
   - Saves ROM observation
   - Encrypts keyframes → media_attachments table

3. **SOAP Note Tab**:
   - **Subjective**: Patient reports 7/10 pain with stairs
   - **Objective**: ROM 95° flexion, 5° extension. Swelling present.
   - **Assessment**: Right knee pain s/p ACL repair, limited ROM
   - **Plan**: 3x/week PT, focus on ROM and strengthening
   - Auto-saves every 30 seconds (draft status)

4. **Goals Tab** (within encounter):
   - Clicks "Add Goal"
   - System suggests: "Limited ROM detected. Create improvement goal?"
   - Clinician creates goal:
     - Description: "Increase right knee flexion to 140°"
     - Baseline: 95° (auto-populated from ROM observation)
     - Target: 140°
     - Target date: 8 weeks from now
     - Links to Condition: M25.561 (right knee pain)
   - Saves goal

5. **Sign SOAP Note**:
   - Clicks "Sign Note" button
   - System validates: All 4 sections filled? ✅
   - Signs note (immutable, creates audit log entry)

6. **Complete Encounter**:
   - Clicks "Complete Encounter"
   - System validates: SOAP note signed? ✅
   - Sets encounter status: COMPLETED
   - Updates case: visits_used++ (now 1/12)
```

**Why This Matters**:
- ✅ **Encounter** containers all visit activities (ROM + SOAP + Goals) in one place
- ✅ **Observations** (ROM) are FHIR-compliant, queryable, linkable to goals
- ✅ **Goals** track progress automatically from ROM measurements
- ✅ **SOAP notes** are standalone clinical documents (not embedded in ROM sessions)
- ✅ **Authorization tracking** prevents exceeding allowed visits

**UI Display After Encounter**:
```
Patient Chart - Encounter Timeline:
┌────────────────────────────────────────────┐
│ Nov 8, 2025 - Initial Evaluation           │
│ ✅ ROM Assessment: 95° flexion (Limited)   │
│ ✅ SOAP Note: Signed by Dr. Smith          │
│ ✅ Goal Created: Increase flexion to 140°  │
│ ⏱️  Duration: 45 minutes                   │
└────────────────────────────────────────────┘

Active Goals:
┌────────────────────────────────────────────┐
│ Increase right knee flexion to 140°        │
│ Baseline: 95°  Target: 140°  Progress:     │
│ ████░░░░░░░░░░░░░░ 95/140° (0% progress)   │ ← Progress bar
│ Target Date: Jan 3, 2026                   │
└────────────────────────────────────────────┘
```

**Without These Structures**:
- ❌ ROM, SOAP, goals scattered across different pages → hard to see complete visit
- ❌ Goals not linked to ROM → manual progress tracking
- ❌ SOAP embedded in ROM sessions → not standalone clinical documents
- ❌ Not FHIR-compliant → can't export to hospital EMRs

---

## Workflow 2: Progress Visit (Week 4)

**Scenario**: Patient returns for week 4 visit. Check progress toward goal.

**Screen**: Encounter View

**Data Structures Used**:
- `encounters` table
- `observations` table
- `functional_assessments` table (NEW!)
- `goals` table

**UI Workflow**:
```
1. Clinician clicks "Start Encounter" (progress visit)

2. **ROM Assessment**:
   - Captures ROM: Right knee flexion now 120° (was 95°)
   - **System automatically updates goal progress**:
     - Goal: "Increase flexion to 140°"
     - Progress: 95° → 120° → 140° (target)
     - Progress bar: ████████████░░░░ 120/140° (56% progress)
   - UI shows: "Improving! +25° since baseline"

3. **Functional Assessment Tab**:
   - Clinician clicks "Administer LEFS" (Lower Extremity Functional Scale)
   - System presents questionnaire: 20 activities
   - Patient rates each activity (0-4 difficulty scale)
   - System auto-calculates score: 45/80
   - Interpretation: "Moderate functional limitation"
   - Saves to functional_assessments table

4. **SOAP Note**:
   - Subjective: Pain now 3/10, able to climb stairs with less difficulty
   - Objective: ROM 120° flexion (↑25° from baseline), LEFS 45/80
   - Assessment: Improving knee ROM and function, continue plan
   - Plan: Continue 3x/week, add closed-chain strengthening
   - Signs note

5. Complete encounter
```

**Why Functional Assessments Matter**:
- ✅ **Standardized measures**: LEFS is validated, peer-reviewed outcome measure
- ✅ **Medicare reporting**: Functional outcomes required for MIPS quality reporting
- ✅ **Evidence-based practice**: Demonstrates treatment effectiveness with data
- ✅ **Competitive parity**: Every PT EMR (WebPT, TheraOffice) has ODI/LEFS/QuickDASH

**UI Display - Goal Progress Chart**:
```
Goal: Increase right knee flexion to 140°
┌────────────────────────────────────────────┐
│  140° ┤                              ◆ Target
│  130° ┤
│  120° ┤                      ●  Week 4
│  110° ┤
│  100° ┤
│   95° ● Baseline (Nov 8)
│       └─────────────────────────────────>
│         Nov 8    Nov 22    Dec 6    Jan 3
│
│ Progress: ████████████░░░░ 56% to goal     │
│ Status: IMPROVING ↗️ (+25° in 4 weeks)     │
└────────────────────────────────────────────┘
```

**Without Functional Assessments**:
- ❌ Only have ROM as outcome measure → incomplete picture
- ❌ Can't report to Medicare MIPS → lose quality incentive payments
- ❌ Less competitive than WebPT/Epic which have built-in outcome tools
- ❌ Not USCDI v3 compliant (Health Status/Assessments required)

---

## Workflow 3: Multi-Disciplinary Care

**Scenario**: Patient needs surgeon consult for persistent pain. Coordinate care with orthopedic surgeon.

**Screen**: Patient Chart - Care Team Tab

**Data Structures Used**:
- `care_teams` table
- `care_team_members` table
- `care_plans` table

**UI Workflow**:
```
1. Clinician clicks "Care Team" tab

2. **Add Team Member**:
   - Clicks "Add Team Member"
   - Selects: External Provider
   - Name: "Dr. Johnson, Orthopedic Surgeon"
   - Role: "Surgeon"
   - Organization: "City Orthopedics"
   - Phone: "(555) 123-4567"
   - Email: "johnson@cityortho.com"
   - Saves

3. **Create Care Plan**:
   - Clicks "Create Care Plan"
   - Title: "Post-ACL Repair Rehabilitation"
   - Period: Nov 8, 2025 - Jan 3, 2026 (8 weeks)
   - Links goals: ☑ Increase flexion to 140°
   - Links conditions: ☑ M25.561 - Right knee pain
   - Describes approach: "Progressive ROM → strengthening → functional training"
   - Saves

4. **Refer to Surgeon** (future feature):
   - Clicks "Send Referral" from Care Team
   - System generates FHIR bundle: Encounters + Conditions + Observations + Goals
   - Sends to Dr. Johnson's EMR via FHIR API
```

**Why Care Team & Care Plan Matter**:
- ✅ **USCDI v3 requirement**: Care Team Member(s) is mandatory data element
- ✅ **Coordination**: Multiple providers (PT, surgeon, PCP) need to coordinate
- ✅ **Referrals**: Formal care plan documents treatment approach for referring MD
- ✅ **Value-based care**: Care planning required for value-based contracts

**UI Display - Care Team**:
```
Care Team for John Doe:
┌────────────────────────────────────────────┐
│ Dr. Sarah Smith (Primary Therapist)        │
│ Role: Primary PT  Org: Physio AI Clinic    │
│ Phone: (555) 987-6543                      │
│                                            │
│ Dr. Robert Johnson (Surgeon)               │
│ Role: Orthopedic Surgeon                   │
│ Org: City Orthopedics                      │
│ Phone: (555) 123-4567                      │
│ Email: johnson@cityortho.com               │
└────────────────────────────────────────────┘
```

**Without Care Team & Care Plan**:
- ❌ No structured way to track referring physicians, surgeons, case managers
- ❌ Can't document multi-disciplinary care coordination
- ❌ Not USCDI v3 compliant
- ❌ Can't participate in value-based care programs

---

## Workflow 4: Discharge (Week 8)

**Scenario**: Patient achieved goals. Discharge from PT.

**Screen**: Encounter View (Discharge)

**Data Structures Used**:
- `encounters` table
- `observations` table
- `functional_assessments` table
- `goals` table
- `cases` table

**UI Workflow**:
```
1. Clinician clicks "Start Encounter" → Type: "Discharge"

2. **Final ROM Assessment**:
   - Captures ROM: Right knee flexion now 142° ✅ (exceeds 140° target!)
   - **System automatically marks goal as ACHIEVED**
   - Progress bar: ████████████████████ 142/140° (101% - exceeded!)

3. **Final Functional Assessment**:
   - Administers LEFS: Now 72/80 (was 45/80 at week 4)
   - Interpretation: "Minimal functional limitation"
   - Improvement: +27 points (significant clinical improvement)

4. **Discharge SOAP Note**:
   - Subjective: Pain 0/10, full return to running
   - Objective: ROM 142° flexion (↑47° from baseline), LEFS 72/80
   - Assessment: Successfully achieved ROM and functional goals
   - Plan: Discharge from PT, home exercise program, PRN return
   - Signs note

5. **Complete Case**:
   - Clicks "Close Case"
   - Final stats: 12 visits used (12/12 authorized)
   - Duration: 8 weeks
   - Outcome: Goals achieved ✅
   - Sets case status: CLOSED
```

**UI Display - Outcome Summary**:
```
Discharge Summary - Right Knee Rehabilitation:
┌────────────────────────────────────────────┐
│ Duration: Nov 8, 2025 - Jan 3, 2026 (8 wks)│
│ Visits: 12/12 authorized (100% utilized)   │
│                                            │
│ ROM Outcomes:                              │
│   Baseline: 95° flexion                    │
│   Discharge: 142° flexion ✅ (+47°)        │
│   Goal: 140° - EXCEEDED                    │
│                                            │
│ Functional Outcomes:                       │
│   Baseline LEFS: Not assessed              │
│   Week 4 LEFS: 45/80 (Moderate limitation) │
│   Discharge LEFS: 72/80 (Minimal limit.) ✅│
│   Improvement: +27 points                  │
│                                            │
│ Status: GOALS ACHIEVED ✅                  │
└────────────────────────────────────────────┘
```

**Why This Matters - Outcomes Reporting**:
- ✅ **Evidence of effectiveness**: ROM improved 47°, LEFS improved 27 points
- ✅ **Insurance justification**: Authorization fully utilized, goals achieved
- ✅ **Medicare MIPS**: Functional outcome measures reported for quality incentives
- ✅ **Marketing**: Can show prospective patients outcomes data
- ✅ **USCDI v3 compliance**: All required data elements captured

---

## Visual Summary: How Data Structures Connect

```
PATIENT JOURNEY
═══════════════

┌─────────────┐
│  PATIENT    │ (Demographics)
└──────┬──────┘
       │
       ├──► ALLERGIES (Patient safety warnings)
       ├──► MEDICATIONS (Drug interactions)
       │
       ├──► CASE (Episode of care)
       │     │
       │     ├──► COVERAGE (Insurance authorization)
       │     ├──► CONDITIONS (ICD-10 diagnoses)
       │     ├──► GOALS (Treatment targets)
       │     └──► CARE PLAN (Formal treatment approach)
       │           └──► CARE TEAM (Multi-disciplinary)
       │
       └──► ENCOUNTERS (Clinical visits)
             │
             ├──► SOAP NOTES (Clinical documentation)
             ├──► OBSERVATIONS (ROM, vitals)
             │     └──► MEDIA ATTACHMENTS (Encrypted keyframes)
             └──► FUNCTIONAL ASSESSMENTS (ODI, LEFS, QuickDASH)
```

**Data Flow Example**:
1. Create **PATIENT** with **ALLERGIES** + **MEDICATIONS** (safety)
2. Create **CASE** → add **DIAGNOSIS** (Condition M25.561) + **INSURANCE** (Coverage)
3. Start **ENCOUNTER** → capture **ROM** (Observation 95°) → create **GOAL** ("Increase to 140°")
4. Progress **ENCOUNTERS** → ROM improves → **GOAL PROGRESS** auto-updates
5. Discharge **ENCOUNTER** → **FUNCTIONAL ASSESSMENT** (LEFS 72/80) → **GOAL ACHIEVED**

---

## Summary: Why Each Structure Matters

### For Clinicians (User Experience)
- **Encounters**: See complete visit in one view (ROM + SOAP + goals + assessments)
- **Goals**: Auto-progress from ROM → less manual tracking
- **Functional Assessments**: Auto-scoring, trending charts → evidence-based practice
- **Allergies**: Red warning banners → patient safety
- **Coverage**: Authorization tracking → know when visits running out

### For Compliance (Regulatory)
- **USCDI v3**: All 9 structures are required by Dec 31, 2025
- **Medicare MIPS**: Functional outcomes required for quality reporting
- **21st Century Cures Act**: FHIR-compliant data enables patient access APIs
- **HIPAA**: Audit logging, encryption, access controls

### For Business (Revenue & Growth)
- **Insurance Claims**: ICD-10 codes (Conditions) required for billing
- **Authorization Management**: Coverage tracking prevents claim denials
- **Outcomes Marketing**: Functional assessment data shows treatment effectiveness
- **Competitive Parity**: Match WebPT/Epic features (outcome measures, care coordination)
- **Future Integrations**: FHIR-aligned data enables hospital/insurance APIs

### For Technical (Architecture)
- **FHIR-Compliant**: Each structure maps to FHIR resource
- **Separation of Concerns**: Encounters ≠ Appointments, Observations ≠ SOAP
- **Queryable**: Structured data (ICD-10, RxNorm, LOINC codes) enables analytics
- **Scalable**: Generic observations table works for ROM, vitals, labs (future-proof)

---

## Next Steps

**For clinicians**: See workflows in action after implementation
**For engineers**: Build these UI workflows following Epic stories
**For product**: Understand clinical value and competitive necessity
**For compliance**: Track USCDI v3 progress (currently 38% → targeting 85%)
