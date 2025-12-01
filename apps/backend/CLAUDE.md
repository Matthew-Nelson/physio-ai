# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **backend application** (`apps/backend/`).

## Working Directory Context

**Current Application:** GraphQL API Backend (Node.js + Express + Apollo Server + PostgreSQL)

**Architecture:** Domain-Driven Design with modular resolvers and repositories

**Important:** This CLAUDE.md assumes you are working from `/apps/backend/`. Commands are relative to this directory unless otherwise specified.

## Quick Start Commands

```bash
# Development (from this directory)
npm run dev              # Start with nodemon auto-reload on http://localhost:4000/graphql

# Building (from this directory)
npm run build            # Compile TypeScript to dist/

# Testing (from this directory)
npm test                 # Run Jest tests
npm test -- --watch      # Run tests in watch mode

# Database (from this directory)
node migrate-database.js # Run all migrations manually

# From monorepo root (if needed)
npm run dev:backend      # Start backend dev server
npm run build:backend    # Build libs + backend
```

## Application Architecture

### Domain-Driven Design (Phase 2 Architecture)

The backend uses a **modular domain-driven architecture** where each clinical or business domain is self-contained with its own schema, resolvers, repository, and tests.

```
apps/backend/
├── src/
│   ├── main.ts                          # Apollo Server entry point (HTTP server setup)
│   ├── schema.ts                        # Merges schemas from all domains (87 lines)
│   ├── resolvers.ts                     # Merges resolvers from all domains (114 lines)
│   ├── auth.ts                          # Auth middleware & GraphQL context setup
│   ├── error-formatter.ts               # GraphQL error formatting (Zod validation)
│   ├── database/
│   │   ├── db.ts                        # PostgreSQL connection pool
│   │   ├── auth-repositories.ts         # User/session/audit repositories
│   │   ├── context-middleware.ts        # Organization context & RLS
│   │   └── hipaa-security-services.ts   # AES-256 encryption services
│   ├── domains/                         # 🔥 Domain modules (15 domains)
│   │   ├── shared/                      # Base classes & utilities
│   │   │   ├── base-repository.ts       # Abstract repository with CRUD
│   │   │   ├── field-resolver-helpers.ts # DataLoader integration
│   │   │   ├── organization-guard.ts    # Auth utilities
│   │   │   ├── audit-logger.ts          # HIPAA audit logging
│   │   │   └── errors.ts                # Custom error classes
│   │   ├── organizations/
│   │   ├── auth/
│   │   ├── audit/
│   │   ├── patients/
│   │   ├── encounters/
│   │   ├── appointments/
│   │   ├── cases/
│   │   ├── locations/
│   │   ├── exercises/
│   │   ├── exercise-prescriptions/
│   │   ├── medications/
│   │   ├── allergy-intolerances/
│   │   ├── rom-sessions/              # TEMP DISABLED (Migration 006)
│   │   └── rom-keyframes/             # TEMP DISABLED (Migration 006)
├── migrations/
│   ├── 001_uscdi_v3_complete_baseline.sql  # Complete USCDI v3 baseline (46 tables)
│   └── archive/                             # Archived migrations (001-017)
├── dist/                                 # Compiled output (gitignored)
├── package.json
├── tsconfig.json                         # Root TypeScript config
├── tsconfig.app.json                     # App build config
├── jest.config.ts
├── nodemon.json
├── migrate-database.js                   # Migration runner
├── render-build.sh                       # Render deployment build
└── render-start.sh                       # Render deployment start
```

### Tech Stack

- **Node.js + Express**: HTTP server
- **Apollo Server v4**: GraphQL API
- **PostgreSQL + pg**: Database (connection pool with 20 max connections)
- **JWT (jsonwebtoken)**: Authentication
- **bcryptjs**: Password hashing
- **TypeScript**: Type safety
- **Jest + ts-jest**: Testing
- **Nodemon + tsx**: Development auto-reload

### Key Dependencies from Shared Libraries

