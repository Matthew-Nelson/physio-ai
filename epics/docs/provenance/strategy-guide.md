# Provenance Strategy Guide

**Document Version:** 1.0
**Last Updated:** 2025-11-10
**Author:** Claude Code (AI-assisted)
**Status:** Draft

---

## Overview

Physio AI uses **three complementary systems** for tracking data changes:
1. **Table Metadata** - Simple last-write tracking
2. **Audit Logs** - HIPAA compliance and security
3. **Provenance** - Data lineage and interoperability (NEW)

This guide explains when to use each system and provides implementation patterns.

---

## The Three Systems

### 1. Table Metadata (Baseline Tracking)

**What it is:**
```sql
-- Present on ALL tables
created_by UUID REFERENCES users(id)
updated_by UUID REFERENCES users(id)
created_at TIMESTAMPTZ DEFAULT NOW()
updated_at TIMESTAMPTZ DEFAULT NOW()
organization_id UUID  -- Multi-tenant isolation
```

**Purpose:** Simple "who last touched this" tracking
**Captures:** WHO and WHEN (last write only)
**No history:** Overwrites on each update
**Performance:** Fast (indexed foreign keys)
**Storage:** Minimal (2 UUIDs, 2 timestamps per row)

**When to use:**
- ✅ Display "Created by Dr. Smith on Nov 10" in UI
- ✅ Show "Last updated 2 hours ago"
- ✅ Filter records by organization (multi-tenancy)

**When NOT to use:**
- ❌ Track full edit history (use audit logs)
- ❌ Track data source/lineage (use provenance)
- ❌ Compliance audits (use audit logs)

---

### 2. Audit Logs (HIPAA Compliance)

**What it is:**
```typescript
// apps/backend/src/domains/audit/audit-logger.ts
interface AuditLogEntry {
  user_id: UUID;
  action: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE';
  resource_type: string;
  resource_id: UUID;
  ip_address: string;
  timestamp: Date;
}
```

**Purpose:** HIPAA compliance, security audit trail
**Captures:** WHO accessed/modified WHAT PHI, WHEN, from WHERE
**Tracks:** All PHI access (reads + writes)
**Retention:** Must keep for 6 years (HIPAA requirement)
**Performance:** Medium (indexed, append-only)
**Storage:** High (logs every access)

**When to use:**
- ✅ Track all PHI reads (patient chart views)
- ✅ Track all PHI writes (data modifications)
- ✅ Security audits (detect unauthorized access)
- ✅ Compliance reports (HIPAA audit trail)

**When NOT to use:**
- ❌ Track data lineage (use provenance)
- ❌ Track transformations (use provenance)
- ❌ Lightweight UI display (use table metadata)

---

### 3. Provenance (Data Lineage)

**What it is:**
```sql
-- apps/backend/migrations/016_provenance.sql
provenance (
  target_resource_type,
  target_resource_id,
  activity_code,        -- 'CREATE', 'IMPORT', 'DERIVE', 'TRANSFORM'
  agents,               -- JSON array of who was involved
  source_system,        -- WHERE data came from
  transformation_type,  -- HOW data was created
  recorded_date_time
)
```

**Purpose:** Data lineage, quality, interoperability
**Captures:** WHERE data came from, HOW it was created, WHY
**Tracks:** Origin and transformations (not routine access)
**Retention:** Forever (part of data record)
**Performance:** Low (rarely queried, selective writes)
**Storage:** Low (only for special cases)

**When to use:**
- ✅ Imported data (clinic migrations from WebPT, Epic)
- ✅ Calculated values (BMI, derived observations)
- ✅ External data sources (HL7, FHIR)
- ✅ Legally signed documents (digital signatures)
- ✅ Data transformations (aggregations, derivations)

**When NOT to use:**
- ❌ Simple manual data entry
- ❌ Routine CRUD operations
- ❌ Read access (viewing data)
- ❌ UI state changes

---

## Decision Tree: Which System to Use?

