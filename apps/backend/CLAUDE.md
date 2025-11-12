# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **backend application** (`apps/backend/`).

## Working Directory Context

**Current Application:** GraphQL API Backend (Node.js + Express + Apollo Server + PostgreSQL)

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

### Core Files Structure

```
apps/backend/
├── src/
│   ├── main.ts                          # Apollo Server entry point (HTTP server setup)
│   ├── auth.ts                          # Auth middleware & GraphQL context setup
│   ├── schema-mvp.ts                    # GraphQL type definitions (1000+ lines)
│   ├── resolvers-mvp.ts                 # All GraphQL resolvers (1996 lines)
│   ├── ml-client.ts                     # ML service client (pose analysis)
│   ├── test-setup.ts                    # Jest configuration
│   ├── database/
│   │   ├── db.ts                        # PostgreSQL connection pool
│   │   ├── auth-repositories.ts         # User/session/audit repositories
│   │   ├── clinical-repositories.ts     # Clinical data interfaces
│   │   ├── context-middleware.ts        # Organization context & RLS
│   │   ├── hipaa-security-services.ts   # AES-256 encryption services
│   │   └── hipaa-compliance.test.ts     # HIPAA compliance tests
│   ├── resolvers/
│   │   └── feature-gating-resolvers.ts  # Feature flags (disabled for MVP)
│   └── services/
│       └── feature-gating-service.ts    # Feature service (disabled for MVP)
├── migrations/
│   ├── 001_uscdi_v3_complete_baseline.sql  # Complete USCDI v3 baseline (52 tables)
│   └── archive/                             # Archived migrations (001-017)
│       └── MIGRATION_HISTORY.md             # Consolidation history
├── dist/                                 # Compiled output (gitignored)
├── package.json
├── tsconfig.json                         # Root TypeScript config
├── tsconfig.app.json                     # App build config
├── tsconfig.dev.json                     # Dev server config (nodemon)
├── tsconfig.spec.json                    # Test config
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
- `@physio-ai/utils`: Utility functions

## Database Architecture

### 52-Table USCDI v3 Complete Schema (Migration 001)

**Migration:** `001_uscdi_v3_complete_baseline.sql` (Consolidated from previous 001-017)

**USCDI v3 Compliance:** 22/22 data classes (100%)

**Core Table Categories:**

**Foundation (4 tables):**
1. **organizations** - Multi-tenant isolation, HIPAA agreements
2. **users** - 3 roles (CLINICIAN, CLINIC_ADMIN, PATIENT), single `role` field
3. **user_sessions** - JWT session tracking
4. **audit_logs** - HIPAA compliance logging

**Patient Demographics (2 tables):**
5. **patients** - Full USCDI demographics (name, address, race, ethnicity, occupation, disability, pregnancy, suffix)
6. **patient_occupations** - Occupation and industry tracking

**Clinical Core (9 tables):**
7. **locations** - Facility information
8. **encounters** - Clinical visits with SOAP notes
9. **cases** - Episodes of care
10. **appointments** - Scheduling
11. **conditions** - Diagnosis/problem list (ICD-10)
12. **allergy_intolerances** - Patient safety
13. **medications** - Current medications (RxNorm)
14. **goals** - Treatment goals
15. **coverage** - Insurance coverage

Plus 37 more tables for observations, imaging, documents, care coordination, provenance, devices, and exercises.

**See root CLAUDE.md for complete 52-table list.**

### Database Connection (db.ts)

```typescript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});

