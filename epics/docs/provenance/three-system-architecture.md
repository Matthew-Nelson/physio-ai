# Three-System Tracking Architecture

**Document Version:** 1.0
**Last Updated:** 2025-11-10
**Author:** Claude Code (AI-assisted)
**Status:** Draft

---

## Executive Summary

Physio AI tracks data changes using three complementary systems:

1. **Table Metadata** - Baseline tracking (created_by, updated_by, timestamps)
2. **Audit Logs** - HIPAA compliance and security
3. **Provenance** - Data lineage and interoperability (FHIR)

Each system serves a distinct purpose. Understanding when to use each prevents redundant logging and optimizes performance.

---

## Architectural Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Data Change Event                         │
│                   (User creates/modifies data)                   │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
        ┌─────────────────────────────┐
        │   Is this a READ or WRITE?  │
        └──────────┬──────────────────┘
                   │
         ┌─────────┴─────────┐
         │                   │
    READ │                   │ WRITE
         │                   │
         ▼                   ▼
┌─────────────────┐   ┌──────────────────┐
│  Audit Logs     │   │  Table Metadata  │
│  (HIPAA)        │   │  (Baseline)      │
└─────────────────┘   └────────┬─────────┘
                               │
                               ▼
                      ┌──────────────────┐
                      │   Audit Logs     │
                      │   (HIPAA)        │
                      └────────┬─────────┘
                               │
                               ▼
                   ┌───────────────────────┐
                   │  Is this special?     │
                   │  (import/calc/sign)   │
                   └──────┬────────────────┘
                          │
                    YES   │   NO
                    ┌─────┴─────┐
                    │           │
                    ▼           ▼
            ┌────────────┐   (Done)
            │ Provenance │
            │ (Lineage)  │
            └────────────┘
```

---

## System 1: Table Metadata

### Purpose
Lightweight baseline tracking on every table. Answers "Who last touched this?"

### Implementation
```sql
-- Every table has these columns
created_by UUID REFERENCES users(id)
updated_by UUID REFERENCES users(id)
created_at TIMESTAMPTZ DEFAULT NOW()
updated_at TIMESTAMPTZ DEFAULT NOW()
organization_id UUID  -- Multi-tenant isolation
```

### Characteristics
- **Scope:** Every table
- **Triggered:** Every INSERT/UPDATE
- **History:** No (overwrites on update)
- **Performance:** Fast (indexed foreign keys)
- **Storage:** Minimal (~50 bytes per row)

### Use Cases
- Display "Created by Dr. Smith" in UI
- Show "Last updated 2 hours ago"
- Filter by organization (multi-tenancy)

### Limitations
- No historical record (only current values)
- No read tracking
- No lineage information

---

## System 2: Audit Logs

### Purpose
HIPAA compliance and security. Answers "Who accessed what PHI, when, and from where?"

### Implementation
```typescript
// apps/backend/src/domains/audit/audit-logger.ts
interface AuditLogEntry {
  id: UUID;
  user_id: UUID;
  organization_id: UUID;
  action: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE';
  resource_type: string;  // 'patient', 'observation', etc.
  resource_id: UUID;
  ip_address: string;
  user_agent: string;
  timestamp: Date;
  details?: JSONB;  // Optional additional context
}
```

### Characteristics
- **Scope:** All PHI (Protected Health Information)
- **Triggered:** Every read or write of PHI
- **History:** Append-only (never delete)
- **Performance:** Medium (indexed, async writes)
- **Storage:** High (~200 bytes per access)
- **Retention:** 6+ years (HIPAA requirement)

### Use Cases
- HIPAA compliance audits
- Security investigations (detect unauthorized access)
- Breach notification (who accessed compromised data?)
- Access reports (who viewed this patient?)

### Limitations
- No lineage information (where data came from)
- High storage cost (logs everything)
- Not suitable for non-PHI data

### HIPAA Requirements
Per 45 CFR §164.312(b):
> Covered entities must implement hardware, software, and/or procedural mechanisms that record and examine activity in information systems that contain or use electronic protected health information.

**Required fields:**
- User identification
- Date and time of access
- Type of action (create, read, update, delete)
- PHI accessed

**Retention:**
- 6 years from date of creation OR last use (whichever is later)

---

## System 3: Provenance

### Purpose
Data lineage and interoperability. Answers "Where did this data come from? How was it created?"

### Implementation
```sql
-- apps/backend/migrations/016_provenance.sql
CREATE TABLE provenance (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  target_resource_type VARCHAR(50) NOT NULL,
  target_resource_id UUID NOT NULL,
  recorded_date_time TIMESTAMPTZ NOT NULL,
  activity_code VARCHAR(50),  -- 'CREATE', 'IMPORT', 'DERIVE', 'TRANSFORM'
  agents JSONB NOT NULL,  -- Array of who was involved
  source_system VARCHAR(255),  -- 'WebPT', 'Epic', etc.
  transformation_type VARCHAR(100),
  transformation_description TEXT,
  signature JSONB,
  -- ... more fields
);
```

### Characteristics
- **Scope:** Imported data, calculated values, external sources
- **Triggered:** Selective (10-20% of writes)
- **History:** Append-only (never delete)
- **Performance:** Low impact (rarely queried)
- **Storage:** Low (~500 bytes per provenance record)
- **Retention:** Forever (part of data record)

### Use Cases
- Imported data tracking (clinic migrations)
- Calculated value lineage (BMI from height/weight)
- External data sources (HL7, FHIR)
- Digital signatures (legal audit trail)
- Data transformations (aggregations, derivations)

### Limitations
- Not suitable for routine operations
- Additional code complexity
- Requires selective implementation

### FHIR/USCDI Requirements
USCDI v3 Data Class #14 requires:
- **Author** - Who created the data
- **Author Time Stamp** - When data was created
- **Author Organization** - Organization that created data

FHIR Provenance resource tracks:
- **Target** - What resource was created/modified
- **Activity** - What action occurred
- **Agent** - Who performed the action
- **Entity** - What source data was used

---

## System Comparison Matrix

| Aspect | Table Metadata | Audit Logs | Provenance |
|--------|---------------|------------|-----------|
| **Purpose** | Baseline tracking | HIPAA compliance | Data lineage |
| **Tracks** | Last write | All access | Origin |
| **Scope** | All tables | PHI only | Selective |
| **History** | No | Yes | Yes |
| **Read Tracking** | No | Yes | No |
| **Write Tracking** | Yes | Yes | Selective |
| **Lineage** | No | No | Yes |
| **Performance** | Fast | Medium | Low impact |
| **Storage** | 50 B/row | 200 B/access | 500 B/record |
| **Retention** | Forever | 6+ years | Forever |
| **Compliance** | None | HIPAA | FHIR/USCDI |
| **Multi-tenant** | Yes | Yes | Yes |
| **Queried By** | Application | Admins | Rare |

---

## Data Flow Examples

### Example 1: Manual Data Entry (Routine Operation)

```
User Action: Dr. Smith enters ROM observation
             └─> observation_type = 'rom-measurement'
             └─> value_quantity = 120
             └─> body_site = 'right-knee'