```
Is this a READ operation (viewing data)?
├─ YES → Audit Logs ONLY
│         Example: Clinician views patient chart
│
└─ NO → Is this a WRITE operation (creating/modifying data)?
    ├─ YES → Continue...
    │
    ├─ Is this data imported from an external system?
    │  ├─ YES → Table Metadata + Audit Logs + Provenance
    │  │        Example: Importing patients from WebPT
    │  │
    │  └─ NO → Continue...
    │
    ├─ Is this a calculated/derived value?
    │  ├─ YES → Table Metadata + Audit Logs + Provenance
    │  │        Example: Auto-calculating BMI from height/weight
    │  │
    │  └─ NO → Continue...
    │
    ├─ Is this legally significant (e.g., digital signature)?
    │  ├─ YES → Table Metadata + Audit Logs + Provenance
    │  │        Example: Clinician signs clinical note
    │  │
    │  └─ NO → Continue...
    │
    └─ Is this routine manual data entry?
       └─ YES → Table Metadata + Audit Logs ONLY
                Example: Clinician enters ROM measurement
```

---

## Use Cases with Examples

### Use Case 1: Clinician Manually Enters ROM Observation

**Scenario:** Dr. Smith enters a ROM measurement for a patient's knee flexion.

**Systems Used:**
- ✅ **Table Metadata** - `created_by = dr-smith-uuid`, `created_at = 2025-11-10T10:00:00Z`
- ✅ **Audit Logs** - `action = 'CREATE'`, `resource_type = 'observation'`
- ❌ **Provenance** - NOT NEEDED (straightforward manual entry)