- `@physio-ai/auth`: HIPAA-compliant auth service, MFA, RBAC
- `@physio-ai/types`: Shared TypeScript types
- `@physio-ai/utils`: Utility functions + Zod validation schemas

## Domain Architecture (Phase 2)

### Domain Structure Pattern

Each domain follows a **consistent 5-file pattern**:

```
domains/[domain-name]/
├── index.ts                       # Exports schema + resolvers
├── [domain].types.ts              # TypeScript types (Entity + DB row types)
├── [domain].schema.ts             # GraphQL type definitions
├── [domain].repository.ts         # Data access layer (extends BaseRepository)
├── [domain].resolvers.ts          # GraphQL resolvers with auth guards
└── __tests__/
    └── [domain].repository.test.ts # Comprehensive tests
```

**Example: Patients Domain**

```
domains/patients/
├── index.ts                       # exports { patientSchema, patientResolvers }
├── patient.types.ts               # Patient, DbPatient, CreatePatientInput, etc.
├── patient.schema.ts              # GraphQL Patient type + queries/mutations
├── patient.repository.ts          # PatientRepository extends BaseRepository
├── patient.resolvers.ts           # Query + Mutation + Field resolvers
└── __tests__/
    └── patient.repository.test.ts # Repository integration tests
```

### Current Domains (15 total)