// Query helper with automatic logging
async function query(text: string, params?: any[]) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  console.log('Executed query', { text, duration, rows: res.rowCount });
  return res;
}
```

### Migration System

**Current Status:** Single consolidated baseline migration (November 2025)
- **Migration 001**: `001_uscdi_v3_complete_baseline.sql` (52 tables, 100% USCDI v3 compliant)
- **Previous migrations 001-017**: Archived in `migrations/archive/` (see `MIGRATION_HISTORY.md`)

**Migration Runner:** `migrate-database.js` runs all `.sql` files alphabetically and tracks them in `schema_migrations` table.

**Creating New Migrations:**
1. Create `00X_description.sql` in `migrations/` (next sequential number: `002`)
2. Use `IF NOT EXISTS` clauses to avoid errors on re-run
3. Test locally: `node migrate-database.js`
4. Migrations run automatically during `npm run build:backend` and Render deployments

**Running Migrations Manually:**
```bash
node migrate-database.js  # From apps/backend/
```

**Migration History:**
- See `migrations/archive/MIGRATION_HISTORY.md` for complete consolidation rationale
- Previous migrations 001-017 were consolidated on 2025-11-09 to achieve 100% USCDI v3 compliance

## GraphQL Architecture

### Schema Organization (schema-mvp.ts)

**Pattern:** Single file with 1000+ lines containing:
- Type definitions (User, Patient, Case, ROMSession, Exercise, etc.)
- Enums (UserRole, CaseStatus, PrescriptionStatus, ExerciseCategory, etc.)
- Input types (CreatePatientInput, UpdateCaseInput, etc.)
- Query type (~30 queries)
- Mutation type (~40 mutations)

### Resolver Organization (resolvers-mvp.ts)

**Pattern:** Single file with 1996 lines organized as:

1. **Mapping Functions (lines 1-315)**: Convert DB snake_case to GraphQL camelCase
   - `mapUser()`, `mapPatient()`, `mapCase()`, `mapROMSession()`, etc.
   - Handle date serialization (`.toISOString()`)
   - Handle null values

2. **Field Resolvers (lines 327-503)**: Handle nested relationships
   - `User.organization`, `Patient.assignedClinician`, `Case.patient`, etc.
   - Each resolver fetches related data via separate query

3. **Query Resolvers (lines 533-1116)**: Read operations
   - Simple fetches: `patient(id)`, `exercise(id)`
   - Filtered lists: `patients()`, `cases(patientId, status)`, `romSessions(patientId)`
   - User-specific: `me`, `myPatientProfile`, `myCases`, `myExercisePrescriptions`

4. **Mutation Resolvers (lines 1118-1996)**: Write operations
   - Auth: `authenticate`, `refreshToken`, `logout`, `changePassword`
   - CRUD: `createPatient`, `updatePatient`, `createCase`, `updateCase`, etc.
   - Special: `createROMKeyframes` (handles encrypted data)

### Common Resolver Patterns

**Authentication Check:**
```typescript
if (!context.user) {
  throw new Error('Authentication required');
}
```

**Organization Isolation (Multi-Tenancy):**
```typescript
const result = await query(
  'SELECT * FROM patients WHERE id = $1 AND organization_id = $2',
  [id, context.user.organization_id]  // ALWAYS filter by org
);
```

**Dynamic WHERE Clause:**
```typescript
let whereClause = 'WHERE organization_id = $1';
const params = [context.user.organization_id];

if (patientId) {
  params.push(patientId);
  whereClause += ` AND patient_id = $${params.length}`;
}

const result = await query(`SELECT * FROM cases ${whereClause}`, params);
```

**Dynamic UPDATE:**
```typescript
const updates = [];
const values = [];
let paramCounter = 1;

if (input.firstName) {
  updates.push(`first_name = $${paramCounter++}`);
  values.push(input.firstName);
}

// Add audit fields
updates.push(`updated_by = $${paramCounter++}`, 'updated_at = CURRENT_TIMESTAMP');
values.push(context.user.id);

// Add WHERE clause
values.push(id, context.user.organization_id);

const result = await query(
  `UPDATE patients SET ${updates.join(', ')}
   WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
   RETURNING *`,
  values
);
```

**Field Resolver Pattern:**
```typescript
Patient: {
  assignedClinician: async (parent: any) => {
    if (!parent.assignedClinicianId) return null;
    const result = await query('SELECT * FROM users WHERE id = $1', [parent.assignedClinicianId]);
    return result.rows[0] ? mapUser(result.rows[0]) : null;
  }
}
```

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

Every resolver receives `context: AuthContext` with:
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
if (context.user.role === 'PATIENT') {
  throw new Error('Patients cannot perform this action');
}

if (context.user.role !== 'CLINIC_ADMIN') {
  throw new Error('Admin access required');
}
```

## HIPAA Compliance Patterns

### Encryption (hipaa-security-services.ts)

```typescript
import { EncryptionService } from './database/hipaa-security-services';

// Encrypt sensitive data (AES-256-CBC)
const encrypted = EncryptionService.encrypt(plaintext, key);

// Decrypt
const plaintext = EncryptionService.decrypt(encrypted, key);

// Hash for integrity
const hash = EncryptionService.hash(data);  // SHA-256

// Key generation
const key = EncryptionService.generateKey();
const keyFromPassword = EncryptionService.generateKeyFromPassword(password, salt);
```

### Audit Logging

**Every PHI access must be logged:**
```typescript
await auditService.logAccess({
  userId: context.user.id,
  action: 'VIEW_PATIENT',
  resourceType: 'PATIENT',
  resourceId: patientId,
  organizationId: context.user.organization_id,
  containsPHI: true,
  riskLevel: 'medium',
  status: 'SUCCESS'
});
```

### Row-Level Security (context-middleware.ts)