Flow:
┌──────────────────────────────────────────────────────────┐
│ 1. INSERT into observations table                        │
│    - created_by = dr-smith-uuid       ← TABLE METADATA   │
│    - created_at = 2025-11-10T10:00:00Z                  │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 2. INSERT into audit_logs                                │
│    - action = 'CREATE'                ← AUDIT LOGS       │
│    - resource_type = 'observation'                       │
│    - user_id = dr-smith-uuid                            │
│    - ip_address = 192.168.1.100                         │
└──────────────────────────────────────────────────────────┘

NO PROVENANCE (routine manual entry)

Result: 2 systems used, 1 observation + 1 audit log
```

---

### Example 2: Calculated Value (BMI)

```
User Action: Dr. Smith enters weight and height
             System auto-calculates BMI

Flow:
┌──────────────────────────────────────────────────────────┐
│ 1. INSERT weight observation                             │
│    - created_by = dr-smith-uuid       ← TABLE METADATA   │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 2. INSERT into audit_logs             ← AUDIT LOGS       │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 3. INSERT height observation                             │
│    - created_by = dr-smith-uuid       ← TABLE METADATA   │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 4. INSERT into audit_logs             ← AUDIT LOGS       │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 5. CALCULATE BMI                                         │
│    bmi = weight / (height^2)                            │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 6. INSERT BMI observation                                │
│    - created_by = dr-smith-uuid       ← TABLE METADATA   │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 7. INSERT into audit_logs             ← AUDIT LOGS       │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 8. INSERT into provenance             ← PROVENANCE       │
│    - activity_code = 'DERIVE'                            │
│    - transformation_type = 'calculation'                 │
│    - transformation_description =                        │
│      "BMI from weight obs123 and height obs124"         │
└──────────────────────────────────────────────────────────┘

Result: 3 systems used, 3 observations + 3 audit logs + 1 provenance
```

---

### Example 3: Data Import from WebPT

```
User Action: Admin imports 500 patients from WebPT

Flow (per patient):
┌──────────────────────────────────────────────────────────┐
│ 1. INSERT into patients table                            │
│    - created_by = admin-uuid          ← TABLE METADATA   │
│    - first_name = ...                                    │
│    - last_name = ...                                     │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 2. INSERT into audit_logs             ← AUDIT LOGS       │
│    - action = 'CREATE'                                   │
│    - resource_type = 'patient'                           │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 3. INSERT into provenance             ← PROVENANCE       │
│    - activity_code = 'IMPORT'                            │
│    - source_system = 'WebPT'                            │
│    - agents = [                                          │
│        {type: 'author', whoId: admin-uuid},             │
│        {type: 'transmitter', whoName: 'WebPT Export'}   │
│      ]                                                   │
└──────────────────────────────────────────────────────────┘

Result: 3 systems used, 500 patients + 500 audit logs + 500 provenance
```

---

### Example 4: Reading Patient Chart

```
User Action: Dr. Smith views patient chart