**Code Example:**
```typescript
// In ObservationRepository.create()
async create(input: CreateObservationInput, userId: UUID) {
  const observation = await db.query(`
    INSERT INTO observations (
      created_by,
      organization_id,
      patient_id,
      observation_type,
      value_quantity
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `, [userId, orgId, patientId, 'rom-measurement', 120]);

  // Audit log is triggered automatically by repository base class
  await auditLogger.logCreate('observation', observation.id, userId);

  // NO provenance logging needed
  return observation;
}
```

---

### Use Case 2: System Calculates BMI from Height/Weight

**Scenario:** When weight and height observations are entered, system auto-calculates BMI.

**Systems Used:**
- ✅ **Table Metadata** - `created_by = dr-smith-uuid` (clinician who triggered calculation)
- ✅ **Audit Logs** - `action = 'CREATE'`, `resource_type = 'observation'`
- ✅ **Provenance** - Track that BMI is derived from source observations

**Code Example:**
```typescript
// In ObservationService.calculateBMI()
async calculateBMI(
  weightObs: Observation,
  heightObs: Observation,
  userId: UUID
) {
  const bmi = calculateBMI(weightObs.value, heightObs.value);

  const bmiObs = await observationsRepo.create({
    organizationId: weightObs.organizationId,
    patientId: weightObs.patientId,
    observationType: 'bmi',
    valueQuantity: bmi,
    valueUnit: 'kg/m2',
    loincCode: '39156-5',
  }, userId);

  // Table metadata and audit logs created automatically above

  // ADD PROVENANCE for calculated value
  await provenanceRepo.log({
    organizationId: weightObs.organizationId,
    targetResourceType: 'observation',
    targetResourceId: bmiObs.id,
    activityCode: 'DERIVE',
    agents: [
      { type: 'author', whoId: userId, role: 'data-enterer' },
      { type: 'device', whoName: 'Physio AI BMI Calculator', role: 'assembler' }
    ],
    transformationType: 'calculation',
    transformationDescription: `BMI calculated from weight ${weightObs.id} (${weightObs.value} kg) and height ${heightObs.id} (${heightObs.value} m)`,
  });

  return bmiObs;
}
```

**Why provenance matters here:**
- **Data quality:** Shows BMI is derived, not measured
- **Audit trail:** If BMI is wrong, can trace back to source values
- **FHIR requirement:** Calculated values must have provenance

---

### Use Case 3: Import Patient Data from WebPT

**Scenario:** Admin imports 500 patients from a clinic switching from WebPT to Physio AI.

**Systems Used:**
- ✅ **Table Metadata** - `created_by = admin-uuid` (admin who ran import)
- ✅ **Audit Logs** - `action = 'CREATE'`, `resource_type = 'patient'` (×500)
- ✅ **Provenance** - Track that data came from WebPT (CRITICAL)

**Code Example:**
```typescript
// In ClinicMigrationService.importPatient()
async importPatient(webptPatient: WebPTPatient, adminUserId: UUID) {
  // 1. Create patient (triggers table metadata and audit log)
  const patient = await patientsRepo.create({
    organizationId: newClinicOrgId,
    firstName: webptPatient.firstName,
    lastName: webptPatient.lastName,
    dateOfBirth: webptPatient.dob,
    // ... map all fields
  }, adminUserId);

  // 2. ADD PROVENANCE for imported data
  await provenanceRepo.log({
    organizationId: newClinicOrgId,
    targetResourceType: 'patient',
    targetResourceId: patient.id,
    activityCode: 'IMPORT',
    agents: [
      { type: 'author', whoId: adminUserId, role: 'data-enterer' },
      { type: 'transmitter', whoName: 'WebPT Export Script', role: 'source' }
    ],
    sourceSystem: 'WebPT',
    sourceReference: `https://webpt.com/patients/${webptPatient.webptId}`,
    occurredPeriodStart: new Date(),
  });

  return patient;
}
```

**Why provenance is CRITICAL here:**
- **Data lineage:** This patient came from WebPT
- **Data quality:** If data is wrong, contact WebPT
- **Legal:** Proof of where data originated
- **Interoperability:** FHIR requires provenance for external data
- **Compliance:** Information Blocking rules require tracking data sources

---

### Use Case 4: Clinician Views Patient Chart (READ)

**Scenario:** Dr. Smith opens a patient chart to review medical history.

**Systems Used:**
- ❌ **Table Metadata** - NOT UPDATED (read operations don't modify data)
- ✅ **Audit Logs** - `action = 'READ'`, `resource_type = 'patient'` (HIPAA required)
- ❌ **Provenance** - NOT NEEDED (viewing doesn't change lineage)

**Code Example:**
```typescript
// In PatientsResolver.patient()
async patient(id: UUID, context: GraphQLContext) {
  const patient = await patientsRepo.findById(id);

  // Table metadata not updated

  // Audit log for HIPAA compliance
  await auditLogger.logAccess('patient', id, context.userId);

  // NO provenance logging

  return patient;
}
```

---

### Use Case 5: Clinician Digitally Signs Clinical Note

**Scenario:** Dr. Smith completes a progress note and digitally signs it.

**Systems Used:**
- ✅ **Table Metadata** - `updated_by = dr-smith-uuid`, `updated_at = now()`
- ✅ **Audit Logs** - `action = 'UPDATE'`, `resource_type = 'clinical-document'`
- ✅ **Provenance** - Track signature for legal audit trail

**Code Example:**
```typescript
// In ClinicalDocumentsService.signDocument()
async signDocument(documentId: UUID, clinicianId: UUID, signature: string) {
  // 1. Update document (triggers table metadata and audit log)
  const document = await clinicalDocumentsRepo.update(documentId, {
    authenticatorId: clinicianId,
    authenticatedDateTime: new Date(),
  }, clinicianId);

  // 2. ADD PROVENANCE for legal signature
  await provenanceRepo.log({
    organizationId: document.organizationId,
    targetResourceType: 'clinical-document',
    targetResourceId: documentId,
    activityCode: 'UPDATE',
    agents: [
      { type: 'author', whoId: clinicianId, role: 'authenticator' }
    ],
    signature: {
      type: 'author',
      when: new Date(),
      who: clinicianId,
      signature: signature, // Digital signature hash
    },
  });

  return document;
}
```

**Why provenance matters here:**
- **Legal audit trail:** Proof of who signed and when
- **Non-repudiation:** Signer can't deny signing
- **Compliance:** Some regulations require provenance for signatures

---

## Performance Considerations

### Storage Impact

**Example: 10,000 patients with 50 observations each**

| System | Records | Bytes/Record | Total Storage |
|--------|---------|--------------|---------------|
| Table Metadata | 510,000 | 50 | 25 MB |
| Audit Logs | 2,550,000 | 200 | 510 MB |
| Provenance (selective) | 51,000 | 500 | 25 MB |
| **Total** | | | **560 MB** |

**With provenance for everything (NOT RECOMMENDED):**
| System | Records | Bytes/Record | Total Storage |
|--------|---------|--------------|---------------|
| Provenance (all writes) | 2,550,000 | 500 | 1,275 MB |
| **Total** | | | **1,810 MB** (3.2x increase) |

**Recommendation:** Use provenance selectively (10-20% of writes) to keep storage manageable.

---

### Query Performance

**Provenance queries are rare:**
- Data lineage investigation (troubleshooting)
- Compliance audits (annual)
- FHIR export (occasional)

**Indexes:**
```sql
CREATE INDEX idx_provenance_target
  ON provenance(target_resource_type, target_resource_id);