**Foundation Domains:**
- **organizations/** - Multi-tenant organization management
- **auth/** - Authentication and session management
- **audit/** - HIPAA audit logging

**Clinical Domains:**
- **patients/** - Patient demographics with full USCDI fields
- **encounters/** - Clinical visits/encounters (FHIR Encounter resource)
- **appointments/** - Scheduling and appointment tracking
- **cases/** - Episodes of care with insurance tracking
- **locations/** - Facility information
- **medications/** - Current medication list with RxNorm codes
- **allergy-intolerances/** - Patient allergies with criticality/reactions
- **exercises/** - Exercise library
- **exercise-prescriptions/** - Treatment plans and compliance

**ROM Domains (TEMP DISABLED - Migration 006):**
- **rom-sessions/** - ROM analysis sessions (refactored to observations in Week 11)
- **rom-keyframes/** - ROM keyframe data (refactored to media_attachments in Week 11)

**Note:** ROM domains temporarily disabled during FHIR baseline migration. Will be re-enabled in Week 11 as observations + media_attachments.

### Schema Organization (schema.ts)

**Pattern:** Modular composition (87 lines total)

```typescript
// src/schema.ts
import { organizationSchema } from './domains/organizations';
import { appointmentSchema } from './domains/appointments';
import { patientSchema } from './domains/patients';
// ... 9 more domain imports

const baseSchema = `#graphql
  type User {
    id: ID!
    email: String!
    # ... fields
  }

  enum UserRole {
    CLINICIAN
    CLINIC_ADMIN
    PATIENT
  }

  type Query { _empty: String }
  type Mutation { _empty: String }
`;

export const typeDefs = [
  baseSchema,
  organizationSchema,
  patientSchema,
  // ... all domain schemas
];
```

**Key Point:** `schema.ts` imports and merges schemas from all domains. Each domain defines its own types, queries, and mutations via GraphQL `extend type` syntax.

### Resolver Organization (resolvers.ts)

**Pattern:** Modular composition (114 lines total)

```typescript
// src/resolvers.ts
import { organizationResolvers } from './domains/organizations';
import { patientResolvers } from './domains/patients';
// ... 9 more domain imports
import { FieldResolvers } from './domains/shared/field-resolver-helpers';

const baseResolvers = {
  User: {
    organization: FieldResolvers.organization('organizationId'),
  },
};

export const resolvers = {
  // Type resolvers (field resolvers for relationships)
  User: { ...baseResolvers.User },
  Patient: { ...patientResolvers.Patient },
  Encounter: { ...encounterResolvers.Encounter },
  // ... more type resolvers

  // Query resolvers (merged from all domains)
  Query: {
    ...organizationResolvers.Query,
    ...patientResolvers.Query,
    // ... all domain queries
  },

  // Mutation resolvers (merged from all domains)
  Mutation: {
    ...organizationResolvers.Mutation,
    ...patientResolvers.Mutation,
    // ... all domain mutations
  },
};
```

**Key Point:** `resolvers.ts` merges resolvers from all domains. Each domain exports `Query`, `Mutation`, and type-specific field resolvers.

## Domain Implementation Patterns

### 1. Repository Layer (BaseRepository Pattern)

**Location:** `src/domains/shared/base-repository.ts`

**Pattern:** All repositories extend `BaseRepository<T, TDb>`

```typescript
// Example: PatientRepository
import { BaseRepository } from '../shared/base-repository';
import { Patient, DbPatient } from './patient.types';

export class PatientRepository extends BaseRepository<Patient, DbPatient> {
  protected tableName = 'patients';

  // Map DB row (snake_case) to domain entity (camelCase)
  protected mapToEntity(row: DbPatient): Patient {
    return {
      id: row.id,
      organizationId: row.organization_id,
      firstName: row.first_name,
      lastName: row.last_name,
      dateOfBirth: row.date_of_birth?.toISOString(),
      // ... more mappings
    };
  }

  // Custom query methods
  async findByAssignedClinician(
    clinicianId: string,
    organizationId: string
  ): Promise<Patient[]> {
    const result = await this.queryByOrganization(
      'SELECT * FROM patients WHERE assigned_clinician_id = $1',
      [clinicianId],
      organizationId
    );
    return result.rows.map(this.mapToEntity);
  }
}
```

**BaseRepository provides:**
- `findById(id, organizationId)` - Find single entity with org check
- `findByOrganization(organizationId, options)` - List all entities for org
- `create(data, organizationId)` - Create new entity
- `update(id, updates, organizationId)` - Update entity
- `delete(id, organizationId)` - Soft or hard delete
- `queryByOrganization(sql, params, organizationId)` - Custom queries with org filtering
- Automatic multi-tenancy enforcement
- Automatic entity mapping (DB → domain)

### 2. Field Resolvers (DataLoader Pattern)

**Location:** `src/domains/shared/field-resolver-helpers.ts`

**Pattern:** Generic field resolvers with DataLoader batching

```typescript
// In patient.resolvers.ts
import { FieldResolvers } from '../shared/field-resolver-helpers';

export const patientResolvers = {
  Patient: {
    // Resolve organization relationship (uses DataLoader)
    organization: FieldResolvers.organization(),

    // Resolve assigned clinician (uses DataLoader)
    assignedClinician: FieldResolvers.user('assignedClinicianId'),

    // Resolve user account for patient portal (uses DataLoader)
    user: FieldResolvers.user('userId'),

    // Custom field resolver (no batching)
    activeCases: async (parent, _args, context) => {
      return await caseRepository.findActiveByPatient(
        parent.id,
        context.user.organization_id
      );
    },
  },
};
```

**FieldResolvers provides:**
- `FieldResolvers.organization(fieldName?)` - Resolve organization by ID
- `FieldResolvers.user(fieldName?)` - Resolve user by ID
- `FieldResolvers.location(fieldName?)` - Resolve location by ID
- `FieldResolvers.patient(fieldName?)` - Resolve patient by ID
- Automatic batching (N+1 prevention)
- Automatic caching (per request)
- Null handling (returns null if field undefined)

### 3. Enum Resolvers (Database → GraphQL Conversion)

**Location:** `src/domains/shared/enum-resolver.ts`

**Problem:** Database stores enums in FHIR-standard format (lowercase with hyphens: `on-hold`), but GraphQL requires uppercase with underscores (`ON_HOLD`).

**Solution:** Use centralized enum resolver helpers in field resolvers.

```typescript
import { createEnumResolver } from '../shared/enum-resolver';

export const appointmentResolvers = {
  Appointment: {
    // Converts "scheduled" → "SCHEDULED", "on-hold" → "ON_HOLD"
    status: createEnumResolver(),
  },
};
```

**Available Helpers:**
- `createEnumResolver(fieldName?)` - Converts to UPPERCASE_UNDERSCORED (default for status fields)
- `createLowercaseEnumResolver(fieldName?)` - Only converts hyphens to underscores (for lowercase GraphQL enums)

**Used by:**
- Cases domain (status)
- Appointments domain (status)
- Exercise-Prescriptions domain (status)

**When to Use:**
- Use `createEnumResolver()` when GraphQL enum is UPPERCASE (most enums)
- Use `createLowercaseEnumResolver()` when GraphQL enum is lowercase (Medications, Allergies)
- No resolver needed if database and GraphQL formats already match

### 4. Resolver Layer (Auth Guards + Audit Logging)

**Location:** `src/domains/[domain]/[domain].resolvers.ts`

**Pattern:** Use organization guards and audit logger

```typescript
import {
  requireAuth,
  requireStaff,
  getOrganizationId,
  getUserId,
  GuardContext,
} from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';
import { CreatePatientSchema } from '@physio-ai/utils';

export const patientResolvers = {
  Query: {
    patient: async (_parent: any, { id }: { id: string }, context: GuardContext) => {
      // 1. Require authentication
      requireAuth(context);

      // 2. Get organization ID (ensures multi-tenancy)
      const organizationId = getOrganizationId(context);

      // 3. Fetch patient (repository enforces org filtering)
      const patient = await patientRepository.findById(id, organizationId);

      // 4. Audit PHI access
      await AuditLogger.logAccess(context, {
        action: AuditAction.PATIENT_ACCESSED,
        resourceType: ResourceType.PATIENT,
        resourceId: id,
        containsPHI: true,
      });

      return patient;
    },
  },

  Mutation: {
    createPatient: async (
      _parent: any,
      { input }: { input: any },
      context: GuardContext
    ) => {
      // 1. Require staff access (patients cannot create patients)
      requireStaff(context);

      // 2. Validate input with Zod schema
      const validatedInput = CreatePatientSchema.parse(input);

      // 3. Get organization ID and user ID
      const organizationId = getOrganizationId(context);
      const userId = getUserId(context);

      // 4. Create patient
      const patient = await patientRepository.create(
        {
          ...validatedInput,
          createdBy: userId,
        },
        organizationId
      );

      // 5. Audit creation
      await AuditLogger.logCreate(context, {
        action: AuditAction.PATIENT_CREATED,
        resourceType: ResourceType.PATIENT,
        resourceId: patient.id,
        containsPHI: true,
      });

      return patient;
    },
  },
};
```

**Organization Guard utilities:**
- `requireAuth(context)` - Throws if not authenticated
- `requireStaff(context)` - Throws if role is PATIENT
- `getOrganizationId(context)` - Returns organization ID (throws if missing)
- `getUserId(context)` - Returns user ID (throws if missing)

**Audit Logger methods:**
- `AuditLogger.logAccess(context, metadata)` - Log PHI read access
- `AuditLogger.logCreate(context, metadata)` - Log entity creation
- `AuditLogger.logUpdate(context, metadata)` - Log entity modification
- `AuditLogger.logDelete(context, metadata)` - Log entity deletion

## Database Architecture

### Migration System

**Current Migration:** `001_uscdi_v3_complete_baseline.sql`
- **Single consolidated baseline migration** (November 2025)
- **46 tables**: Complete USCDI v3 compliant schema
- **100% USCDI v3 compliance**: 22/22 data classes implemented
- **Previous migrations archived** in `migrations/archive/` (see `MIGRATION_HISTORY.md`)

**Table Categories (46 tables total):**

**Foundation (4 tables):**
1. `organizations` - Multi-tenant isolation, HIPAA agreements
2. `users` - 3 roles (CLINICIAN, CLINIC_ADMIN, PATIENT), single `role` field
3. `user_sessions` - JWT session tracking
4. `audit_logs` - HIPAA compliance logging

**Patient Demographics (3 tables):**
5. `patients` - Full USCDI demographics (name, address, race, ethnicity, occupation, disability, pregnancy, suffix)
6. `patient_occupations` - Occupation and industry tracking
7. `related_persons` - Related persons, emergency contacts, caregivers

**Clinical Core (9 tables):**
8. `locations` - Facility information
9. `encounters` - Clinical visits with SOAP notes
10. `cases` - Episodes of care
11. `appointments` - Scheduling
12. `conditions` - Diagnosis/problem list (ICD-10)
13. `allergy_intolerances` - Patient safety
14. `medications` - Current medications (RxNorm)
15. `goals` - Treatment goals
16. `coverage` - Insurance coverage

**Observations & Media (3 tables):**
17. `observations` - Clinical observations (ROM, vitals, labs, health status)
18. `media_attachments` - Encrypted media (ROM keyframes, images, PDFs, DICOM)
19. `sdoh_screening_responses` - Social determinants of health screening

**Additional USCDI Data Classes (17 tables):**
20-36. immunizations, specimens, vital_signs_panels, functional_assessments, diagnostic_reports, imaging_studies, clinical_documents, service_requests, procedures, advance_directives, + junction tables

**Care Coordination (7 tables):**
37-41. care_plans, care_teams, care_team_members, + junction tables

**Exercise Management (4 tables):**
42-45. exercises, exercise_prescriptions, prescribed_exercises, exercise_logs

**System Tables (1 table):**
46. `schema_migrations` - Migration tracking (auto-created)

**See root CLAUDE.md for complete table list.**

### Database Connection (db.ts)

```typescript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});

// Query helper with automatic logging
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  console.log('Executed query', { text, duration, rows: res.rowCount });
  return res;
}
```

### Migration Runner (migrate-database.js)

**Running migrations:**
```bash
node migrate-database.js  # From apps/backend/
```

**How it works:**
1. Reads all `.sql` files from `migrations/` directory (alphabetical order)
2. Checks `schema_migrations` table for already-applied migrations
3. Runs unapplied migrations sequentially
4. Records successful migrations in `schema_migrations`
5. Exits on first error (migrations are NOT reversible)

**Creating new migrations:**
1. Create `00X_description.sql` in `migrations/` (next sequential number: `002`)
2. Use `IF NOT EXISTS` clauses to ensure idempotency
3. Test locally: `node migrate-database.js`
4. Migrations run automatically during `npm run build:backend` and Render deployments

**Migration history:**
- See `migrations/archive/MIGRATION_HISTORY.md` for consolidation rationale
- Previous migrations 001-017 consolidated on 2025-11-09

## Authentication & Authorization

### Auth Setup (auth.ts)

```typescript
import { HIPAAAuthService, MFAService, RBACService } from '@physio-ai/auth';
import { createHIPAAAuthMiddleware, createHIPAAGraphQLContext } from '@physio-ai/auth';

// Initialize services
const authService = new HIPAAAuthService(userRepository, sessionRepository, auditService);
const mfaService = new MFAService(userRepository);
const rbacService = new RBACService();

// Export for use in resolvers
export { authService, mfaService, rbacService, db };
```

### Context Structure

Every resolver receives `context: GuardContext` with:
```typescript
{
  user: {
    id: string;
    email: string;
    role: 'CLINICIAN' | 'CLINIC_ADMIN' | 'PATIENT';
    organization_id: string;
  } | null;
  authService: HIPAAAuthService;
  mfaService: MFAService;
  rbacService: RBACService;
}
```

### Role-Based Access Control

**3 Roles:**
- **PATIENT**: View own data, log exercises, view appointments
- **CLINICIAN**: Full clinical access - create cases, prescribe exercises, assess ROM
- **CLINIC_ADMIN**: Create users, manage team, view audit logs

**Checking Roles:**
```typescript
// Require staff (CLINICIAN or CLINIC_ADMIN)
requireStaff(context);

// Manual role check
if (context.user.role === 'PATIENT') {
  throw new Error('Patients cannot perform this action');
}
```

## HIPAA Compliance Patterns

### 1. Multi-Tenancy Enforcement

**Every query MUST filter by organization_id:**

```typescript
// ✅ CORRECT: Use repository methods (enforces org filtering)
const patient = await patientRepository.findById(id, organizationId);
const patients = await patientRepository.findByOrganization(organizationId);

// ❌ WRONG: Direct SQL without org filtering
const result = await query('SELECT * FROM patients WHERE id = $1', [id]);
```

### 2. Audit Logging (HIPAA Requirement)

**All PHI access MUST be logged:**

```typescript
await AuditLogger.logAccess(context, {
  action: AuditAction.PATIENT_ACCESSED,
  resourceType: ResourceType.PATIENT,
  resourceId: patientId,
  containsPHI: true,
});
```

### 3. Encryption (hipaa-security-services.ts)

```typescript
import { EncryptionService } from './database/hipaa-security-services';

// Encrypt sensitive data (AES-256-CBC)
const encrypted = EncryptionService.encrypt(plaintext, key);

// Decrypt
const plaintext = EncryptionService.decrypt(encrypted, key);

// Hash for integrity
const hash = EncryptionService.hash(data);  // SHA-256
```

## Testing

### Running Tests

```bash
# From this directory (apps/backend/)
npm test                           # All backend tests
npm test -- --watch                # Watch mode
npm test -- --coverage             # With coverage report
npm test -- patient.repository     # Specific domain tests

# From monorepo root
npm test -w @physio-ai/backend     # Run backend tests only
npm run test:all                   # Run all workspace tests
```

### Test Suite Coverage

**Domain Repository Tests:**
- Each domain has `__tests__/[domain].repository.test.ts`
- Tests CRUD operations, multi-tenancy isolation, error cases
- Uses real PostgreSQL test database: `physio_ai_test`

**Shared Infrastructure Tests:**
- BaseRepository patterns
- FieldResolver batching (DataLoader)
- Organization guards
- Audit logging
- HIPAA compliance

**Test Configuration (jest.config.ts):**
- **Test environment:** Node.js
- **Test timeout:** 30 seconds (DB operations need time)
- **Setup file:** `src/test-setup.ts` (runs before tests)
- **Module mapping:** Resolves `@physio-ai/*` to workspace libs
- **Serial execution:** `maxWorkers: 1` (prevents DB conflicts)

### Writing Domain Tests

```typescript
// src/domains/patients/__tests__/patient.repository.test.ts
import { PatientRepository } from '../patient.repository';
import { testDb } from '../../../test-setup';

const repository = new PatientRepository();

describe('PatientRepository', () => {
  it('should find patient by ID with org check', async () => {
    const patient = await repository.findById(testPatientId, testOrgId);
    expect(patient).toBeDefined();
    expect(patient.organizationId).toBe(testOrgId);
  });

  it('should enforce multi-tenancy (reject wrong org)', async () => {
    await expect(
      repository.findById(testPatientId, wrongOrgId)
    ).rejects.toThrow('Not found');
  });
});
```

## Build & Deployment

### TypeScript Compilation

```bash
npm run build  # Uses tsconfig.app.json
```

**Output:** `dist/` directory with compiled JavaScript

**Key tsconfig.app.json Settings:**
- `outDir: "dist"`
- `module: "commonjs"`
- `rootDir: "src"`
- Path mappings for workspace packages

### Development Server

```bash
npm run dev  # Uses nodemon + tsx with tsconfig.dev.json
```

**How it works:**
- Nodemon watches `src/**/*.ts` files
- On change, restarts server with `tsx` (TypeScript executor)
- No compilation step (tsx transpiles on-the-fly)

### Render Deployment

**Build:** `bash apps/backend/render-build.sh`
1. Install dependencies (including dev)
2. Build all shared libraries (`npm run build:libs`)
3. Build backend TypeScript
4. Run database migrations
5. Verify `dist/apps/backend/main.js` exists

**Start:** `bash apps/backend/render-start.sh`
- Runs `node dist/apps/backend/main.js`

## Environment Variables

**Required `.env` file:**
```env
DATABASE_URL=postgresql://user:password@localhost:5432/physio_ai
NODE_ENV=development
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here
```

**Optional:**
```env
PORT=4000                              # HTTP server port (default: 4000)
```

## Common Development Workflows

### Adding a New Domain

1. **Create domain directory structure:**
```bash
mkdir -p src/domains/my-domain/__tests__
cd src/domains/my-domain
```

2. **Create domain files** (follow 5-file pattern):

**index.ts** (exports):
```typescript
export * from './my-domain.schema';
export * from './my-domain.resolvers';
```

**my-domain.types.ts** (TypeScript types):
```typescript
export interface MyEntity {
  id: string;
  organizationId: string;
  name: string;
  // ... camelCase fields
}

