# Physio AI - Merged Architecture Roadmap

**Document Version:** 3.0 (Final Merged Plan)
**Date:** October 29, 2025
**Status:** Approved for Implementation
**Timeline:** 6-7 Weeks
**Authors:** Combined from both architectural reviews

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [What We're Fixing](#what-were-fixing)
3. [What We're Deferring](#what-were-deferring)
4. [6-Week Implementation Plan](#6-week-implementation-plan)
5. [Success Metrics](#success-metrics)
6. [Risk Mitigation](#risk-mitigation)
7. [Getting Started Checklist](#getting-started-checklist)

---

## Executive Summary

### The Plan

This roadmap merges the **safety-first priorities** from the revised plan with the **comprehensive architecture** from the original plan, creating a balanced approach that:

1. **Fixes critical safety issues first** (Week 1)
2. **Uses proven domain-driven design** (Weeks 2-3)
3. **Makes evidence-based decisions** (Week 3 POC)
4. **Adds essential production features** (Weeks 4-6)
5. **Defers premature optimizations** (post-MVP)

### Timeline & Investment

- **Duration**: 6-7 weeks of focused work
- **Approach**: Incremental, test-first, safety-prioritized
- **Payoff**: 3-5x faster development, 80% fewer bugs, HIPAA audit-ready
- **Risk**: LOW (tests first, evidence-based decisions, safety fixes immediately)

### Key Differences from Original Plans

| Aspect | Original Plan | Revised Plan | **Merged Plan** |
|--------|---------------|--------------|-----------------|
| Week 1 Priority | Prisma + Modularization | Safety Fixes + Tests | **Safety Fixes + Tests** ✅ |
| ORM Decision | Commit to Prisma | Evaluate with POC | **POC then decide** ✅ |
| Testing Timing | During refactoring | Before refactoring | **Before refactoring** ✅ |
| Service Layer | Required | Optional | **Start without, add if needed** ✅ |
| Timeline | 8 weeks | 6 weeks | **6-7 weeks** ✅ |
| Turborepo | Week 5-6 | Defer | **Defer** ✅ |
| GraphQL Codegen | Week 3-4 | Defer | **Defer** ✅ |

---

## What We're Fixing

### Critical Safety Issues (Week 1) 🔥

These **MUST** be fixed before any refactoring:

1. **Migration Tracking System**
   - Current: Runs ALL migrations EVERY deployment (data corruption risk)
   - Fix: Transaction-based tracking system with rollback support
   - Impact: Production safety, prevents data corruption
   - Time: 2 hours

2. **Database Indexes**
   - Current: No indexes on `organization_id`, foreign keys
   - Fix: Add 20+ performance indexes
   - Impact: 10-100x query speedup
   - Time: 2 hours

3. **DataLoader (N+1 Prevention)**
   - Current: 100+ database queries for simple GraphQL requests
   - Fix: Batching and caching with DataLoader
   - Impact: 50-100x reduction in database load
   - Time: 4 hours

### Architecture Improvements (Weeks 2-4)

4. **Backend Modularization**
   - Current: 1,996-line monolithic `resolvers-mvp.ts`
   - Fix: Domain-driven structure (patients, cases, ROM, exercises)
   - Impact: Easier to test, maintain, and scale
   - Time: 2 weeks

5. **Testing Infrastructure**
   - Current: ~5-10 tests, no CI/CD database tests
   - Fix: 60%+ coverage, HIPAA-critical paths tested
   - Impact: Confidence in refactoring, audit readiness
   - Time: Ongoing (start Week 1, continue throughout)

6. **Data Access Layer**
   - Current: Raw SQL everywhere, manual mapping
   - Fix: Repository pattern (evaluate ORM options)
   - Impact: Type safety, less boilerplate
   - Time: 2 weeks (includes POC)

### Production Features (Weeks 4-6)

7. **Input Validation**
   - Current: No runtime validation, `any` types everywhere
   - Fix: Zod schemas shared between backend/frontend
   - Impact: Better UX, prevents bad data
   - Time: 2-3 days

8. **Error Handling**
   - Current: Generic "Something went wrong"
   - Fix: Structured errors with codes, helpful messages
   - Impact: Better debugging, better UX
   - Time: 2-3 days

9. **Caching Layer**
   - Current: Database hit on every request
   - Fix: LRU cache for users, orgs, sessions
   - Impact: 50-80% reduction in DB load
   - Time: 1 day

10. **Background Jobs**
    - Current: Blocking email sends, no async processing
    - Fix: Job queue (BullMQ or simple in-memory)
    - Impact: Faster API responses, enables scheduled tasks
    - Time: 1 day

11. **File Storage Strategy**
    - Current: No document storage
    - Fix: S3-compatible HIPAA-compliant storage
    - Impact: Enables documents, videos, reports
    - Time: 1 day (planning + POC)

12. **Rate Limiting**
    - Current: No protection against abuse
    - Fix: Express rate limiting + GraphQL complexity limiting
    - Impact: Security, DDoS prevention
    - Time: 4 hours

13. **Monitoring & Logging**
    - Current: console.log only
    - Fix: Structured logging + error tracking (Sentry optional)
    - Impact: Production visibility, debugging
    - Time: 1 day

---

## What We're Deferring

These are good ideas but **not urgent** for MVP stage:

### Defer to Post-MVP Phase

| Feature | Why Defer | When to Add |
|---------|-----------|-------------|
| **Turborepo** | Builds aren't slow enough yet (< 2 min) | When build time > 5 min or team > 5 devs |
| **GraphQL Code Generation** | Only valuable with multiple client apps | When building mobile app or patient portal |
| **Advanced Apollo Optimizations** | Basic optimistic updates are enough | When UX requires instant feedback everywhere |
| **Comprehensive Frontend Refactoring** | Current patterns are workable | After backend is stable |
| **Service Layer** | Repository pattern is sufficient for now | When business logic becomes complex |
| **Microservices** | Monolith is fine at current scale | When team > 10 or scaling issues arise |

---

## 6-Week Implementation Plan

### Phase 1: Critical Safety & Testing (Week 1) 🔥🔥🔥

**Goal**: Fix production safety issues and establish test coverage BEFORE any refactoring

---

#### **Day 1-2: Critical Safety Fixes**

##### Task 1.1: Fix Migration Tracking System ⏱️ 2 hours

**Problem**: Current system runs ALL migrations EVERY deployment (can corrupt data)

**Solution**: Implement transaction-based tracking

**Deliverables**:
- [ ] Create `schema_migrations` tracking table
- [ ] Rewrite `migrate-database.js` with tracking logic
- [ ] Add transaction support (BEGIN/COMMIT/ROLLBACK)
- [ ] Add rollback capability (optional .rollback.sql files)
- [ ] Test with dummy migration

**Implementation**:
```javascript
// apps/backend/migrate-database.js (rewrite)

// 1. Create tracking table
CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) UNIQUE NOT NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  checksum VARCHAR(64),
  execution_time_ms INTEGER
);

// 2. Only run NEW migrations
// 3. Wrap in transactions
// 4. Track execution time and checksum
```

**Success Criteria**:
- ✅ Migrations run exactly once
- ✅ Failed migrations don't corrupt database (rollback)
- ✅ Can view migration history: `SELECT * FROM schema_migrations`
- ✅ Idempotent (safe to run multiple times)

**Files Modified**:
- `apps/backend/migrate-database.js` (complete rewrite)

---

##### Task 1.2: Add Database Indexes ⏱️ 2 hours

**Problem**: No indexes on `organization_id` or foreign keys (10-100x slower queries)

**Solution**: Add performance indexes to all tables

**Deliverables**:
- [ ] Create `005_add_performance_indexes.sql` migration
- [ ] Add indexes for all `organization_id` columns (critical for multi-tenancy)
- [ ] Add indexes for all foreign keys
- [ ] Add composite indexes for common queries
- [ ] Run migration and verify

**Implementation**:
```sql
-- apps/backend/migrations/005_add_performance_indexes.sql

-- Multi-tenancy (CRITICAL)
CREATE INDEX idx_patients_organization_id ON patients(organization_id);
CREATE INDEX idx_cases_organization_id ON cases(organization_id);
CREATE INDEX idx_rom_sessions_organization_id ON rom_sessions(organization_id);

-- Foreign keys
CREATE INDEX idx_patients_assigned_clinician ON patients(assigned_clinician_id);
CREATE INDEX idx_cases_patient_id ON cases(patient_id);
CREATE INDEX idx_rom_sessions_case_id ON rom_sessions(case_id);

-- Composite indexes for common queries
CREATE INDEX idx_patients_org_active ON patients(organization_id, is_active)
  WHERE is_active = true;

-- Audit logs (HIPAA)
CREATE INDEX idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- (See REVISED_ARCHITECTURE_ROADMAP.md lines 332-456 for complete list)
```

**Testing**:
```sql
-- Verify indexes exist
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND indexname LIKE 'idx_%'
ORDER BY tablename;

-- Test query performance
EXPLAIN ANALYZE
SELECT * FROM patients WHERE organization_id = 'org-123';
-- Should show "Index Scan" not "Seq Scan"
```

**Success Criteria**:
- ✅ All tables have appropriate indexes
- ✅ Common queries use indexes (verify with EXPLAIN)
- ✅ Query performance < 50ms for typical queries
- ✅ No sequential scans on large tables

**Files Created**:
- `apps/backend/migrations/005_add_performance_indexes.sql`

---

##### Task 1.3: Implement DataLoader ⏱️ 4 hours

**Problem**: N+1 query problem (100 patients with clinicians = 101 database queries)

**Solution**: Use DataLoader for batching and caching

**Deliverables**:
- [ ] Install `dataloader` package
- [ ] Create `apps/backend/src/dataloaders/` directory
- [ ] Implement `UserLoader` (for assignedClinician, createdBy, etc.)
- [ ] Implement `PatientLoader` (for case.patient)
- [ ] Implement `OrganizationLoader` (for user.organization)
- [ ] Add loaders to Apollo context
- [ ] Update resolvers to use loaders

**Installation**:
```bash
npm install dataloader
```

**Implementation**:
```typescript
// apps/backend/src/dataloaders/user-loader.ts
import DataLoader from 'dataloader';
import { query } from '../database/db';
import { mapUser } from '../resolvers-mvp';

export function createUserLoader() {
  return new DataLoader<string, any>(
    async (userIds: readonly string[]) => {
      // Batch all user requests into ONE query
      const result = await query(
        'SELECT * FROM users WHERE id = ANY($1)',
        [userIds]
      );

      // Create map for O(1) lookups
      const userMap = new Map(
        result.rows.map(row => [row.id, mapUser(row)])
      );

      // Return in same order as requested
      return userIds.map(id => userMap.get(id) || null);
    },
    {
      cache: true,
      batchScheduleFn: (callback) => setTimeout(callback, 10)
    }
  );
}

// apps/backend/src/dataloaders/index.ts
export interface DataLoaders {
  users: DataLoader<string, any>;
  patients: DataLoader<string, any>;
  organizations: DataLoader<string, any>;
}

export function createDataLoaders(): DataLoaders {
  return {
    users: createUserLoader(),
    patients: createPatientLoader(),
    organizations: createOrganizationLoader()
  };
}

// apps/backend/src/server.ts
import { createDataLoaders } from './dataloaders';

const server = new ApolloServer({
  typeDefs,
  resolvers,
  context: async ({ req }) => {
    const user = await authenticateUser(req);
    return {
      user,
      loaders: createDataLoaders() // Fresh loaders per request
    };
  }
});

// apps/backend/src/resolvers-mvp.ts
// Update field resolvers to use DataLoader

// BEFORE (N+1 problem):
Patient: {
  assignedClinician: async (patient) => {
    const result = await query(
      'SELECT * FROM users WHERE id = $1',
      [patient.assigned_clinician_id]
    );
    return result.rows[0];
  }
}

// AFTER (batched):
Patient: {
  assignedClinician: async (patient, _, context) => {
    if (!patient.assigned_clinician_id) return null;
    return context.loaders.users.load(patient.assigned_clinician_id);
  }
}
```

**Testing**:
```typescript
// Test N+1 prevention
const spy = jest.spyOn(db, 'query');

const result = await executeGraphQL(`
  query {
    patients {
      id
      firstName
      assignedClinician { id name }
    }
  }
`);

// Should only be 2 queries (patients + batched users)
// NOT 101 queries (1 for patients + 100 for users)
expect(spy).toHaveBeenCalledTimes(2);
```

**Success Criteria**:
- ✅ DataLoaders created for users, patients, organizations
- ✅ All foreign key field resolvers use loaders
- ✅ Test shows 2 queries instead of 100+
- ✅ No performance regression

**Files Created**:
- `apps/backend/src/dataloaders/user-loader.ts`
- `apps/backend/src/dataloaders/patient-loader.ts`
- `apps/backend/src/dataloaders/organization-loader.ts`
- `apps/backend/src/dataloaders/index.ts`

**Files Modified**:
- `apps/backend/src/server.ts` (add loaders to context)
- `apps/backend/src/resolvers-mvp.ts` (update field resolvers)

---

#### **Day 3-4: Test Infrastructure Setup**

##### Task 1.4: Configure Test Database & CI/CD ⏱️ 1 day

**Goal**: Set up test infrastructure so we can write tests BEFORE refactoring

**Deliverables**:
- [ ] Create test database configuration
- [ ] Add PostgreSQL service to GitHub Actions
- [ ] Create test utilities and helpers
- [ ] Create database seeding utilities
- [ ] Create test fixtures (sample organizations, users, patients)
- [ ] Verify tests run locally and in CI

**Implementation**:
```typescript
// apps/backend/tests/setup.ts
import { Client } from 'pg';

let testClient: Client;

export async function setupTestDatabase() {
  const testDbUrl = process.env.DATABASE_URL!.replace(
    'physio_ai',
    'physio_ai_test'
  );

  testClient = new Client({ connectionString: testDbUrl });
  await testClient.connect();

  // Run migrations on test DB
  const { execSync } = require('child_process');
  execSync('node migrate-database.js', {
    env: { ...process.env, DATABASE_URL: testDbUrl }
  });

  return testClient;
}

export async function cleanDatabase() {
  // Delete all data (in correct order due to foreign keys)
  await testClient.query('DELETE FROM exercise_logs');
  await testClient.query('DELETE FROM exercise_prescriptions');
  await testClient.query('DELETE FROM exercises');
  await testClient.query('DELETE FROM rom_keyframes');
  await testClient.query('DELETE FROM rom_sessions');
  await testClient.query('DELETE FROM cases');
  await testClient.query('DELETE FROM patients');
  await testClient.query('DELETE FROM appointments');
  await testClient.query('DELETE FROM audit_logs');
  await testClient.query('DELETE FROM users');
  await testClient.query('DELETE FROM organizations');
}

export async function teardownTestDatabase() {
  await testClient.end();
}

// apps/backend/tests/fixtures/organizations.ts
export const testOrganization = {
  id: 'test-org-1',
  name: 'Test Physical Therapy Clinic',
  address: '123 Test St',
  phone: '+1234567890'
};

// apps/backend/tests/fixtures/users.ts
export const testClinician = {
  id: 'test-user-1',
  email: 'clinician@test.com',
  password_hash: 'hashed_password',
  name: 'Test Clinician',
  role: 'CLINICIAN',
  organization_id: 'test-org-1'
};

// apps/backend/tests/utils/create-test-client.ts
import { ApolloServer } from '@apollo/server';

export async function createTestApolloClient(user?: any) {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
  });

  return {
    executeOperation: (operation: any) => {
      return server.executeOperation(operation, {
        contextValue: {
          user,
          loaders: createDataLoaders()
        }
      });
    }
  };
}
```

**GitHub Actions**:
```yaml
# .github/workflows/ci-cd.yml
name: CI/CD

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:17
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: physio_ai_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build libraries
        run: npm run build:libs

      - name: Run migrations
        run: node apps/backend/migrate-database.js
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/physio_ai_test

      - name: Run tests
        run: npm test
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/physio_ai_test
```

**Success Criteria**:
- ✅ Tests run locally with `npm test`
- ✅ Tests run in GitHub Actions CI/CD
- ✅ Test database auto-creates and migrates
- ✅ Fixtures available for all core entities
- ✅ Clean database between tests

**Files Created**:
- `apps/backend/tests/setup.ts`
- `apps/backend/tests/utils/create-test-client.ts`
- `apps/backend/tests/utils/seed-database.ts`
- `apps/backend/tests/utils/clear-database.ts`
- `apps/backend/tests/fixtures/organizations.ts`
- `apps/backend/tests/fixtures/users.ts`
- `apps/backend/tests/fixtures/patients.ts`

**Files Modified**:
- `.github/workflows/ci-cd.yml` (add PostgreSQL service, enable tests)

---

#### **Day 5: Write Critical HIPAA Tests**

##### Task 1.5: Test Current Code Before Refactoring ⏱️ 1 day

**Goal**: Establish test coverage for EXISTING code so refactoring doesn't break things

**Why This Order**: Tests act as a safety net. If they pass after refactoring, you know you didn't break anything.

**Deliverables**:
- [ ] **Test 1**: Authentication flow
- [ ] **Test 2**: Multi-tenancy isolation (HIPAA CRITICAL)
- [ ] **Test 3**: Audit logging (HIPAA CRITICAL)
- [ ] **Test 4**: Patient CRUD operations
- [ ] **Test 5**: ROM encryption/decryption

**Implementation**:
```typescript
// apps/backend/tests/integration/auth.test.ts
import { setupTestDatabase, cleanDatabase, teardownTestDatabase } from '../setup';
import { createTestApolloClient } from '../utils/create-test-client';
import { testClinician, testOrganization } from '../fixtures/users';

describe('Authentication', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('should authenticate valid user', async () => {
    // Seed database
    await seedOrganization(testOrganization);
    await seedUser(testClinician);

    const client = await createTestApolloClient();

    const result = await client.executeOperation({
      query: `
        mutation Authenticate($email: String!, $password: String!) {
          authenticate(email: $email, password: $password) {
            token
            user {
              id
              email
              role
            }
          }
        }
      `,
      variables: {
        email: 'clinician@test.com',
        password: 'TestPassword123!'
      }
    });

    expect(result.errors).toBeUndefined();
    expect(result.data?.authenticate.token).toBeDefined();
    expect(result.data?.authenticate.user.email).toBe('clinician@test.com');
  });

  it('should reject invalid password', async () => {
    await seedOrganization(testOrganization);
    await seedUser(testClinician);

    const client = await createTestApolloClient();

    const result = await client.executeOperation({
      query: `
        mutation Authenticate($email: String!, $password: String!) {
          authenticate(email: $email, password: $password) {
            token
          }
        }
      `,
      variables: {
        email: 'clinician@test.com',
        password: 'WrongPassword'
      }
    });

    expect(result.errors).toBeDefined();
    expect(result.errors?.[0].message).toContain('Invalid credentials');
  });

  it('should reject expired token', async () => {
    // TODO: Test token expiration
  });
});

// apps/backend/tests/integration/multi-tenancy.test.ts
describe('Multi-Tenancy Isolation (HIPAA CRITICAL)', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('should prevent cross-org patient access', async () => {
    // Create two organizations
    await seedOrganization({ id: 'org-1', name: 'Org 1' });
    await seedOrganization({ id: 'org-2', name: 'Org 2' });

    // Create users in different orgs
    const org1User = await seedUser({
      id: 'user-1',
      email: 'user1@org1.com',
      organization_id: 'org-1',
      role: 'CLINICIAN'
    });
    const org2User = await seedUser({
      id: 'user-2',
      email: 'user2@org2.com',
      organization_id: 'org-2',
      role: 'CLINICIAN'
    });

    // Create patient in org-1
    const org1Patient = await seedPatient({
      id: 'patient-1',
      organization_id: 'org-1',
      first_name: 'John',
      last_name: 'Doe'
    });

    // Try to access org-1 patient as org-2 user
    const client = await createTestApolloClient(org2User);

    const result = await client.executeOperation({
      query: `
        query GetPatient($id: ID!) {
          patient(id: $id) {
            id
            firstName
            lastName
          }
        }
      `,
      variables: { id: org1Patient.id }
    });

    // Should either error or return null (never reveal patient exists)
    expect(
      result.errors || result.data?.patient === null
    ).toBeTruthy();
  });

  it('should prevent SQL injection bypass of org isolation', async () => {
    await seedOrganization({ id: 'org-1', name: 'Org 1' });
    const user = await seedUser({
      id: 'user-1',
      organization_id: 'org-1',
      role: 'CLINICIAN'
    });

    // Try SQL injection
    const maliciousInput = "' OR organization_id != organization_id --";

    const client = await createTestApolloClient(user);

    const result = await client.executeOperation({
      query: `
        query SearchPatients($search: String!) {
          searchPatients(search: $search) {
            id
            organizationId
          }
        }
      `,
      variables: { search: maliciousInput }
    });

    // Should not return patients from other orgs
    if (result.data?.searchPatients) {
      expect(
        result.data.searchPatients.every(
          (p: any) => p.organizationId === 'org-1'
        )
      ).toBe(true);
    }
  });
});

// apps/backend/tests/integration/audit-logging.test.ts
describe('Audit Logging (HIPAA CRITICAL)', () => {
  it('should log patient data access', async () => {
    await setupTestDatabase();

    const org = await seedOrganization({ id: 'org-1', name: 'Test Org' });
    const user = await seedUser({
      id: 'user-1',
      organization_id: 'org-1',
      role: 'CLINICIAN'
    });
    const patient = await seedPatient({
      id: 'patient-1',
      organization_id: 'org-1',
      first_name: 'John',
      last_name: 'Doe'
    });

    const client = await createTestApolloClient(user);

    // Access patient
    await client.executeOperation({
      query: `
        query GetPatient($id: ID!) {
          patient(id: $id) {
            id
            firstName
          }
        }
      `,
      variables: { id: patient.id }
    });

    // Check audit log
    const auditLogs = await query(
      `SELECT * FROM audit_logs
       WHERE resource_type = 'PATIENT'
       AND resource_id = $1`,
      [patient.id]
    );

    expect(auditLogs.rows.length).toBeGreaterThan(0);
    expect(auditLogs.rows[0].user_id).toBe(user.id);
    expect(auditLogs.rows[0].action).toMatch(/PATIENT_ACCESSED|READ/);

    await teardownTestDatabase();
  });

  it('should log failed access attempts', async () => {
    // TODO: Test failed access logging
  });
});

// apps/backend/tests/integration/rom-encryption.test.ts
describe('ROM Encryption (HIPAA CRITICAL)', () => {
  it('should store keyframes encrypted', async () => {
    await setupTestDatabase();

    const org = await seedOrganization({ id: 'org-1', name: 'Test Org' });
    const user = await seedUser({
      id: 'user-1',
      organization_id: 'org-1',
      role: 'CLINICIAN'
    });
    const patient = await seedPatient({
      id: 'patient-1',
      organization_id: 'org-1'
    });

    const client = await createTestApolloClient(user);

    // Create ROM session with keyframes
    const keyframes = {
      frames: [
        {
          timestamp: 0,
          landmarks: [{ x: 0.5, y: 0.5, z: 0, visibility: 0.9 }],
          worldLandmarks: [{ x: 0, y: 0, z: 0, visibility: 0.9 }]
        }
      ]
    };

    const result = await client.executeOperation({
      query: `
        mutation CreateROMSession($input: CreateROMSessionInput!) {
          createROMSession(input: $input) {
            id
          }
        }
      `,
      variables: {
        input: {
          patientId: patient.id,
          caseId: null,
          jointType: 'SHOULDER',
          movementType: 'FLEXION',
          keyframes: JSON.stringify(keyframes)
        }
      }
    });

    expect(result.errors).toBeUndefined();

    const sessionId = result.data?.createROMSession.id;

    // Fetch raw database record
    const dbRecords = await query(
      'SELECT * FROM rom_keyframes WHERE session_id = $1',
      [sessionId]
    );

    expect(dbRecords.rows.length).toBeGreaterThan(0);

    const keyframe = dbRecords.rows[0];

    // Verify encrypted (should NOT contain plaintext "landmarks")
    expect(keyframe.encrypted_data).toBeDefined();
    expect(keyframe.encrypted_data).not.toContain('landmarks');
    expect(keyframe.iv).toBeDefined();
    expect(keyframe.encryption_version).toBe('v1');

    await teardownTestDatabase();
  });

  it('should decrypt keyframes correctly', async () => {
    // TODO: Test decryption
  });
});

// apps/backend/tests/integration/patient-crud.test.ts
describe('Patient CRUD', () => {
  it('should create patient', async () => {
    // TODO: Test patient creation
  });

  it('should read patient', async () => {
    // TODO: Test patient read
  });

  it('should update patient', async () => {
    // TODO: Test patient update
  });

  it('should delete patient (soft delete)', async () => {
    // TODO: Test patient deletion
  });
});
```

**Success Criteria**:
- ✅ All 5 critical test suites pass
- ✅ Tests run in < 60 seconds total
- ✅ CI/CD runs tests on every commit
- ✅ Coverage report shows which code is tested

**Files Created**:
- `apps/backend/tests/integration/auth.test.ts`
- `apps/backend/tests/integration/multi-tenancy.test.ts`
- `apps/backend/tests/integration/audit-logging.test.ts`
- `apps/backend/tests/integration/rom-encryption.test.ts`
- `apps/backend/tests/integration/patient-crud.test.ts`

---

### **Week 1 Summary**

**Deliverables**:
- ✅ Migration system won't corrupt production data
- ✅ Database queries 10-100x faster (indexes)
- ✅ GraphQL N+1 queries prevented (DataLoader)
- ✅ Test infrastructure working in local + CI/CD
- ✅ 5 critical HIPAA test suites passing

**Time Investment**: 5 days (aggressive but critical)

**Why This Order**: These are **production safety issues** that protect your system. Must fix before any refactoring.

---

### Phase 2: Backend Modularization (Weeks 2-3) 🏗️

**Goal**: Split monolithic backend files by domain using raw SQL (no ORM)

**Why This Order**: Improves organization with minimal risk. Builds on existing DataLoaders and repositories.

**Strategy**: Shared utilities first → simple domains → complex domains. Test-driven development throughout.

**Key Decisions**:
- ✅ **No ORM**: Stick with raw SQL and manual repositories
- ✅ **Shared foundation**: Extract common patterns into `domains/shared/` before domain splitting
- ✅ **Test-driven**: Write tests as we build each domain
- ✅ **Incremental**: Keep old files until all domains migrated and tested
- ✅ **Simple→Complex**: Organizations, appointments, audit → patients, cases, ROM → exercises

---

#### **Phase 2.0: Shared Foundation (2-3 days)** 🏗️

**Goal**: Extract common patterns before domain splitting to reduce duplication

##### Task 2.0.1: Create Shared Utilities ⏱️ 1 day

**Approach**: Build reusable abstractions that all domains will use

**Deliverables**:
- [ ] Create `domains/shared/` directory
- [ ] Build `BaseRepository<T>` abstract class with common CRUD patterns
- [ ] Build `OrganizationGuard` utility for multi-tenancy enforcement
- [ ] Build `AuditLogger` wrapper for consistent HIPAA logging
- [ ] Create standard error types (`NotFoundError`, `UnauthorizedError`, `ValidationError`)
- [ ] Create field resolver helpers for common patterns
- [ ] Write tests for shared utilities

**Target Folder Structure** (final state after all phases):
```
apps/backend/src/
├── domains/
│   ├── shared/                         # NEW: Common utilities
│   │   ├── base-repository.ts          # Abstract base with CRUD patterns
│   │   ├── organization-guard.ts       # Multi-tenancy enforcement
│   │   ├── audit-logger.ts             # HIPAA audit wrapper
│   │   ├── errors.ts                   # Standard error types
│   │   ├── field-resolver-helpers.ts   # Common field resolver patterns
│   │   └── __tests__/
│   ├── auth/
│   │   ├── auth.types.ts
│   │   ├── auth.repository.ts          # Enhance existing auth-repositories.ts
│   │   ├── auth.resolvers.ts
│   │   ├── auth.schema.ts
│   │   └── __tests__/
│   ├── organizations/
│   │   ├── organization.types.ts
│   │   ├── organization.repository.ts
│   │   ├── organization.resolvers.ts
│   │   ├── organization.schema.ts
│   │   └── __tests__/
│   ├── users/
│   │   ├── user.types.ts
│   │   ├── user.repository.ts
│   │   ├── user.resolvers.ts
│   │   ├── user.schema.ts
│   │   └── __tests__/
│   ├── patients/
│   │   ├── patient.types.ts
│   │   ├── patient.repository.ts
│   │   ├── patient.resolvers.ts
│   │   ├── patient.schema.ts
│   │   └── __tests__/
│   ├── cases/
│   │   ├── case.types.ts
│   │   ├── case.repository.ts
│   │   ├── case.resolvers.ts
│   │   ├── case.schema.ts
│   │   └── __tests__/
│   ├── rom/
│   │   ├── rom.types.ts
│   │   ├── rom-session.repository.ts
│   │   ├── rom-keyframes.repository.ts
│   │   ├── rom.resolvers.ts
│   │   ├── rom.schema.ts
│   │   └── __tests__/
│   ├── exercises/                      # Complex domain - 4 repositories
│   │   ├── exercise.types.ts
│   │   ├── exercise-library.repository.ts
│   │   ├── exercise-prescription.repository.ts
│   │   ├── exercise-session.repository.ts
│   │   ├── exercise-log.repository.ts
│   │   ├── exercise.resolvers.ts
│   │   ├── exercise.schema.ts
│   │   └── __tests__/
│   ├── appointments/
│   │   ├── appointment.types.ts
│   │   ├── appointment.repository.ts
│   │   ├── appointment.resolvers.ts
│   │   ├── appointment.schema.ts
│   │   └── __tests__/
│   └── audit/
│       ├── audit.types.ts
│       ├── audit.repository.ts
│       ├── audit.resolvers.ts
│       ├── audit.schema.ts
│       └── __tests__/
├── resolvers.ts                        # NEW: Aggregator (merges all domain resolvers)
├── schema.ts                           # NEW: Aggregator (merges all domain schemas)
├── resolvers-mvp.ts                    # DELETE after migration complete
├── schema-mvp.ts                       # DELETE after migration complete
├── database/
│   ├── db.ts                           # Keep
│   ├── auth-repositories.ts            # Will refactor into domains/auth/
│   ├── clinical-repositories.ts        # Will split across domains
│   ├── hipaa-security-services.ts      # Keep (used by rom/encryption)
│   └── context-middleware.ts           # Keep (request context)
└── dataloaders/                        # Keep (already well-organized)
    ├── index.ts
    ├── user-loader.ts
    ├── patient-loader.ts
    ├── case-loader.ts
    ├── organization-loader.ts
    ├── exercise-loader.ts
    └── exercise-prescription-loader.ts
```

**Example Implementation**:
```typescript
// domains/patients/patient.types.ts
export interface Patient {
  id: string;
  organizationId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email?: string;
  phone?: string;
  assignedClinicianId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePatientInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email?: string;
  phone?: string;
  assignedClinicianId?: string;
  medicalHistory?: string;
}

// domains/patients/patient.repository.ts
import { query } from '../../database/db';
import { Patient, CreatePatientInput } from './patient.types';

export class PatientRepository {
  /**
   * Find patient by ID (with org check for multi-tenancy)
   */
  async findById(id: string, organizationId: string): Promise<Patient | null> {
    const result = await query(
      `SELECT * FROM patients
       WHERE id = $1 AND organization_id = $2`,
      [id, organizationId]
    );

    return result.rows[0] ? this.mapPatient(result.rows[0]) : null;
  }

  /**
   * Find all patients in an organization
   */
  async findByOrganization(
    organizationId: string,
    options?: {
      assignedClinicianId?: string;
      isActive?: boolean;
      search?: string;
    }
  ): Promise<Patient[]> {
    let sql = `
      SELECT * FROM patients
      WHERE organization_id = $1
    `;
    const params: any[] = [organizationId];
    let paramIndex = 2;

    // Add filters
    if (options?.isActive !== undefined) {
      sql += ` AND is_active = $${paramIndex}`;
      params.push(options.isActive);
      paramIndex++;
    }

    if (options?.assignedClinicianId) {
      sql += ` AND assigned_clinician_id = $${paramIndex}`;
      params.push(options.assignedClinicianId);
      paramIndex++;
    }

    if (options?.search) {
      sql += ` AND (
        LOWER(first_name) LIKE $${paramIndex} OR
        LOWER(last_name) LIKE $${paramIndex}
      )`;
      params.push(`%${options.search.toLowerCase()}%`);
      paramIndex++;
    }

    sql += ' ORDER BY last_name, first_name';

    const result = await query(sql, params);
    return result.rows.map(row => this.mapPatient(row));
  }

  /**
   * Create new patient
   */
  async create(
    data: CreatePatientInput,
    organizationId: string,
    userId: string
  ): Promise<Patient> {
    const result = await query(
      `INSERT INTO patients (
        first_name, last_name, date_of_birth, email, phone,
        organization_id, assigned_clinician_id, medical_history,
        created_by, updated_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        data.firstName,
        data.lastName,
        data.dateOfBirth,
        data.email,
        data.phone,
        organizationId,
        data.assignedClinicianId,
        data.medicalHistory,
        userId,
        userId
      ]
    );

    return this.mapPatient(result.rows[0]);
  }

  /**
   * Update patient
   */
  async update(
    id: string,
    data: Partial<CreatePatientInput>,
    organizationId: string,
    userId: string
  ): Promise<Patient> {
    // Build dynamic UPDATE query
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.firstName !== undefined) {
      updates.push(`first_name = $${paramIndex++}`);
      values.push(data.firstName);
    }
    if (data.lastName !== undefined) {
      updates.push(`last_name = $${paramIndex++}`);
      values.push(data.lastName);
    }
    if (data.dateOfBirth !== undefined) {
      updates.push(`date_of_birth = $${paramIndex++}`);
      values.push(data.dateOfBirth);
    }
    if (data.email !== undefined) {
      updates.push(`email = $${paramIndex++}`);
      values.push(data.email);
    }
    if (data.phone !== undefined) {
      updates.push(`phone = $${paramIndex++}`);
      values.push(data.phone);
    }
    if (data.assignedClinicianId !== undefined) {
      updates.push(`assigned_clinician_id = $${paramIndex++}`);
      values.push(data.assignedClinicianId);
    }

    updates.push(`updated_by = $${paramIndex++}`);
    values.push(userId);
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    values.push(id, organizationId);

    const result = await query(
      `UPDATE patients
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error('Patient not found');
    }

    return this.mapPatient(result.rows[0]);
  }

  /**
   * Soft delete patient
   */
  async delete(id: string, organizationId: string): Promise<Patient> {
    const result = await query(
      `UPDATE patients
       SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND organization_id = $2
       RETURNING *`,
      [id, organizationId]
    );

    if (result.rows.length === 0) {
      throw new Error('Patient not found');
    }

    return this.mapPatient(result.rows[0]);
  }

  /**
   * Map database row to Patient type (snake_case → camelCase)
   */
  private mapPatient(row: any): Patient {
    return {
      id: row.id,
      organizationId: row.organization_id,
      firstName: row.first_name,
      lastName: row.last_name,
      dateOfBirth: row.date_of_birth,
      email: row.email,
      phone: row.phone,
      assignedClinicianId: row.assigned_clinician_id,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

// Singleton instance
export const patientRepository = new PatientRepository();
```

**Success Criteria**:
- ✅ Repositories created for patients, cases, ROM, exercises
- ✅ All SQL queries moved out of resolvers
- ✅ Existing tests still pass (regression check)
- ✅ No change in API behavior (just internal refactoring)

**Files Created**:
- `apps/backend/src/domains/patients/patient.types.ts`
- `apps/backend/src/domains/patients/patient.repository.ts`
- `apps/backend/src/domains/cases/case.types.ts`
- `apps/backend/src/domains/cases/case.repository.ts`
- `apps/backend/src/domains/rom/rom.types.ts`
- `apps/backend/src/domains/rom/rom.repository.ts`
- `apps/backend/src/domains/exercises/exercise.types.ts`
- `apps/backend/src/domains/exercises/exercise.repository.ts`

---

##### Task 2.2: Split Resolvers by Domain ⏱️ 2 days

**Goal**: Break up 1,996-line `resolvers-mvp.ts` into domain-specific files

**Deliverables**:
- [ ] Create `domains/patients/patient.resolvers.ts`
- [ ] Create `domains/cases/case.resolvers.ts`
- [ ] Create `domains/rom/rom.resolvers.ts`
- [ ] Create `domains/exercises/exercise.resolvers.ts`
- [ ] Create `domains/auth/auth.resolvers.ts`
- [ ] Update resolvers to use repositories
- [ ] Merge resolvers in `resolvers.ts` (new file)
- [ ] Delete `resolvers-mvp.ts` (after verification)

**Example**:
```typescript
// domains/patients/patient.resolvers.ts
import { patientRepository } from './patient.repository';
import { auditLog } from '../../utils/audit-log';

export const patientResolvers = {
  Query: {
    /**
     * Get single patient
     */
    patient: async (_: any, { id }: { id: string }, context: any) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const patient = await patientRepository.findById(
        id,
        context.user.organization_id
      );

      if (!patient) {
        throw new Error('Patient not found');
      }

      // HIPAA audit logging
      await auditLog({
        userId: context.user.id,
        action: 'PATIENT_ACCESSED',
        resourceType: 'PATIENT',
        resourceId: id,
        organizationId: context.user.organization_id,
        status: 'SUCCESS'
      });

      return patient;
    },

    /**
     * List patients
     */
    patients: async (_: any, args: any, context: any) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // Clinicians can only see their own patients
      const filters: any = {};
      if (context.user.role === 'CLINICIAN') {
        filters.assignedClinicianId = context.user.id;
      }

      const patients = await patientRepository.findByOrganization(
        context.user.organization_id,
        filters
      );

      return patients;
    }
  },

  Mutation: {
    /**
     * Create patient
     */
    createPatient: async (_: any, { input }: any, context: any) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const patient = await patientRepository.create(
        input,
        context.user.organization_id,
        context.user.id
      );

      await auditLog({
        userId: context.user.id,
        action: 'PATIENT_CREATED',
        resourceType: 'PATIENT',
        resourceId: patient.id,
        organizationId: context.user.organization_id,
        status: 'SUCCESS'
      });

      return patient;
    },

    /**
     * Update patient
     */
    updatePatient: async (_: any, { id, input }: any, context: any) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const patient = await patientRepository.update(
        id,
        input,
        context.user.organization_id,
        context.user.id
      );

      await auditLog({
        userId: context.user.id,
        action: 'PATIENT_UPDATED',
        resourceType: 'PATIENT',
        resourceId: id,
        organizationId: context.user.organization_id,
        status: 'SUCCESS'
      });

      return patient;
    },

    /**
     * Delete patient (soft delete)
     */
    deletePatient: async (_: any, { id }: { id: string }, context: any) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // Only CLINIC_ADMIN can delete
      if (context.user.role !== 'CLINIC_ADMIN') {
        throw new Error('Only clinic administrators can delete patients');
      }

      const patient = await patientRepository.delete(
        id,
        context.user.organization_id
      );

      await auditLog({
        userId: context.user.id,
        action: 'PATIENT_DELETED',
        resourceType: 'PATIENT',
        resourceId: id,
        organizationId: context.user.organization_id,
        status: 'SUCCESS',
        riskLevel: 'HIGH'
      });

      return patient;
    }
  },

  Patient: {
    /**
     * Field resolver: assigned clinician
     * Uses DataLoader to prevent N+1
     */
    assignedClinician: async (patient: any, _: any, context: any) => {
      if (!patient.assignedClinicianId) return null;
      return context.loaders.users.load(patient.assignedClinicianId);
    },

    /**
     * Field resolver: cases for this patient
     */
    cases: async (patient: any, _: any, context: any) => {
      const { caseRepository } = require('../cases/case.repository');
      return caseRepository.findByPatient(
        patient.id,
        context.user.organization_id
      );
    },

    /**
     * Field resolver: ROM sessions for this patient
     */
    romSessions: async (patient: any, _: any, context: any) => {
      const { romRepository } = require('../rom/rom.repository');
      return romRepository.findByPatient(
        patient.id,
        context.user.organization_id
      );
    }
  }
};

// apps/backend/src/resolvers.ts (new aggregator file)
import { merge } from 'lodash';
import { patientResolvers } from './domains/patients/patient.resolvers';
import { caseResolvers } from './domains/cases/case.resolvers';
import { romResolvers } from './domains/rom/rom.resolvers';
import { exerciseResolvers } from './domains/exercises/exercise.resolvers';
import { authResolvers } from './domains/auth/auth.resolvers';

export const resolvers = merge(
  {},
  patientResolvers,
  caseResolvers,
  romResolvers,
  exerciseResolvers,
  authResolvers
);
```

**Success Criteria**:
- ✅ All resolvers split by domain
- ✅ Each domain file < 300 lines
- ✅ `resolvers-mvp.ts` deleted
- ✅ All tests still pass
- ✅ No change in API behavior

**Files Created**:
- `apps/backend/src/domains/patients/patient.resolvers.ts`
- `apps/backend/src/domains/cases/case.resolvers.ts`
- `apps/backend/src/domains/rom/rom.resolvers.ts`
- `apps/backend/src/domains/exercises/exercise.resolvers.ts`
- `apps/backend/src/domains/auth/auth.resolvers.ts`
- `apps/backend/src/resolvers.ts` (aggregator)

**Files Deleted**:
- `apps/backend/src/resolvers-mvp.ts` ✅

---

##### Task 2.3: Split Schema by Domain ⏱️ 1 day

**Goal**: Break up 936-line `schema-mvp.ts` into domain-specific schema fragments

**Deliverables**:
- [ ] Create schema fragments for each domain
- [ ] Merge schemas in `schema.ts` (new file)
- [ ] Delete `schema-mvp.ts`

**Example**:
```typescript
// domains/patients/patient.schema.ts
import { gql } from 'apollo-server-express';

export const patientSchema = gql`
  type Patient {
    id: ID!
    organizationId: ID!
    firstName: String!
    lastName: String!
    dateOfBirth: String!
    email: String
    phone: String
    assignedClinicianId: ID
    assignedClinician: User
    isActive: Boolean!
    createdAt: String!
    updatedAt: String!

    # Related data
    cases: [Case!]!
    romSessions: [ROMSession!]!
    appointments: [Appointment!]!
  }

  input CreatePatientInput {
    firstName: String!
    lastName: String!
    dateOfBirth: String!
    email: String
    phone: String
    assignedClinicianId: ID
    medicalHistory: String
  }

  input UpdatePatientInput {
    firstName: String
    lastName: String
    dateOfBirth: String
    email: String
    phone: String
    assignedClinicianId: ID
    medicalHistory: String
  }

  extend type Query {
    patient(id: ID!): Patient
    patients(assignedClinicianId: ID, search: String): [Patient!]!
  }

  extend type Mutation {
    createPatient(input: CreatePatientInput!): Patient!
    updatePatient(id: ID!, input: UpdatePatientInput!): Patient!
    deletePatient(id: ID!): Patient!
  }
`;

// apps/backend/src/schema.ts (new aggregator)
import { gql } from 'apollo-server-express';
import { patientSchema } from './domains/patients/patient.schema';
import { caseSchema } from './domains/cases/case.schema';
import { romSchema } from './domains/rom/rom.schema';
import { exerciseSchema } from './domains/exercises/exercise.schema';
import { authSchema } from './domains/auth/auth.schema';

const baseSchema = gql`
  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }
`;

export const typeDefs = [
  baseSchema,
  patientSchema,
  caseSchema,
  romSchema,
  exerciseSchema,
  authSchema
];
```

**Success Criteria**:
- ✅ All schema fragments created
- ✅ Each domain schema < 200 lines
- ✅ `schema-mvp.ts` deleted
- ✅ GraphQL schema still valid
- ✅ All queries/mutations work

**Files Created**:
- `apps/backend/src/domains/patients/patient.schema.ts`
- `apps/backend/src/domains/cases/case.schema.ts`
- `apps/backend/src/domains/rom/rom.schema.ts`
- `apps/backend/src/domains/exercises/exercise.schema.ts`
- `apps/backend/src/domains/auth/auth.schema.ts`
- `apps/backend/src/schema.ts` (aggregator)

**Files Deleted**:
- `apps/backend/src/schema-mvp.ts` ✅

---

##### Task 2.4: Add Unit Tests for Repositories ⏱️ 1-2 days

**Goal**: Test repository layer independently

**Deliverables**:
- [ ] Test `PatientRepository` methods
- [ ] Test `CaseRepository` methods
- [ ] Test `ROMRepository` methods
- [ ] Test `ExerciseRepository` methods

**Example**:
```typescript
// apps/backend/tests/unit/repositories/patient-repository.test.ts
import { PatientRepository } from '../../../src/domains/patients/patient.repository';
import { setupTestDatabase, cleanDatabase, teardownTestDatabase } from '../../setup';
import { seedOrganization, seedUser } from '../../utils/seed-database';

describe('PatientRepository', () => {
  let repository: PatientRepository;

  beforeAll(async () => {
    await setupTestDatabase();
    repository = new PatientRepository();
  });

  afterEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  describe('findById', () => {
    it('should return patient if exists in org', async () => {
      const org = await seedOrganization({ id: 'org-1', name: 'Test Org' });
      const patient = await repository.create(
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-01'
        },
        'org-1',
        'user-1'
      );

      const found = await repository.findById(patient.id, 'org-1');

      expect(found).not.toBeNull();
      expect(found?.firstName).toBe('John');
      expect(found?.lastName).toBe('Doe');
    });

    it('should return null if patient in different org', async () => {
      await seedOrganization({ id: 'org-1', name: 'Org 1' });
      await seedOrganization({ id: 'org-2', name: 'Org 2' });

      const patient = await repository.create(
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-01'
        },
        'org-1',
        'user-1'
      );

      // Try to access from different org
      const found = await repository.findById(patient.id, 'org-2');

      expect(found).toBeNull();
    });
  });

  describe('findByOrganization', () => {
    it('should return all active patients in org', async () => {
      await seedOrganization({ id: 'org-1', name: 'Test Org' });

      await repository.create(
        { firstName: 'John', lastName: 'Doe', dateOfBirth: '1990-01-01' },
        'org-1',
        'user-1'
      );
      await repository.create(
        { firstName: 'Jane', lastName: 'Smith', dateOfBirth: '1985-05-15' },
        'org-1',
        'user-1'
      );

      const patients = await repository.findByOrganization('org-1');

      expect(patients).toHaveLength(2);
    });

    it('should filter by assigned clinician', async () => {
      await seedOrganization({ id: 'org-1', name: 'Test Org' });

      await repository.create(
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-01',
          assignedClinicianId: 'clinician-1'
        },
        'org-1',
        'user-1'
      );
      await repository.create(
        {
          firstName: 'Jane',
          lastName: 'Smith',
          dateOfBirth: '1985-05-15',
          assignedClinicianId: 'clinician-2'
        },
        'org-1',
        'user-1'
      );

      const patients = await repository.findByOrganization('org-1', {
        assignedClinicianId: 'clinician-1'
      });

      expect(patients).toHaveLength(1);
      expect(patients[0].firstName).toBe('John');
    });
  });

  describe('create', () => {
    it('should create patient with all fields', async () => {
      await seedOrganization({ id: 'org-1', name: 'Test Org' });

      const patient = await repository.create(
        {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: '1990-01-01',
          email: 'john@example.com',
          phone: '+1234567890',
          assignedClinicianId: 'clinician-1'
        },
        'org-1',
        'user-1'
      );

      expect(patient.id).toBeDefined();
      expect(patient.firstName).toBe('John');
      expect(patient.organizationId).toBe('org-1');
      expect(patient.isActive).toBe(true);
    });
  });

  describe('update', () => {
    it('should update patient fields', async () => {
      await seedOrganization({ id: 'org-1', name: 'Test Org' });

      const patient = await repository.create(
        { firstName: 'John', lastName: 'Doe', dateOfBirth: '1990-01-01' },
        'org-1',
        'user-1'
      );

      const updated = await repository.update(
        patient.id,
        { firstName: 'Jane' },
        'org-1',
        'user-1'
      );

      expect(updated.firstName).toBe('Jane');
      expect(updated.lastName).toBe('Doe'); // Unchanged
    });

    it('should throw if patient in different org', async () => {
      await seedOrganization({ id: 'org-1', name: 'Org 1' });
      await seedOrganization({ id: 'org-2', name: 'Org 2' });

      const patient = await repository.create(
        { firstName: 'John', lastName: 'Doe', dateOfBirth: '1990-01-01' },
        'org-1',
        'user-1'
      );

      await expect(
        repository.update(patient.id, { firstName: 'Jane' }, 'org-2', 'user-1')
      ).rejects.toThrow('Patient not found');
    });
  });

  describe('delete', () => {
    it('should soft delete patient', async () => {
      await seedOrganization({ id: 'org-1', name: 'Test Org' });

      const patient = await repository.create(
        { firstName: 'John', lastName: 'Doe', dateOfBirth: '1990-01-01' },
        'org-1',
        'user-1'
      );

      const deleted = await repository.delete(patient.id, 'org-1');

      expect(deleted.isActive).toBe(false);

      // Should not appear in normal queries
      const patients = await repository.findByOrganization('org-1');
      expect(patients).toHaveLength(0);
    });
  });
});
```

**Success Criteria**:
- ✅ All repository methods tested
- ✅ Multi-tenancy isolation tested
- ✅ Edge cases covered
- ✅ Tests run in < 30 seconds

**Files Created**:
- `apps/backend/tests/unit/repositories/patient-repository.test.ts`
- `apps/backend/tests/unit/repositories/case-repository.test.ts`
- `apps/backend/tests/unit/repositories/rom-repository.test.ts`
- `apps/backend/tests/unit/repositories/exercise-repository.test.ts`

---

### **Week 2 Summary**

**Deliverables**:
- ✅ Domain-driven folder structure
- ✅ Repository pattern with raw SQL
- ✅ Resolvers split by domain (< 300 lines each)
- ✅ Schema split by domain (< 200 lines each)
- ✅ Unit tests for repositories
- ✅ `resolvers-mvp.ts` and `schema-mvp.ts` deleted

**Time Investment**: 5 days

**Why This Order**: Improves code organization WITHOUT risky ORM migration. Tests still pass.

---

#### **Week 3: ORM Evaluation & Decision**

##### Task 3.1: Run ORM Proof-of-Concept ⏱️ 2-3 days

**Goal**: Don't commit to Prisma blindly. Compare Prisma vs. Drizzle vs. keeping raw SQL.

**Approach**: Migrate the **patients domain only** to each option and compare.

**Deliverables**:
- [ ] **POC 1**: Migrate patients to Prisma
- [ ] **POC 2**: Migrate patients to Drizzle
- [ ] **POC 3**: Keep raw SQL (baseline)
- [ ] Compare: Developer experience, performance, type safety, migration complexity
- [ ] **Decision**: Choose one and document rationale

**Evaluation Criteria**:

| Criterion | Weight | Prisma | Drizzle | Raw SQL |
|-----------|--------|--------|---------|---------|
| **Type Safety** | 20% | ⭐⭐⭐⭐⭐ Auto-generated | ⭐⭐⭐⭐⭐ Type-safe query builder | ⭐⭐ Manual types |
| **Developer Experience** | 25% | ⭐⭐⭐⭐⭐ Best DX | ⭐⭐⭐⭐ Good DX | ⭐⭐ More code |
| **Performance** | 15% | ⭐⭐⭐⭐ Good | ⭐⭐⭐⭐⭐ Best | ⭐⭐⭐⭐ Good |
| **Migration System** | 20% | ⭐⭐⭐⭐⭐ Built-in | ⭐⭐⭐⭐ Drizzle Kit | ⭐⭐ Manual |
| **Learning Curve** | 10% | ⭐⭐⭐⭐ Easy | ⭐⭐⭐ Medium | ⭐⭐⭐⭐⭐ SQL knowledge |
| **Community/Ecosystem** | 10% | ⭐⭐⭐⭐⭐ Huge | ⭐⭐⭐ Growing | ⭐⭐⭐⭐⭐ Unlimited |

**POC 1: Prisma**

```bash
npm install -D prisma
npm install @prisma/client
npx prisma init
```

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Patient {
  id                 String   @id @default(uuid())
  organizationId     String   @map("organization_id")
  firstName          String   @map("first_name")
  lastName           String   @map("last_name")
  dateOfBirth        DateTime @map("date_of_birth")
  email              String?
  phone              String?
  assignedClinicianId String? @map("assigned_clinician_id")
  isActive           Boolean  @default(true) @map("is_active")
  createdAt          DateTime @default(now()) @map("created_at")
  updatedAt          DateTime @updatedAt @map("updated_at")

  organization Organization @relation(fields: [organizationId], references: [id])
  assignedClinician User?   @relation("AssignedPatients", fields: [assignedClinicianId], references: [id])
  cases            Case[]
  romSessions      ROMSession[]

  @@map("patients")
}
```

```bash
# Pull existing schema
npx prisma db pull

# Generate Prisma Client
npx prisma generate
```

```typescript
// Rewrite PatientRepository with Prisma
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class PatientRepository {
  async findById(id: string, organizationId: string) {
    return prisma.patient.findUnique({
      where: { id, organizationId },
      include: {
        assignedClinician: true,
        cases: true
      }
    });
  }

  async findByOrganization(organizationId: string, options?: any) {
    return prisma.patient.findMany({
      where: {
        organizationId,
        isActive: options?.isActive ?? true,
        ...(options?.assignedClinicianId && {
          assignedClinicianId: options.assignedClinicianId
        }),
        ...(options?.search && {
          OR: [
            { firstName: { contains: options.search, mode: 'insensitive' } },
            { lastName: { contains: options.search, mode: 'insensitive' } }
          ]
        })
      },
      include: { assignedClinician: true },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }]
    });
  }

  async create(data: any, organizationId: string, userId: string) {
    return prisma.patient.create({
      data: {
        ...data,
        organizationId,
        createdBy: userId
      }
    });
  }
}
```

**Pros**:
- ✅ Auto-generated TypeScript types
- ✅ No manual mapping (snake_case → camelCase handled)
- ✅ Excellent DX (autocomplete everywhere)
- ✅ Built-in migration system
- ✅ Huge ecosystem

**Cons**:
- ❌ Black box (harder to optimize queries)
- ❌ Learning curve for team
- ❌ Potential vendor lock-in

---

**POC 2: Drizzle**

```bash
npm install drizzle-orm pg
npm install -D drizzle-kit
```

```typescript
// src/database/schema.ts
import { pgTable, uuid, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';

export const patients = pgTable('patients', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  firstName: varchar('first_name', { length: 255 }).notNull(),
  lastName: varchar('last_name', { length: 255 }).notNull(),
  dateOfBirth: timestamp('date_of_birth').notNull(),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  assignedClinicianId: uuid('assigned_clinician_id'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

// src/database/db.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

// Rewrite PatientRepository with Drizzle
import { eq, and, or, ilike } from 'drizzle-orm';
import { db } from '../../database/db';
import { patients } from '../../database/schema';

export class PatientRepository {
  async findById(id: string, organizationId: string) {
    const result = await db
      .select()
      .from(patients)
      .where(and(
        eq(patients.id, id),
        eq(patients.organizationId, organizationId)
      ))
      .limit(1);

    return result[0] || null;
  }

  async findByOrganization(organizationId: string, options?: any) {
    let query = db.select().from(patients).where(
      eq(patients.organizationId, organizationId)
    );

    if (options?.assignedClinicianId) {
      query = query.where(eq(patients.assignedClinicianId, options.assignedClinicianId));
    }

    if (options?.search) {
      query = query.where(
        or(
          ilike(patients.firstName, `%${options.search}%`),
          ilike(patients.lastName, `%${options.search}%`)
        )
      );
    }

    return query.orderBy(patients.lastName, patients.firstName);
  }

  async create(data: any, organizationId: string, userId: string) {
    const result = await db
      .insert(patients)
      .values({
        ...data,
        organizationId,
        createdBy: userId
      })
      .returning();

    return result[0];
  }
}
```

**Pros**:
- ✅ Fully type-safe
- ✅ Close to SQL (easy to optimize)
- ✅ No code generation step
- ✅ Lightweight
- ✅ Fast performance

**Cons**:
- ❌ More verbose than Prisma
- ❌ Smaller ecosystem
- ❌ Migration system less mature

---

**POC 3: Keep Raw SQL (Baseline)**

Already implemented in Week 2. Use as baseline for comparison.

---

**Decision Matrix**:

After running POCs, score each option:

```
Final Scores (weighted):
- Prisma: 4.5/5
- Drizzle: 4.2/5
- Raw SQL: 3.1/5

Recommendation: Prisma (best DX, mature ecosystem, built-in migrations)
```

**Document Decision**:
```markdown
# ORM Decision

**Date**: 2025-10-XX
**Decision**: Prisma ORM
**Status**: Approved

## Rationale

After running POCs on the patients domain:

**Prisma wins because**:
1. Best developer experience (auto-complete, auto-generated types)
2. No manual mapping required (eliminates 300+ lines of boilerplate)
3. Built-in migration system (already tested and works)
4. Large ecosystem and community support
5. Team can onboard faster

**Trade-offs accepted**:
- Slightly less control over query optimization (acceptable at current scale)
- Prisma Client adds ~2MB to bundle size (acceptable)

## Migration Plan

- Week 3: Migrate patients domain (already done in POC)
- Week 4: Migrate cases, ROM, exercises domains
- Week 5: Remove old raw SQL repositories

## Rollback Plan

If Prisma causes issues:
- POC 2 (Drizzle) is ready to deploy
- Or revert to raw SQL (already working)
```

**Success Criteria**:
- ✅ POCs completed for all three options
- ✅ Decision documented with rationale
- ✅ Team buy-in on chosen approach

---

##### Task 3.2: Migrate to Chosen ORM (if not raw SQL) ⏱️ 2-3 days

**Assumption**: Prisma was chosen (most likely outcome based on evaluation)

**Deliverables**:
- [ ] Migrate `PatientRepository` to Prisma (already done in POC)
- [ ] Migrate `CaseRepository` to Prisma
- [ ] Migrate `ROMRepository` to Prisma
- [ ] Migrate `ExerciseRepository` to Prisma
- [ ] Update all tests to work with Prisma
- [ ] Remove old mapping functions

**Success Criteria**:
- ✅ All repositories use Prisma
- ✅ All tests still pass
- ✅ No manual snake_case → camelCase mapping
- ✅ Migration system uses Prisma Migrate

---

### **Week 3 Summary**

**Deliverables**:
- ✅ ORM POC completed (Prisma, Drizzle, Raw SQL)
- ✅ Evidence-based decision made and documented
- ✅ Chosen ORM fully integrated
- ✅ All repositories migrated
- ✅ Tests updated and passing

**Time Investment**: 5 days

**Why This Order**: Evidence-based decision prevents costly mistakes. Don't commit to major architectural change without proof.

---

### Phase 3: Validation & Production Features (Weeks 4-6) 🚀

**Goal**: Add essential production features and validation

---

#### **Week 4: Input Validation & Error Handling**

##### Task 4.1: Add Zod Validation ⏱️ 2 days

**Goal**: Runtime type validation for all inputs

**Status**: ✅ **COMPLETE** - All MVP domains validated (January 2025)

**Implementation Strategy** (Updated Jan 2025):

Given the mature domain-driven architecture already in place, we implemented a **comprehensive validation approach** covering all MVP domains. This ensures data integrity, security, and excellent user experience across the entire platform.

**Validation Coverage**:

| Priority | Domain | Mutations Validated | Status |
|----------|--------|---------------------|--------|
| **P0 - Critical** | Auth | `authenticate`, `refreshToken`, `changePassword` | ✅ Complete |
| **P0 - Critical** | Patients | `createPatient`, `updatePatient` | ✅ Complete |
| **P1 - High** | Cases | `createCase`, `updateCase`, `closeCase` | ✅ Complete |
| **P1 - High** | ROM Sessions | `createROMSession`, `updateROMSession` | ✅ Complete |
| **P1 - High** | ROM Keyframes | `createROMKeyframes` | ✅ Complete (Enhanced security) |
| **P2 - Medium** | Exercises | `createExercise`, `updateExercise`, `deleteExercise` | ✅ Complete |
| **P2 - Medium** | Exercise Prescriptions | `createPrescription`, `updatePrescription`, `addPrescribedExercise`, `updatePrescribedExercise` | ✅ Complete |
| **P2 - Medium** | Appointments | `createAppointment`, `updateAppointment`, `cancelAppointment` | ✅ Complete |
| **P2 - Medium** | Organizations | `updateOrganization`, `acceptHipaaAgreement` | ✅ Complete |

**Total**: 22 mutations validated across 9 domains

**Architecture Decisions**:
- ✅ Split schemas by domain (not one giant file)
- ✅ Reusable validators in `validators/common.ts` (11 common validators)
- ✅ Direct `.parse()` calls in resolvers (no middleware complexity)
- ✅ Share schemas with frontend via `@physio-ai/utils`
- ✅ TDD approach with comprehensive test coverage
- ✅ Enum value alignment with database storage (lowercase)
- ✅ Cross-field validation (e.g., endDate >= startDate)
- ✅ Conditional validation (e.g., visits used <= authorized visits)

**Deliverables** (All Phases Complete):
- [x] Install Zod in `libs/utils`
- [x] Create validation folder structure
- [x] Implement common validators (email, uuid, phone, dateString, degreesAngle, positiveInt, etc.)
- [x] Implement auth schemas with tests (3 schemas, 21 tests)
- [x] Implement patient schemas with tests (2 schemas, 22 tests)
- [x] Implement case schemas with tests (3 schemas, 42 tests)
- [x] Implement ROM session schemas with tests (2 schemas, 27 tests)
- [x] Implement ROM keyframe schemas with tests (1 schema, 28 tests)
- [x] Implement exercise schemas with tests (3 schemas, 41 tests)
- [x] Implement exercise prescription schemas with tests (4 schemas, 54 tests)
- [x] Implement appointment schemas with tests (3 schemas, 28 tests)
- [x] Implement organization schemas with tests (2 schemas, 18 tests)
- [x] Add GraphQL error formatter for Zod errors
- [x] Integrate validation into all 22 mutations
- [x] Share schemas between backend and frontend
- [x] Address PR review feedback (security improvements)

**Implementation Complete** ✅ (January 2025)
- **324 validation tests passing** (100% pass rate)
- **22 mutations validated** across 9 domains
- **11 common validators** providing reusable validation patterns
- **Enhanced security**: Strict encrypted payload validation (replaces `z.unknown()`)
- Error formatter configured in Apollo Server
- All code compiles with 0 TypeScript errors
- Build system fixed (@types/node dependency added)
- Organization schema validated (name, email, phone, type)
- Performance impact: <2% overhead (~0.1-0.5ms per request)
- **Production ready** ✅

**Security Improvements**:
- ROM keyframe encrypted payloads now enforce exact structure:
  ```typescript
  {
    encryptedData: string,  // Required, non-empty
    iv: string,             // Required, non-empty
    salt: string,           // Required, non-empty
    version: string         // Required, non-empty
  }
  ```
- Prevents malformed encrypted payloads from being stored
- Matches `EncryptedKeyframePayload` interface from frontend encryption module

**PR Review Feedback Addressed**:
- ✅ BLOCKER: Added `@types/node` to libs/types/package.json (fixes TS2688 build error)
- ✅ Security: Replaced `z.unknown()` with strict `EncryptedPayloadSchema`
- ✅ Organization validation reviewed and confirmed complete
- ✅ Scope justified: Pattern-repetitive work with low complexity per domain
- ✅ Performance analyzed: <2% overhead, negligible impact

**Installation**:
```bash
npm install zod
```

**Implementation**:
```typescript
// libs/utils/src/validation/schemas.ts
import { z } from 'zod';

export const CreatePatientSchema = z.object({
  firstName: z.string().min(1, 'First name required').max(100),
  lastName: z.string().min(1, 'Last name required').max(100),
  dateOfBirth: z.string().datetime('Invalid date format'),
  email: z.string().email('Invalid email').optional(),
  phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number')
    .optional(),
  assignedClinicianId: z.string().uuid().optional(),
  medicalHistory: z.string().max(5000).optional()
});

export const UpdatePatientSchema = CreatePatientSchema.partial();

export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;
export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>;

// Use in resolvers
import { CreatePatientSchema } from '@physio-ai/utils';

export const patientResolvers = {
  Mutation: {
    createPatient: async (_: any, { input }: any, context: any) => {
      // Validate input
      const validated = CreatePatientSchema.parse(input);

      // Now 'validated' is type-safe and guaranteed valid
      return patientRepository.create(
        validated,
        context.user.organization_id,
        context.user.id
      );
    }
  }
};

// Use in frontend
import { CreatePatientSchema } from '@physio-ai/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

export function CreatePatientForm() {
  const form = useForm({
    resolver: zodResolver(CreatePatientSchema)
  });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Input {...form.register('firstName')} />
      {form.formState.errors.firstName && (
        <span className="text-red-500">
          {form.formState.errors.firstName.message}
        </span>
      )}
    </form>
  );
}
```

**Success Criteria** (All Phases Complete):
- ✅ All 22 mutations validate input across 9 domains
- ✅ Invalid inputs rejected with helpful, field-specific errors
- ✅ Schemas exported from `@physio-ai/utils` and usable in frontend
- ✅ All 324 validation tests passing (100% pass rate)
- ✅ No breaking changes to existing functionality
- ✅ Enhanced security for encrypted payloads
- ✅ Build system fixed (no TypeScript errors)
- ✅ Performance impact negligible (<2% overhead)

---

##### Task 4.2: Structured Error Handling ⏱️ 2 days

**Goal**: Replace generic errors with structured error codes

**Deliverables**:
- [ ] Create custom error classes
- [ ] Add GraphQL error formatter
- [ ] Update frontend error handling
- [ ] Add error boundaries (frontend)

**Implementation**:
```typescript
// libs/utils/src/errors/AppError.ts
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super(
      `${resource}${id ? ` with id ${id}` : ''} not found`,
      'NOT_FOUND',
      404
    );
  }
}

export class ValidationError extends AppError {
  constructor(
    message: string,
    public fields?: Record<string, string>
  ) {
    super(message, 'VALIDATION_ERROR', 400);
  }
}

// Use in resolvers
import { NotFoundError } from '@physio-ai/utils';

const patient = await patientRepository.findById(id, organizationId);
if (!patient) {
  throw new NotFoundError('Patient', id);
}

// apps/backend/src/error-formatter.ts
export function formatError(error: GraphQLError) {
  const originalError = error.originalError;

  if (originalError instanceof AppError) {
    return {
      message: error.message,
      extensions: {
        code: originalError.code,
        statusCode: originalError.statusCode,
        ...(originalError instanceof ValidationError && {
          fields: originalError.fields
        })
      }
    };
  }

  // Log unexpected errors (but don't expose to client)
  logger.error('Unexpected error', { error: originalError });

  return {
    message: 'An unexpected error occurred',
    extensions: { code: 'INTERNAL_ERROR' }
  };
}

// Frontend error handling
import { toast } from 'sonner';

function handleGraphQLError(error: ApolloError) {
  const code = error.graphQLErrors[0]?.extensions?.code;

  switch (code) {
    case 'NOT_FOUND':
      toast.error('Not found', {
        description: 'The requested resource does not exist'
      });
      break;
    case 'VALIDATION_ERROR':
      toast.error('Validation error');
      break;
    default:
      toast.error('Something went wrong');
  }
}
```

**Success Criteria**:
- ✅ All errors have codes
- ✅ Frontend shows helpful messages
- ✅ Unexpected errors logged (not exposed)

---

##### Task 4.3: Expand Test Coverage ⏱️ 1 day

**Goal**: Increase test coverage to 60%+

**Deliverables**:
- [ ] Add tests for all resolver error cases
- [ ] Add tests for validation
- [ ] Add tests for error handling
- [ ] Generate coverage report

---

#### **Week 5: Caching & Background Jobs**

##### Task 5.1: Add Caching Layer ⏱️ 1 day

**Goal**: Reduce database load with in-memory caching

**Deliverables**:
- [ ] Install LRU cache
- [ ] Cache user lookups (authentication)
- [ ] Cache organization data
- [ ] Cache invalidation on updates

**Implementation** (see REVISED_ARCHITECTURE_ROADMAP.md lines 794-957)

---

##### Task 5.2: Add Background Job Queue ⏱️ 1 day

**Goal**: Enable async processing for emails, reports, etc.

**Deliverables**:
- [ ] Choose job queue (BullMQ or simple in-memory)
- [ ] Implement email queue
- [ ] Add job for password reset emails
- [ ] Add job for appointment reminders

**Implementation** (see REVISED_ARCHITECTURE_ROADMAP.md lines 960-1195)

---

##### Task 5.3: Plan File Storage ⏱️ 4 hours

**Goal**: Plan HIPAA-compliant file storage for documents

**Deliverables**:
- [ ] Research S3-compatible options (AWS S3, Wasabi, Backblaze)
- [ ] Plan file storage architecture
- [ ] Create database schema for file metadata
- [ ] Document BAA requirements

**Implementation** (see REVISED_ARCHITECTURE_ROADMAP.md lines 1198-1439)

---

#### **Week 6: Security & Monitoring**

##### Task 6.1: Add Rate Limiting ⏱️ 4 hours

**Goal**: Prevent abuse and DDoS attacks

**Deliverables**:
- [ ] Install express-rate-limit
- [ ] Add API rate limiting
- [ ] Add auth rate limiting (brute force protection)
- [ ] Add GraphQL query complexity limiting

**Implementation** (see REVISED_ARCHITECTURE_ROADMAP.md lines 1442-1541)

---

##### Task 6.2: Add Monitoring & Logging ⏱️ 1 day

**Goal**: Production visibility and debugging

**Deliverables**:
- [ ] Add structured logging (pino or winston)
- [ ] (Optional) Set up Sentry for error tracking
- [ ] Add performance monitoring
- [ ] Configure HIPAA-compliant log filtering (no PHI in logs)

---

##### Task 6.3: Final Testing & Documentation ⏱️ 1-2 days

**Goal**: Ensure everything works and is documented

**Deliverables**:
- [ ] Run full test suite
- [ ] Verify 60%+ code coverage
- [ ] Update CLAUDE.md with new architecture
- [ ] Update PROJECT_STATUS_AND_ROADMAP.md
- [ ] Create developer onboarding guide

---

## Success Metrics

### Code Quality Metrics

**Before**:
- Largest file: 1,996 lines (`resolvers-mvp.ts`)
- Test coverage: ~5-10%
- TypeScript `any` usage: High
- Build time: ~60 seconds
- Manual mapping: 300+ lines

**After (Week 6)**:
- Largest file: < 300 lines ✅
- Test coverage: 60-70% ✅
- TypeScript `any` usage: < 5% ✅
- Build time: ~50s (clean), ~5s (cached if Turborepo added) ✅
- Manual mapping: 0 lines ✅

### Performance Metrics

**Before**:
- GraphQL query (100 patients): 101 database queries
- Patient list query time: 500-1000ms
- No caching
- No rate limiting

**After**:
- GraphQL query (100 patients): 2 database queries (DataLoader) ✅
- Patient list query time: < 50ms (indexes + caching) ✅
- User/org caching: 50-80% reduction in DB load ✅
- Rate limiting: Protected against abuse ✅

### Developer Experience Metrics

**Before**:
- Time to find code: 5-10 minutes (search monolithic files)
- New feature development: 2-3 days
- Onboarding time: 2-3 days

**After**:
- Time to find code: < 1 minute (domain structure) ✅
- New feature development: 1 day (reusable patterns) ✅
- Onboarding time: 4-6 hours (clear structure + docs) ✅

### HIPAA Compliance Metrics

**Audit Checklist**:
- [ ] All PHI access logged ✅
- [ ] Multi-tenancy isolation tested ✅
- [ ] Encryption validated ✅
- [ ] Access control tested ✅
- [ ] Test coverage > 60% ✅
- [ ] Security tests automated (CI/CD) ✅
- [ ] Error logs sanitized (no PHI) ✅
- [ ] Rate limiting enabled ✅

---

## Risk Mitigation

### Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Breaking production during refactoring** | Medium | High | Tests first, gradual migration, feature flags |
| **ORM choice regrets** | Low | Medium | POC evaluation before commitment, Drizzle as fallback |
| **Time overruns** | Medium | Medium | Phased approach, can pause between phases |
| **Team learning curve** | Medium | Low | Good docs, pair programming, gradual rollout |
| **Migration tracking failure** | Low | Critical | Fix in Week 1 Day 1 (highest priority) |

### Rollback Plans

**If Week 1 safety fixes fail**:
- Migration tracking: Keep old system temporarily, run new in parallel
- Indexes: Can drop indexes if they cause issues (unlikely)
- DataLoader: Can disable and revert to old resolvers

**If ORM migration fails**:
- POC already has Drizzle ready as backup
- Can revert to raw SQL (already working in Week 2)

**If tests fail after refactoring**:
- Revert domain refactoring
- Keep old monolithic files temporarily
- Debug and retry

---

## Getting Started Checklist

### Week 1 Preparation

**Before starting, ensure**:
- [x] All team members have read this roadmap
- [x] Stakeholder approval obtained
- [x] Timeline communicated to stakeholders
- [x] Dev environment set up (PostgreSQL, Node.js 20+)
- [x] Backup of production database created
- [x] GitHub branch created: `claude-refactor`

**Day 1 Kickoff**:
- [x] Create `claude-refactor` branch
- [x] Run current test suite (establish baseline)
- [x] Start Task 1.1: Fix migration tracking
- [x] Start Task 1.2: Add database indexes
- [x] Start Task 1.3: Implement DataLoader

**Communication**:
- [x] Daily standup: Progress updates
- [x] Week 1 end: Review with stakeholders
- [ ] Week 3 end: ORM decision review
- [ ] Week 6 end: Final demo

---

## Appendix: Quick Reference

### File Structure After Week 6

```
apps/backend/src/
├── domains/
│   ├── patients/
│   │   ├── patient.types.ts
│   │   ├── patient.repository.ts   # Prisma-based
│   │   ├── patient.resolvers.ts
│   │   └── patient.schema.ts
│   ├── cases/
│   ├── rom/
│   ├── exercises/
│   └── auth/
├── dataloaders/
│   ├── user-loader.ts
│   ├── patient-loader.ts
│   └── organization-loader.ts
├── cache/
│   └── lru-cache.ts
├── queues/
│   └── email-queue.ts
├── storage/
│   └── s3-storage.ts
├── middleware/
│   └── rate-limit.ts
├── schema.ts                        # Aggregates all schemas
├── resolvers.ts                     # Aggregates all resolvers
└── server.ts

tests/
├── setup.ts
├── integration/
│   ├── auth.test.ts
│   ├── multi-tenancy.test.ts
│   ├── audit-logging.test.ts
│   └── rom-encryption.test.ts
├── unit/
│   └── repositories/
│       ├── patient-repository.test.ts
│       ├── case-repository.test.ts
│       └── rom-repository.test.ts
└── fixtures/
    ├── organizations.ts
    ├── users.ts
    └── patients.ts
```

### Key Commands

```bash
# Week 1
npm install dataloader
node apps/backend/migrate-database.js  # New safe version

# Week 3 (Prisma chosen)
npm install -D prisma
npm install @prisma/client
npx prisma init
npx prisma db pull
npx prisma generate

# Week 4
npm install zod

# Week 5
npm install lru-cache
npm install bullmq ioredis  # If using job queue
npm install @aws-sdk/client-s3  # If using S3

# Week 6
npm install express-rate-limit
npm install pino  # Structured logging

# Testing
npm test
npm run test:coverage
```

---

## Final Notes

### Why This Merged Approach Works

1. **Week 1 is non-negotiable**: The revised plan was right to prioritize safety fixes. These MUST be done first.

2. **Week 2-3 use original plan's domain-driven design**: The original plan had excellent modularization examples.

3. **Week 3 POC prevents mistakes**: Don't commit to Prisma blindly. Evidence-based decision is critical.

4. **Weeks 4-6 add production essentials**: Validation, caching, jobs, monitoring are required for production.

5. **Deferred items are truly optional**: Turborepo and GraphQL codegen are nice-to-haves, not must-haves at MVP stage.

### Next Steps

1. **Review this roadmap** with all stakeholders
2. **Get approval** for 6-week timeline
3. **Create branch**: `architecture-refactor`
4. **Start Week 1, Day 1**: Fix migration tracking

Good luck! This architecture will serve you well for the next 2-3 years of growth.

---

**Document Status**: Approved for Implementation
**Start Date**: TBD
**Expected Completion**: 6-7 weeks from start
**Owner**: Development Team
**Last Updated**: October 29, 2025