```typescript
// Sets PostgreSQL session variables for organization filtering
await setOrganizationContext(context);

// Execute query with automatic organization filtering
const patients = await hipaaQuery<DbPatient>(
  context,
  'SELECT * FROM patients WHERE assigned_clinician_id = $1',
  [context.user.id]
);
```

## Testing

### Running Tests

```bash
# From this directory (apps/backend/)
npm test                           # All tests (111 tests)
npm test -- --watch                # Watch mode
npm test -- --coverage             # With coverage report
npm test -- hipaa-compliance       # Specific test file

# From monorepo root
npm test -w @physio-ai/backend     # Run backend tests only
```

**Test Suite:** 111 tests covering:
- Authentication & JWT (15 tests)
- ROM encryption & decryption (12 tests)
- Multi-tenancy isolation (18 tests)
- Audit logging & HIPAA compliance (22 tests)
- Database migrations (8 tests)
- DataLoader batching & caching (36 tests)

### Test Configuration (jest.config.ts)

- **Test environment:** Node.js
- **Test timeout:** 30 seconds (HIPAA tests need time)
- **Setup file:** `src/test-setup.ts` (runs before tests)
- **Module mapping:** Resolves `@physio-ai/*` to workspace libs

### Writing Tests

```typescript
// src/database/__tests__/my-test.test.ts
import { query } from '../db';

describe('Feature Name', () => {
  it('should do something', async () => {
    const result = await query('SELECT * FROM patients WHERE id = $1', [testId]);
    expect(result.rows).toHaveLength(1);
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
ML_SERVICE_URL=http://localhost:5001  # Python ML service (if using)
PORT=4000                              # HTTP server port (default: 4000)
```

## Common Development Workflows

### Adding a New GraphQL Query

1. Add to schema in `schema-mvp.ts`:
```graphql
type Query {
  myNewQuery(input: String!): MyType
}
```

2. Add resolver in `resolvers-mvp.ts`:
```typescript
Query: {
  myNewQuery: async (_: any, { input }: any, context: AuthContext) => {
    if (!context.user) throw new Error('Authentication required');
    const result = await query('SELECT * FROM table WHERE field = $1', [input]);
    return mapMyType(result.rows[0]);
  }
}
```

3. Add mapping function if needed:
```typescript
function mapMyType(row: any): MyType {
  return {
    id: row.id,
    fieldName: row.field_name,  // snake_case → camelCase
    createdAt: row.created_at?.toISOString(),
  };
}
```

### Adding a Database Table

1. Create migration: `migrations/00X_add_new_table.sql`
```sql
CREATE TABLE IF NOT EXISTS new_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  -- more fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_new_table_org ON new_table(organization_id);
```

2. Run migration: `node migrate-database.js`

3. Add GraphQL types in `schema-mvp.ts`

4. Add resolvers in `resolvers-mvp.ts`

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

## Key Conventions & Gotchas

1. **Always filter by organization_id** - Multi-tenancy is critical
2. **Always check `if (!context.user)`** - Auth is required for all protected resolvers
3. **Database columns are snake_case** - Use mapping functions for camelCase
4. **Migrations run ALL files every time** - Must be idempotent
5. **Build libs before building backend** - Apps depend on compiled libraries
6. **JWT tokens in Authorization header** - Format: `Bearer <token>`
7. **Audit logs for all PHI access** - HIPAA requirement
8. **Encrypted ROM keyframes** - Frontend encrypts, backend stores encrypted
9. **Single role field** - Users have ONE role, not multiple
10. **Parameter binding always** - Never concatenate SQL strings

## File Locations Reference

| Purpose | Location |
|---------|----------|
| GraphQL schema | `src/schema-mvp.ts` |
| GraphQL resolvers | `src/resolvers-mvp.ts` |
| Server entry point | `src/main.ts` |
| Auth middleware | `src/auth.ts` |
| Database pool | `src/database/db.ts` |
| Encryption | `src/database/hipaa-security-services.ts` |
| Repositories | `src/database/auth-repositories.ts` |
| Migration runner | `migrate-database.js` |
| Migrations | `migrations/*.sql` |
| Tests | `src/**/*.test.ts` |

## Notes for AI Assistants

1. **Context is critical** - Every resolver needs organization isolation
2. **HIPAA compliance** - All PHI access must be logged and encrypted
3. **Single source of truth** - schema-mvp.ts and resolvers-mvp.ts are the core
4. **Migrations are append-only** - Never modify existing migrations
5. **Multi-tenancy first** - Organization filtering is non-negotiable
6. **Role-based access** - Check user roles before sensitive operations
7. **Error messages matter** - Clear, actionable errors for debugging
8. **Mapping is manual** - No ORM, manual snake_case to camelCase conversion