export interface DbMyEntity {
  id: string;
  organization_id: string;
  name: string;
  // ... snake_case fields
}

export interface CreateMyEntityInput {
  name: string;
}
```

**my-domain.schema.ts** (GraphQL schema):
```typescript
export const myDomainSchema = `#graphql
  type MyEntity {
    id: ID!
    organizationId: ID!
    name: String!
  }

  input CreateMyEntityInput {
    name: String!
  }

  extend type Query {
    myEntity(id: ID!): MyEntity
    myEntities: [MyEntity!]!
  }

  extend type Mutation {
    createMyEntity(input: CreateMyEntityInput!): MyEntity!
  }
`;
```

**my-domain.repository.ts** (data access):
```typescript
import { BaseRepository } from '../shared/base-repository';
import { MyEntity, DbMyEntity } from './my-domain.types';

export class MyEntityRepository extends BaseRepository<MyEntity, DbMyEntity> {
  protected tableName = 'my_entities';

  protected mapToEntity(row: DbMyEntity): MyEntity {
    return {
      id: row.id,
      organizationId: row.organization_id,
      name: row.name,
    };
  }
}

export const myEntityRepository = new MyEntityRepository();
```

**my-domain.resolvers.ts** (GraphQL resolvers):
```typescript
import { myEntityRepository } from './my-domain.repository';
import { requireAuth, requireStaff, getOrganizationId, GuardContext } from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';