CREATE INDEX idx_provenance_source_system
  ON provenance(source_system);

CREATE INDEX idx_provenance_recorded_date
  ON provenance(recorded_date_time);
```

**Expected query times:**
- Find provenance for single resource: <10ms
- Find all imports from source system: 100-500ms
- Full provenance history for organization: 1-5 seconds

---

## Implementation Checklist

When implementing a new feature, ask these questions:

### 1. Is this data imported from an external system?
- [ ] YES → Add provenance logging with `activityCode = 'IMPORT'`
- [ ] Include source system name
- [ ] Include external reference/URL if available

### 2. Is this a calculated or derived value?
- [ ] YES → Add provenance logging with `activityCode = 'DERIVE'`
- [ ] Include transformation type (e.g., 'calculation', 'aggregation')
- [ ] Include references to source data
- [ ] Include transformation description

### 3. Is this legally significant?
- [ ] YES → Add provenance logging with signature details
- [ ] Include authenticator in agents array
- [ ] Include digital signature hash

### 4. Is this routine manual data entry?
- [ ] YES → Table metadata + audit logs ONLY
- [ ] NO provenance needed

---

## FAQs

### Q: Should I log provenance for updating a patient's phone number?
**A:** No. That's routine manual data entry. Table metadata + audit logs are sufficient.

### Q: Should I log provenance for importing lab results from an external lab?
**A:** YES. External data sources require provenance with `source_system = 'Quest Diagnostics'` (or whatever lab).

### Q: What if provenance logging fails?
**A:** Log a warning but don't block the operation. Provenance is supplementary - table metadata and audit logs are the baseline.

```typescript
try {
  await provenanceRepo.log({...});
} catch (error) {
  logger.warn('Provenance logging failed', { error, resourceId });
  // Continue - don't throw error
}
```

### Q: Can I query provenance via GraphQL?
**A:** Yes. Use the `provenance(resourceType, resourceId)` query.

### Q: Do I need to update provenance when data is modified?
**A:** No. Create a NEW provenance record for the modification. Provenance is append-only.

### Q: How do I show data lineage in the UI?
**A:** Use the `<DataLineageViewer>` component (to be implemented in epic story provenance-006).

---

## Related Documents

- [Three-System Tracking Architecture](./three-system-architecture.md)
- [Migration 016: Provenance](../../apps/backend/migrations/016_provenance.sql)
- [Audit Logging Implementation](../../apps/backend/src/domains/audit/audit-logger.ts)

---

## Changelog

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2025-11-10 | 1.0 | Initial draft | Claude Code |