Flow:
┌──────────────────────────────────────────────────────────┐
│ 1. SELECT from patients table                            │
│    (no table metadata update - read-only)               │
└──────────────────────┬───────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────┐
│ 2. INSERT into audit_logs             ← AUDIT LOGS       │
│    - action = 'READ'                                     │
│    - resource_type = 'patient'                           │
│    - user_id = dr-smith-uuid                            │
│    - ip_address = 192.168.1.100                         │
└──────────────────────────────────────────────────────────┘

NO PROVENANCE (viewing doesn't change lineage)
NO TABLE METADATA UPDATE (read-only)

Result: 1 system used, 0 changes + 1 audit log
```

---

## Integration Points

### Repository Base Class
```typescript
// apps/backend/src/domains/shared/base-repository.ts
abstract class BaseRepository<T> {
  async create(input: any, userId: UUID): Promise<T> {
    // 1. Insert with table metadata
    const result = await this.db.query(`
      INSERT INTO ${this.tableName} (created_by, created_at, ...)
      VALUES ($1, NOW(), ...)
    `, [userId, ...]);

    // 2. Audit log (automatically)
    await this.auditLogger.logCreate(this.tableName, result.id, userId);

    // 3. Provenance (selectively - override in subclass)
    // (not automatic - must be called explicitly in service layer)

    return this.mapToEntity(result);
  }
}
```

### Service Layer Pattern
```typescript
// apps/backend/src/services/observation.service.ts
class ObservationService {
  async createCalculatedObservation(...) {
    // 1. Repository handles table metadata + audit logs
    const obs = await this.observationsRepo.create(...);

    // 2. Service layer adds provenance for special cases
    if (isCalculated) {
      await this.provenanceRepo.log({
        targetResourceId: obs.id,
        activityCode: 'DERIVE',
        ...
      });
    }

    return obs;
  }
}
```

---

## Performance Optimization

### Async Audit Logging
```typescript
// Don't block user requests waiting for audit logs
await Promise.all([
  this.db.query('INSERT INTO ...'), // Main operation
  this.auditLogger.logCreate(...).catch(err => {
    logger.error('Audit log failed', err);
    // Don't throw - audit is secondary
  })
]);
```

### Batch Provenance Logging
```typescript
// For bulk imports, batch provenance inserts
const provenanceRecords = patients.map(p => ({
  targetResourceId: p.id,
  activityCode: 'IMPORT',
  ...
}));

await this.provenanceRepo.batchLog(provenanceRecords);
```

### Conditional Provenance
```typescript
// Only log provenance if it adds value
if (dataSource === 'external' || isCalculated || isSignature) {
  await this.provenanceRepo.log(...);
}
```

---

## Monitoring and Observability

### Key Metrics

**Table Metadata:**
- No monitoring needed (automatic)

**Audit Logs:**
- Audit log volume per hour
- Failed audit log writes (alerting)
- Storage growth rate
- Oldest audit log age (ensure retention policy)

**Provenance:**
- Provenance records created per day
- Provenance by source system (WebPT, Epic, etc.)
- Provenance by activity code (IMPORT, DERIVE, etc.)

### Dashboards

**Admin Dashboard:**
- Recent imports (provenance)
- Audit log violations (suspicious access patterns)
- Data quality issues (missing provenance for imported data)

**Compliance Dashboard:**
- HIPAA audit log coverage (% of PHI access logged)
- Provenance coverage for external data (% of imports with provenance)
- Retention compliance (audit logs older than 6 years)

---

## Best Practices

### DO

✅ Use table metadata for all tables (automatic)
✅ Use audit logs for all PHI access (HIPAA required)
✅ Use provenance selectively (imports, calculations, signatures)
✅ Batch provenance inserts for bulk operations
✅ Handle provenance failures gracefully (log warning, don't throw)
✅ Index provenance by target resource for fast lookups
✅ Document why provenance was (or wasn't) used

### DON'T

❌ Log provenance for routine operations
❌ Block operations if provenance fails
❌ Query provenance in hot paths (cache if needed)
❌ Use provenance as a replacement for audit logs
❌ Use audit logs for non-PHI data (storage cost)
❌ Modify table metadata manually (automatic only)

---

## Migration Strategy

### Phase 1: Baseline (Current State) ✅
- Table metadata: Already working on all tables
- Audit logs: Already working for PHI access
- Provenance table: Created (Migration 016) but not used

### Phase 2: Provenance for Calculations
- Implement provenance for BMI calculation
- Implement provenance for derived observations
- Add provenance viewer to UI

### Phase 3: Provenance for Imports
- Build clinic migration service
- Add provenance for WebPT imports
- Add provenance for Epic/Cerner imports

### Phase 4: Provenance for Signatures
- Add provenance to document signing workflow
- Add provenance to note authentication

---

## Related Documents

- [Provenance Strategy Guide](./strategy-guide.md) - Detailed decision tree and examples
- [Migration 016: Provenance](../../apps/backend/migrations/016_provenance.sql) - Database schema
- [HIPAA Audit Logging](../../apps/backend/src/domains/audit/README.md) - Audit log implementation
- [Base Repository Pattern](../../apps/backend/src/domains/shared/base-repository.ts) - Code architecture

---

## Changelog

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2025-11-10 | 1.0 | Initial draft | Claude Code |