export const myDomainResolvers = {
  Query: {
    myEntity: async (_parent: any, { id }: { id: string }, context: GuardContext) => {
      requireAuth(context);
      const organizationId = getOrganizationId(context);
      return await myEntityRepository.findById(id, organizationId);
    },

    myEntities: async (_parent: any, _args: any, context: GuardContext) => {
      requireAuth(context);
      const organizationId = getOrganizationId(context);
      return await myEntityRepository.findByOrganization(organizationId);
    },
  },

  Mutation: {
    createMyEntity: async (_parent: any, { input }: any, context: GuardContext) => {
      requireStaff(context);
      const organizationId = getOrganizationId(context);
      const entity = await myEntityRepository.create(input, organizationId);

      await AuditLogger.logCreate(context, {
        action: AuditAction.CREATED,
        resourceType: ResourceType.MY_ENTITY,
        resourceId: entity.id,
      });

      return entity;
    },
  },
};
```

3. **Add domain to schema.ts:**
```typescript
import { myDomainSchema } from './domains/my-domain';

export const typeDefs = [
  baseSchema,
  // ... other schemas
  myDomainSchema,
];
```

4. **Add domain to resolvers.ts:**
```typescript
import { myDomainResolvers } from './domains/my-domain';

export const resolvers = {
  Query: {
    // ... other queries
    ...myDomainResolvers.Query,
  },
  Mutation: {
    // ... other mutations
    ...myDomainResolvers.Mutation,
  },
};
```

5. **Write tests:**
```typescript
// src/domains/my-domain/__tests__/my-domain.repository.test.ts
import { MyEntityRepository } from '../my-domain.repository';

const repository = new MyEntityRepository();

describe('MyEntityRepository', () => {
  it('should create entity with org isolation', async () => {
    const entity = await repository.create({ name: 'Test' }, testOrgId);
    expect(entity.organizationId).toBe(testOrgId);
  });
});
```

### Testing GraphQL API

1. Start backend: `npm run dev`
2. Open Apollo Sandbox: http://localhost:4000/graphql
3. Authenticate:
```graphql
mutation {
  authenticate(email: "user@example.com", password: "password") {
    token
    user { id name role }
  }
}
```
4. Add Authorization header: `Bearer <token>`
5. Test queries/mutations

## Key Conventions & Architecture Rules

1. **Every domain follows 5-file pattern** - types, schema, repository, resolvers, tests
2. **All repositories extend BaseRepository** - Consistency and multi-tenancy enforcement
3. **Use FieldResolvers for relationships** - N+1 prevention with DataLoader
4. **Always use organization guards** - `requireAuth()`, `requireStaff()`, `getOrganizationId()`
5. **Always audit PHI access** - Use `AuditLogger` for all patient data operations
6. **Validate inputs with Zod** - Import schemas from `@physio-ai/utils`
7. **Database columns are snake_case** - Repositories map to camelCase entities
8. **Never query across organizations** - Multi-tenancy is non-negotiable
9. **Schema/resolvers are modular** - Import and merge from domains, don't write inline
10. **Migrations are append-only** - Never modify existing migrations, create new ones

## File Locations Reference

| Purpose | Location |
|---------|----------|
| GraphQL schema composition | `src/schema.ts` (87 lines) |
| GraphQL resolver composition | `src/resolvers.ts` (114 lines) |
| Server entry point | `src/main.ts` |
| Auth middleware | `src/auth.ts` |
| Error formatting | `src/error-formatter.ts` |
| Database pool | `src/database/db.ts` |
| Encryption | `src/database/hipaa-security-services.ts` |
| Domain modules | `src/domains/[domain-name]/` |
| Base repository | `src/domains/shared/base-repository.ts` |
| Field resolvers | `src/domains/shared/field-resolver-helpers.ts` |
| Organization guards | `src/domains/shared/organization-guard.ts` |
| Audit logger | `src/domains/shared/audit-logger.ts` |
| Migration runner | `migrate-database.js` |
| Migrations | `migrations/*.sql` |
| Domain tests | `src/domains/[domain]/__tests__/*.test.ts` |

## Notes for AI Assistants

1. **Domain-driven architecture** - Code is organized by business domain, not by technical layer
2. **Modular composition** - schema.ts and resolvers.ts are thin composition layers
3. **BaseRepository pattern** - All data access goes through repositories extending BaseRepository
4. **Multi-tenancy first** - Organization filtering is built into every repository method
5. **HIPAA compliance** - Audit logging and encryption are mandatory for PHI
6. **DataLoader integration** - Use FieldResolvers.* for relationship resolution
7. **5-file domain pattern** - Every domain has types, schema, repository, resolvers, tests
8. **No monolithic files** - Old schema-mvp.ts and resolvers-mvp.ts have been refactored
9. **Test with real DB** - Tests use PostgreSQL test database, not mocks
10. **Migration 006 context** - ROM domains temporarily disabled during FHIR baseline migration

## Migration 006 Notes (FHIR Baseline Refactor)

**Context:** The platform is migrating from custom ROM-centric architecture to FHIR-compliant baseline structures (November 2025).

**Current Status:**
- ROM domains (`rom-sessions/`, `rom-keyframes/`) temporarily disabled
- Will be re-implemented in Week 11 as:
  - ROM data → `observations` table (FHIR Observation resource)
  - ROM keyframes → `media_attachments` table (FHIR Media resource)
- Frontend ROM capture/replay features remain functional (use old schema temporarily)
- New clinical domains implemented: encounters, medications, allergy-intolerances, locations

**Timeline:**
- Week 1-10: Build FHIR baseline (encounters, conditions, medications, etc.)
- Week 11-14: Integrate ROM with new observations + media_attachments schema
- Week 15+: Production readiness, testing, beta rollout

**See root CLAUDE.md for complete migration strategy and 20-week implementation plan.**
