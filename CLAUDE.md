# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Physio AI Platform** is a HIPAA-compliant healthcare platform for physical therapy and rehabilitation, built as a TypeScript monorepo using npm workspaces.

**Current Status**: Active Development - MVP Phase (Patient management complete, ROM analysis in testing)

**Essential Reading**: See [PROJECT_STATUS_AND_ROADMAP.md](PROJECT_STATUS_AND_ROADMAP.md) for comprehensive project overview, architecture deep dive, and current feature status.

## Monorepo Structure

This is an **npm workspaces monorepo** (formerly NX - we migrated for simplicity):

```
physio-ai/
├── apps/
│   ├── backend/          # Node.js GraphQL API (Express + Apollo)
│   ├── clinician-web/    # Next.js 15 web application
│   └── ml-service/       # Python ML service (ARCHIVED - not in use)
├── libs/
│   ├── types/            # Shared TypeScript types
│   ├── utils/            # Utility functions
│   ├── auth/             # Authentication logic
│   ├── ui/               # Shared UI components (React)
│   ├── ml/               # Machine learning utilities
│   └── sample-lib/       # Sample library
```

## Common Commands

### Development

```bash
# Backend API (GraphQL) - runs on http://localhost:4000/graphql
npm run dev:backend

# Frontend Web App (Next.js) - runs on http://localhost:3000
npm run dev:web
```

### Building

```bash
# Build all libraries (MUST be done before building apps)
npm run build:libs

# Build individual libraries
npm run build:types
npm run build:utils
npm run build:auth
npm run build:ui
npm run build:ml
npm run build:sample-lib

# Build backend (automatically builds libs first)
npm run build:backend

# Build frontend (automatically builds libs first)
npm run build:web
```

**Important**: Libraries must be built in dependency order. The convenience commands handle this automatically, but if building individually:
1. `types` (no dependencies)
2. `utils` (no dependencies)
3. `auth` (depends on types)
4. `ui` (depends on utils)
5. `ml` (no dependencies)

### Testing & Linting

```bash
# Run all tests (recommended - uses root Jest config)
npm run test:all

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode for development
npm run test:watch

# Run tests in CI mode (optimized for CI/CD)
npm run test:ci

# Run tests for specific workspace (if needed)
npm test -w @physio-ai/backend
npm test -w @physio-ai/clinician-web

# Lint all workspaces
npm run lint
```

**Test Suite Summary:**
- **Backend**: 345 tests (auth, encryption, multi-tenancy, audit logging, migrations, DataLoader, domain repositories)
- **Frontend**: 2 tests (basic setup verification)
- **sample-lib**: 1 test (basic functionality)
- **Other libs**: No tests (type-only or minimal utility libraries)
- **ml library**: Archived - excluded from test runs

**Test Configuration:**
- Tests run with `maxWorkers: 1` (serial execution) to prevent database conflicts
- Backend tests share a PostgreSQL test database and must run serially
- PostgreSQL test database required: `physio_ai_test` (see `apps/backend/scripts/setup-test-db.sh`)
- Uses `--forceExit` flag to handle async operations (database connections) that don't close immediately

**Test Reporting:**
- Tests now use Jest's multi-project runner for consolidated output
- HTML test report: `test-results/test-report.html` (visual summary with failures)
- JUnit XML report: `test-results/junit.xml` (CI/CD integration)
- Coverage report: `coverage-merged/` (merged coverage across all projects)
- All test reports are in `.gitignore` and generated on each test run

### Database Migrations

```bash
# Migrations run automatically during backend build
npm run build:backend

# Or run manually
node apps/backend/migrate-database.js
```

**Migration files**: `apps/backend/migrations/*.sql` (numbered sequentially: 001_, 002_, etc.)

**Current Migration** (as of 2025-11-09):
- **`001_uscdi_v3_complete_baseline.sql`** - **Single consolidated baseline migration** (46 tables, 100% USCDI v3 compliant)

**Migration 001: USCDI v3 Complete Baseline** (November 2025):
- **Consolidated migration** replacing previous migrations 001-017
- **100% USCDI v3 compliance**: 22/22 data classes implemented
- **46 tables total**: Complete FHIR-aligned schema with all US Core required profiles
- **Previous migrations archived** in `migrations/archive/` (see `MIGRATION_HISTORY.md` for rationale)
- **All audit fixes applied**:
  - Added `patients.suffix` (was missing)
  - Full USPS state validation (50 states + 6 territories)
  - Fixed duplicate `observations.category` definition
  - Replaced UUID arrays with proper junction tables
  - Added `care_team_members` location/telecom fields
  - Added 3 NEW tables: `specimens`, `procedures`, `advance_directives`

**Table Summary** (46 tables):
- Foundation: organizations, users, user_sessions, audit_logs (4)
- Patient Demographics: patients, patient_occupations, related_persons (3)
- Clinical Core: locations, encounters, cases, appointments, conditions, allergy_intolerances, medications, goals, coverage (9)
- Observations & Media: observations, media_attachments, sdoh_screening_responses (3)
- USCDI Data Classes: immunizations, specimens, vital_signs_panels, functional_assessments, diagnostic_reports, imaging_studies, clinical_documents, service_requests, procedures, advance_directives, + junction tables (17)
- Care Coordination: care_plans, care_teams, care_team_members, provenance, medical_devices, + junction tables (8)
- Exercise Management: exercises, exercise_prescriptions, prescribed_exercises, exercise_logs (4)
- Schema Migrations: schema_migrations (auto-created by migrate-database.js) (1)
- Note: Junction tables (9 tables) are counted within their respective categories above

**Creating new migrations**:
1. Create `00X_description.sql` in `apps/backend/migrations/`
2. Next available number: `002` (as of 2025-11-09)
3. Migrations tracked in `schema_migrations` table (auto-created by migrate-database.js)
4. **Not reversible** - always test locally first
5. See `migrations/archive/MIGRATION_HISTORY.md` for consolidation history

### Git Hooks

```bash
# Setup pre-push hooks (TypeScript compilation check)
npm run setup:hooks

# Hooks run automatically on git push
# Will block push if TypeScript has errors
```

## Architecture Notes

### Backend (GraphQL API)

**Tech Stack**: Node.js, Express, Apollo Server, PostgreSQL
**Location**: `apps/backend/`
**Deployment**: Render (https://physio-ai-backend.onrender.com)

**Architecture**: Domain-driven modular design (Phase 2 migration completed)

**Key Files**:
- `src/main.ts` - Apollo Server entry point
- `src/schema.ts` - Merged GraphQL schema from all domains
- `src/resolvers.ts` - Merged resolvers from all domains
- `src/auth.ts` - Authentication middleware (JWT-based)
- `src/database/db.ts` - PostgreSQL connection pool
- `migrations/` - SQL migration files

**Domain Structure** (`src/domains/`):
Each domain follows a consistent 5-file pattern:
- `{domain}.types.ts` - TypeScript types (entity and DB row types)
- `{domain}.schema.ts` - GraphQL type definitions
- `{domain}.repository.ts` - Data access layer (extends BaseRepository)
- `{domain}.resolvers.ts` - GraphQL resolvers with auth guards
- `__tests__/{domain}.repository.test.ts` - Comprehensive tests

**Backend Domains** (15 implemented, more planned):

**Foundation Domains (3)**:
- `shared/` - Base classes and utilities (BaseRepository, FieldResolvers, audit-logger, organization-guard)
- `organizations/` - Multi-tenant organization management
- `auth/` - Authentication and session management
- `audit/` - HIPAA audit logging

**Clinical Domains - Implemented (11)**:
- `patients/` - Patient demographics with full USCDI fields
- `encounters/` - Clinical visits/encounters (FHIR Encounter resource)
- `appointments/` - Scheduling and appointment tracking
- `cases/` - Episodes of care with insurance tracking
- `locations/` - Facility information
- `medications/` - Current medication list with RxNorm codes (FHIR MedicationStatement resource)
- `allergy-intolerances/` - Patient allergies with criticality/reactions (FHIR AllergyIntolerance resource)
- `exercises/` - Exercise library
- `exercise-prescriptions/` - Treatment plans and compliance
- `rom-sessions/` - ROM analysis sessions (TEMP DISABLED - Migration 006)
- `rom-keyframes/` - ROM keyframe data (TEMP DISABLED - Migration 006)

**Clinical Domains - Planned (Database Tables Exist, Domains Not Yet Implemented)**:
- `conditions/` - Diagnosis/problem list with ICD-10 codes (FHIR Condition resource)
- `goals/` - Treatment goals with measurable targets (FHIR Goal resource)
- `coverage/` - Insurance coverage information (FHIR Coverage resource)
- `observations/` - Generic clinical observations: ROM, vitals, labs, assessments (FHIR Observation resource)
- `media-attachments/` - Generic encrypted media storage (FHIR Media resource)
- `immunizations/` - Immunization records with CVX codes
- `specimens/` - Laboratory specimen tracking
- `diagnostic-reports/` - Clinical test and imaging reports
- `imaging-studies/` - DICOM imaging metadata
- `clinical-documents/` - Clinical notes and documents
- `service-requests/` - Orders and service requests
- `procedures/` - Completed procedures
- `advance-directives/` - Advance directives and care preferences
- `care-plans/` - Formal care plans linking goals + conditions (FHIR CarePlan resource)
- `care-teams/` - Multi-disciplinary care team members (FHIR CareTeam resource)
- `provenance/` - Data lineage and provenance tracking
- `medical-devices/` - UDI tracking for implants and DME
- `functional-assessments/` - Standardized outcome measures: ODI, LEFS, QuickDASH

**Note**: Migration 001 created 46 database tables for 100% USCDI v3 compliance. Backend domain implementation is ongoing (15/31+ domains completed). See `apps/backend/src/domains/` for implemented domains.

**Database**: FHIR-aligned schema with 3-role RBAC (CLINICIAN, CLINIC_ADMIN, PATIENT)

**Complete Table List** (46 tables - Migration 001):

**Foundation (4 tables)**:
1. `organizations` - Multi-tenant isolation
2. `users` - Clinicians, admins, patients (3-role RBAC)
3. `user_sessions` - JWT session tracking
4. `audit_logs` - HIPAA compliance logging

**Patient Demographics (3 tables)**:
5. `patients` - Full USCDI demographics (name, address, race, ethnicity, occupation, disability, pregnancy)
6. `patient_occupations` - Occupation and industry tracking
7. `related_persons` - Related persons, emergency contacts, caregivers

**Clinical Core (9 tables)**:
8. `locations` - Facility information
9. `encounters` - Clinical visits with SOAP notes
10. `cases` - Episodes of care
11. `appointments` - Scheduling
12. `conditions` - Diagnosis/problem list (ICD-10)
13. `allergy_intolerances` - Patient safety
14. `medications` - Current medications (RxNorm)
15. `goals` - Treatment goals
16. `coverage` - Insurance coverage

**Observations & Media (3 tables)**:
17. `observations` - Clinical observations (ROM, vitals, labs, health status)
18. `media_attachments` - Encrypted media (ROM keyframes, images, PDFs, DICOM)
19. `sdoh_screening_responses` - Social determinants of health screening

**Additional USCDI Data Classes (17 tables)**:
20. `immunizations` - Immunization records (CVX codes)
21. `specimens` - Laboratory specimen tracking
22. `vital_signs_panels` - Vital signs grouping
23. `vital_signs_panel_observations` - Junction table
24. `functional_assessments` - Outcome measures (ODI, LEFS, QuickDASH, NPRS, PHQ-9, GAD-7)
25. `diagnostic_reports` - Clinical test and imaging reports
26. `diagnostic_report_observations` - Junction table
27. `diagnostic_report_media` - Junction table
28. `imaging_studies` - DICOM imaging metadata
29. `imaging_series` - DICOM series within studies
30. `clinical_documents` - Clinical notes and documents
31. `clinical_document_relations` - Junction table
32. `service_requests` - Orders
33. `procedures` - Completed procedures
34. `advance_directives` - Advance directives and care preferences
35. `provenance` - Data lineage tracking
36. `medical_devices` - UDI tracking

**Care Coordination (7 tables)**:
37. `care_plans` - Formal treatment plans
38. `care_plan_goals` - Junction table
39. `care_plan_conditions` - Junction table
40. `care_teams` - Multi-disciplinary teams
41. `care_team_members` - Team member roles, location, telecom

**Exercise Management (4 tables)**:
42. `exercises` - Exercise library
43. `exercise_prescriptions` - Treatment plans
44. `prescribed_exercises` - Junction table with dosage
45. `exercise_logs` - Patient compliance tracking

**System Tables (1 table)**:
46. `schema_migrations` - Migration tracking (auto-created)

**Total**: 46 tables (100% USCDI v3 compliant, all FHIR-aligned)

### Frontend (Clinician Web App)

**Tech Stack**: Next.js 15, React 19, TailwindCSS, Apollo Client
**Location**: `apps/clinician-web/`
**Deployment**: Vercel

**Key Directories**:
- `src/app/` - Next.js pages (patients, dashboard, ROM)
- `src/components/` - React components (modals, layouts)
- `src/lib/` - Utilities (GraphQL queries, encryption, ROM analysis)
- `src/contexts/` - React contexts (AuthContext)

**Special Features**:
- ROM capture uses MediaPipe Pose (client-side WASM)
- ROM replay uses Three.js for skeleton visualization
- Client-side encryption (AES-256-GCM) for keyframes before transmission
- Protected routes with JWT authentication

**MediaPipe Integration** (Tasks Vision API):
- Core: `src/lib/mediapipe/pose-landmarker.ts` - Singleton PoseLandmarker initialization
- Hook: `src/lib/mediapipe/use-pose-landmarker.ts` - React hook with lifecycle management
- Loads WASM from CDN (jsdelivr.net/@mediapipe/tasks-vision)
- Detects 33 keypoints with confidence scores
- Synchronous detection API (no callbacks)
- Runs entirely client-side (no video transmission)

**Encryption**:
- Location: `src/lib/encryption/keyframe-encryption.ts`
- Web Crypto API implementation
- Encrypts pose keyframes before sending to backend
- Backend stores encrypted (never decrypts)

### Input Validation (Zod)

**Location**: `libs/utils/src/validation/`
**Status**: ✅ **P0 Complete (Auth + Patients)** - Frontend + Backend + Error Handling

**Architecture**:
- Common validators: `validators/common.ts` (email, uuid, phone, dateString, password)
- Domain schemas: `schemas/{domain}.schema.ts` (auth, patient, case, rom, etc.)
- Custom error classes: `libs/utils/src/errors/` (AppError, ValidationError, NotFoundError, AuthenticationError, AuthorizationError)
- Error formatting: `apps/backend/src/error-formatter.ts`

**Usage in Backend Resolvers**:
```typescript
import { CreatePatientSchema } from '@physio-ai/utils';

// In resolver
const input = CreatePatientSchema.parse(args.input); // Throws ZodError if invalid
```

**Usage in Frontend Forms**:
```typescript
import { CreatePatientSchema } from '@physio-ai/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

const {
  register,
  handleSubmit,
  formState: { errors },
} = useForm({
  resolver: zodResolver(CreatePatientSchema),
  mode: 'onSubmit',            // Only validate on submit
  reValidateMode: 'onChange',  // After first submit, real-time validation
});
```

**P0 Validated Forms (Frontend)**:
- Login: `apps/clinician-web/src/app/login/page.tsx`
- Change Password: `apps/clinician-web/src/components/auth/ChangePasswordModal.tsx`
- Create Patient: `apps/clinician-web/src/components/patients/CreatePatientModal.tsx`
- Edit Patient: `apps/clinician-web/src/components/patients/EditPatientModal.tsx`

**P0 Validated Mutations (Backend)**:
- Auth: `authenticate`, `refreshToken`, `changePassword`
- Patients: `createPatient`, `updatePatient`

**Error Handling**:
- ErrorBoundary: `apps/clinician-web/src/components/error/ErrorBoundary.tsx`
  - "Report Error" button (UI only - not hooked up)
  - "Go Home" button (navigates to /dashboard)
  - Development/production modes with stack traces
  - HIPAA compliance notice
- Custom error classes in `libs/utils/src/errors/`:
  - `AppError` - Base class for all app errors
  - `ValidationError` - Zod validation failures with field-level errors
  - `NotFoundError` - Resource not found (404-equivalent)
  - `AuthenticationError` - Authentication failures (401-equivalent)
  - `AuthorizationError` - Permission denied (403-equivalent)

**Test Coverage**: 82 tests passing
- 26 common validator tests
- 21 auth schema tests
- 22 patient schema tests
- 13 repository integration tests

**Testing**: See `TESTING_VALIDATION.md` for manual testing guide

### Authorization & RBAC

**Current Authorization Pattern** (Active in Production):
**Location**: `apps/backend/src/domains/shared/organization-guard.ts`
**Usage**: 101 times across 15 domain resolvers

**Guard Functions**:
- `requireAuth(context)` - Ensures user is logged in
- `requireStaff(context)` - Ensures CLINICIAN or CLINIC_ADMIN role
- `requireClinician(context)` - Ensures CLINICIAN role only
- `requireAdmin(context)` - Ensures CLINIC_ADMIN role only
- `requireOwnerOrStaff(context, resourceUserId, resourceOrgId)` - Patients can only access their own data
- `getOrganizationId(context)` - Multi-tenant isolation helper
- `requireOrganization(user, organizationId)` - Enforce same-org access

**Example Usage in Resolvers**:
```typescript
async createPatient(parent, args, context) {
  const user = requireStaff(context); // Only CLINICIAN or CLINIC_ADMIN
  const organizationId = getOrganizationId(context); // Get user's org

  // Create patient in same organization as user
  return patientRepository.create({ ...args.input, organizationId });
}
```

**RBAC Service** (Planned - Not Currently Active):
**Location**: `libs/auth/src/lib/rbac-service.ts`
**Status**: 🚧 Initialized but not used in resolvers (see file header for details)

**Why RBAC Exists but Isn't Active**:
- Built for future needs (department-level access, custom roles per organization)
- Current 3-role system (PATIENT/CLINICIAN/CLINIC_ADMIN) sufficient for MVP
- organization-guard.ts is simpler and meets current requirements

**When to Activate RBAC** (Triggers):
1. Customer requests for department/team-level permissions
2. Multi-location clinics need provider-location restrictions
3. Different clinician specialties need different access levels
4. SOC 2 / advanced compliance audit requirements
5. Need for time-based or emergency access controls

**Recent Updates**:
- ✅ 2025-11-18: Fixed template variable resolution (`{{user.organizationId}}`)
- ✅ 2025-11-18: Added comprehensive test suite (11 passing tests)
- ✅ 2025-11-18: Added TypeScript config to exclude tests from library build
- ✅ 2025-11-18: Documented migration requirements for future activation

**Migration Needed Before Activation**:
1. Database persistence (currently in-memory)
2. Audit logging integration
3. Security hardening (context validation, template injection protection)
4. Gradual rollout plan with A/B testing

**See**: `epics/backlog/rbac-full-implementation.json` for detailed implementation plan

### Shared Libraries

**@physio-ai/ui**: shadcn/ui-based component library (21 components)
**@physio-ai/types**: Shared TypeScript type definitions
**@physio-ai/utils**: Utility functions + Zod validation schemas
**@physio-ai/auth**: Authentication and RBAC utilities
**@physio-ai/ml**: ML utilities (minimal usage)

## Environment Variables

### Backend (`apps/backend/.env`)
```env
DATABASE_URL=postgresql://user:password@localhost:5432/physio_ai
NODE_ENV=development
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here
```

### Frontend (`apps/clinician-web/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/graphql
```

## Common Issues & Solutions

### "Cannot find module '@physio-ai/types'" or similar workspace errors
```bash
# Rebuild all libraries
npm run build:libs
```

### Database connection failed
```bash
# Check PostgreSQL is running
# Verify DATABASE_URL in apps/backend/.env
# Test connection: psql $DATABASE_URL
```

### GraphQL schema errors
```bash
# Clear Next.js cache
rm -rf apps/clinician-web/.next
npm run dev:web
```

### Workspace not recognized
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## HIPAA Compliance Notes

- All PHI access logged in `audit_logs` table
- Patient data requires `organizationId` check (multi-tenant isolation)
- ROM keyframes encrypted client-side before transmission
- No raw video transmission (keyframes only)
- JWT tokens expire (configurable)
- TLS/HTTPS required for all communication in production

## Testing GraphQL API

1. Start backend: `npm run dev:backend`
2. Open Apollo Sandbox: http://localhost:4000/graphql
3. Get JWT token:
```graphql
mutation {
  authenticate(email: "user@example.com", password: "password") {
    token
    user {
      id
      name
      role
    }
  }
}
```
4. Add Authorization header: `Bearer <your-jwt-token>`
5. Run queries/mutations

## Deployment

### Backend (Render)
- Build command: `bash apps/backend/render-build.sh`
- Start command: `bash apps/backend/render-start.sh`
- Migrations run automatically during build

### Frontend (Vercel)
- Build command: `npm run build:web`
- Output directory: `apps/clinician-web/.next`
- Deploys automatically from `main` branch

## Key Concepts

### Multi-Tenancy
Everything is scoped by `organization_id`. All queries/mutations must filter by the user's organization to prevent cross-tenant data access.

### ROM (Range of Motion) Analysis
- **Capture**: MediaPipe Pose runs in browser, detects 33 keypoints
- **Angle Calculation**: Client-side angle computation (shoulder, knee, etc.)
- **Encryption**: AES-256-GCM encryption before transmission
- **Storage**: Encrypted keyframes in `rom_keyframes` table
- **Replay**: Three.js skeleton visualization after decryption

### Library Build Order Matters
When making changes to libraries, rebuild dependent libraries too:
- Change to `types` → rebuild `auth`
- Change to `utils` → rebuild `ui`

### Feature Gating
Organizations can enable/disable features via `feature-gating-service.ts`. Check feature flags before rendering UI or executing logic.

### Backend Domain Architecture Patterns

**BaseRepository Pattern** (`src/domains/shared/base-repository.ts`):
- Abstract base class providing common CRUD operations
- Enforces multi-tenancy (organization_id filtering)
- Handles entity mapping between DB rows (snake_case) and domain entities (camelCase)
- Each domain repository extends BaseRepository and overrides protected methods:
  - `tableName`: Database table name
  - `mapToEntity()`: Maps database row to domain entity
  - Custom methods for domain-specific queries (e.g., `findByPatient`, `findByClinician`)

**FieldResolvers Helper** (`src/domains/shared/field-resolver-helpers.ts`):
- Provides DataLoader integration for N+1 query prevention
- `FieldResolvers.generic(fieldName, tableName)`: Generic resolver for foreign key relationships
- Automatically handles optional fields (returns null if field is undefined)
- Used in field resolvers to resolve nested relationships (e.g., Patient.assignedClinician, Case.patient)

**Organization Guard** (`src/domains/shared/organization-guard.ts`):
- Auth utilities for resolvers: `requireAuth()`, `requireStaff()`, `getOrganizationId()`, `getUserId()`
- Enforces authentication and authorization
- Ensures multi-tenancy isolation in all resolvers

**Audit Logger** (`src/domains/shared/audit-logger.ts`):
- Centralized HIPAA audit logging
- Methods: `logAccess()`, `logCreate()`, `logUpdate()`, `logDelete()`
- Used in resolvers to log all PHI access and mutations

## Documentation

- **Main Reference**: [PROJECT_STATUS_AND_ROADMAP.md](PROJECT_STATUS_AND_ROADMAP.md)
- **Current Docs**: [documentation/current/](documentation/current/)
- **HIPAA Compliance**: [documentation/current/compliance/](documentation/current/compliance/)
- **ROM Implementation**: [documentation/current/features/rom-analysis/](documentation/current/features/rom-analysis/)
- **Future Roadmap**: [documentation/roadmap/](documentation/roadmap/)

## Epic Management Requirements

**CRITICAL**: When working on assigned stories from the epic system, you MUST update epic status. Epic updates are NOT optional - they are part of completing the work.

**Execution Style**: Work directly in the main conversation thread. Only use sub-agents if explicitly requested by the user. Apply domain expertise based on ticket requirements and user prompts (frontend, backend, etc.).

### Epic Directory Structure

```
epics/
├── active/          # Current roadmap (this quarter/release)
│   └── *.json       # Epic JSON files for active work
├── backlog/         # Future roadmap (next 2-3 quarters)
│   └── *.json       # Epic JSON files for planned work
├── docs/            # Supporting documents for epics
│   ├── {epic-id}/   # Documents organized by epic
│   │   ├── *.md     # Markdown documents (PRDs, specs, notes)
│   │   └── *.pdf    # Other supporting files
│   └── ...
└── archive/         # Completed or cancelled epics (future)
```

**Active Epics**: `epics/active/*.json` - Committed work for current release
**Backlog Epics**: `epics/backlog/*.json` - Planned future work, not yet committed

### Supporting Documents

Epics and stories can reference supporting documents stored in `epics/docs/`:

**Epic-Level Documents** (e.g., PRDs, architecture docs):
```json
{
  "epic": {
    "documents": [
      {
        "title": "Product Requirements Document",
        "path": "patient-mobile-app/prd.md",
        "description": "Detailed PRD for mobile app MVP",
        "addedAt": "2025-11-08T22:50:00.000Z",
        "addedBy": "product-strategy-architect"
      }
    ]
  }
}
```

**Story-Level Documents** (e.g., design mockups, technical specs):
```json
{
  "stories": [
    {
      "documents": [
        {
          "title": "UI Mockups",
          "path": "patient-mobile-app/exercise-mockups.md",
          "description": "Wireframes for exercise prescription screens",
          "addedAt": "2025-11-08T22:50:00.000Z",
          "addedBy": "frontend-architect"
        }
      ]
    }
  ]
}
```

**Document Path Convention**: Relative to `epics/docs/`, organized by epic name or ID.

### Viewing Epics

```bash
# Generate and open dashboard
npm run epic:dashboard

# Or generate without opening
node scripts/epic/generate-dashboard.js
```

**Dashboard Features**:
- **View Toggle**: Radio buttons to switch between Active/Backlog/All epics (instant filtering)
- **Epic Location Badges**: Visual indicators showing whether epic is in active or backlog
- **Document Links**: Clickable links to supporting documents (PRDs, specs, mockups)
- **Filters**: Filter by epic, status, agent, or search term
- **Live Stats**: Automatically update based on selected view

### Before Starting Work (REQUIRED)

1. **Find assigned stories**:
   ```bash
   # Read active epic JSON to find stories to work on
   cat epics/active/*.json
   # Note: Only work on stories in epics/active/ unless explicitly instructed
   # Stories in epics/backlog/ are future work and not yet committed
   ```

2. **Verify story is unblocked**:
   - Check `blockers` array - if not `["None"]` or `[""]` or `[]` or otherwise empty, STOP and alert user

3. **Plan Before Implementation** (REQUIRED):
   Before writing any code, create a detailed plan:

   a. **Read and understand requirements**:
      - Review story description and acceptance criteria
      - Check supporting documents (if any)
      - Understand dependencies and integration points

   b. **Design the solution**:
      - Identify files that will be created/modified
      - Determine the architectural approach
      - Consider edge cases and error scenarios
      - Plan the test strategy

   c. **Present plan to user** for approval:
      ```markdown
      ## Implementation Plan for: [Story Name]

      **Approach**: [High-level strategy]

      **Files to Create**:
      - `path/to/new-file.ts` - [Purpose]

      **Files to Modify**:
      - `path/to/existing-file.ts` - [What changes]

      **Testing Strategy**:
      - Unit tests: [What to test]
      - Integration tests: [If applicable]
      - Manual testing: [How to verify]

      **Estimated Steps**:
      1. [Step 1]
      2. [Step 2]
      3. [Step 3]

      Please review and approve before I begin implementation.
      ```

   d. **Wait for user approval** before proceeding

   **Why this matters**: Planning prevents rework, catches design issues early, and ensures alignment with user expectations

4. **Update story status to "In Progress"** (after plan approval):
   ```json
   {
     "status": "In Progress",  // Changed from "To Do"
     "lastModified": "2025-11-08T12:00:00.000Z",  // Current ISO timestamp
     "syncStatus": "modified"
   }
   ```

5. **Add AI note documenting what you're starting**:
   ```json
   {
     "aiNotes": [
       {
         "timestamp": "2025-11-08T12:00:00.000Z",
         "agent": "claude-code",
         "note": "Starting [Story Name]. Plan: [your specific approach and tasks]."
       }
     ]
   }
   ```

6. **Regenerate dashboard**:
   ```bash
   node scripts/epic/generate-dashboard.js
   ```

### During Work (REQUIRED - Test-Driven Development)

**Follow TDD Principles**:

1. **Write tests FIRST** (before implementation):
   - Write a failing test that defines the desired behavior
   - Ensure the test fails for the right reason
   - Only then write the minimum code to make it pass

2. **Implement incrementally**:
   - Start with the simplest case
   - Add complexity gradually
   - Run tests frequently (after each small change)
   - Refactor when tests are green

3. **Test coverage expectations**:
   - **Backend**: Repository methods, resolvers, validation, multi-tenancy, error cases
   - **Frontend**: Component rendering, user interactions, form validation, error states
   - Aim for comprehensive coverage, not just high percentages

4. **Update progress frequently**:
   Add progress notes to `aiNotes` as you complete sub-tasks:
   ```json
   {
     "timestamp": "2025-11-08T14:30:00.000Z",
     "agent": "claude-code",
     "note": "Completed [sub-task]. Tests: [X passing]. Next: [next sub-task]."
   }
   ```

**TDD Cycle** (Red → Green → Refactor):
```bash
# 1. Write failing test
npm run test:watch

# 2. Implement minimal code to pass
# ... write code ...

# 3. Run test again (should pass)
npm run test:watch

# 4. Refactor (keeping tests green)
# ... improve code ...

# 5. Run all tests before moving to next feature
npm run test:all
```

**Benefits of TDD**:
- Catches bugs early
- Ensures code is testable
- Provides living documentation
- Enables confident refactoring
- Required for HIPAA compliance (test coverage for critical paths)

### After Completing Work and Preparing to Send it for Review (REQUIRED)

1. **Update story status to "Review"**:
   ```json
   {
     "status": "Review",  // Changed from "In Progress"
     "lastModified": "2025-11-08T16:00:00.000Z",
     "syncStatus": "modified"
   }
   ```

2. **Add comprehensive ready for review note to `aiNotes`**:
   ```json
   {
     "timestamp": "2025-11-08T16:00:00.000Z",
     "agent": "claude-code",
     "note": "[Story Name] Ready for Review. Implemented: [specific deliverables]. Tests: [number of tests, all passing?]. Lint/compile: [status]. Commits: [git hashes]."
   }
   ```

3. **Log the change to `localChanges` array**:
   ```json
   {
     "localChanges": [
       {
         "timestamp": "2025-11-08T16:00:00.000Z",
         "agent": "claude-code",
         "field": "status",
         "oldValue": "In Progress",
         "newValue": "Review",
         "notes": "[brief description] Ready for Review. Commit: [git hash]"
       }
     ]
   }
   ```

4. **Regenerate dashboard**:
   ```bash
   node scripts/epic/generate-dashboard.js
   ```

### If You Encounter a Blocker (REQUIRED)

1. **Update status to "Blocked"**
2. **Update blockers array** with specific blocker(s):
   - `"Waiting on BE"` - Backend work needed first
   - `"Waiting on FE"` - Frontend work needed first
   - `"Waiting on Decision"` - Product/architectural decision required
   - Custom description - Be specific

3. **Add detailed AI note**:
   ```json
   {
     "timestamp": "2025-11-08T15:00:00.000Z",
     "agent": "claude-code",
     "note": "BLOCKED: [Detailed description of blocker and what's needed to unblock]."
   }
   ```

4. **Alert the user** to the blocker immediately

### Required Response Template After Completing Epic Work

When completing work on an epic story, you MUST respond with this structure:

```
✅ **Completed: [Story Name]**

**Work Summary**:
- [What was implemented]
- [Key deliverables]
- [Commits: git hashes]

**Epic Update**:
- ✅ Updated `epics/active/[epic-name].json`
- ✅ Changed status: "In Progress" → "Done"
- ✅ Added completion AI note with details
- ✅ Logged to localChanges array
- ✅ Regenerated dashboard

**Test Results**:
```
Tests: [X] passed
Linting: [Clean/Issues]
TypeScript: [Compiled successfully/Errors]
```

**Next Steps**:
[What's next, if anything]
```

### What Happens If You Don't Update Epic Status?

- ❌ User loses visibility into progress
- ❌ Blockers aren't communicated
- ❌ Dashboard shows incorrect status
- ❌ Work appears incomplete even though it's done

**Bottom line: If you completed a story but didn't update the epic, you didn't actually complete the story.**

### Code Review Workflow (For Stories in "Review" Status)

When a story is in "Review" status, perform a thorough code review before marking it "Done":

**Review Checklist**:

1. **Code Quality**:
   - [ ] TypeScript compiles without errors
   - [ ] No `any` types without justification
   - [ ] Proper error handling implemented
   - [ ] Code follows project conventions (naming, file structure)
   - [ ] No console.logs or debug code

2. **Architecture & Patterns**:
   - [ ] **Backend**: Extends BaseRepository, uses FieldResolvers, organization guards, audit logging
   - [ ] **Frontend**: Uses Zod + react-hook-form, shadcn/ui components, proper TypeScript types
   - [ ] Follows domain-driven design patterns
   - [ ] N+1 queries prevented (DataLoaders used)

3. **Security & HIPAA**:
   - [ ] Multi-tenancy enforced (organization_id filtering)
   - [ ] PHI access logged in audit_logs
   - [ ] Input validation with Zod schemas
   - [ ] No sensitive data in error messages
   - [ ] Authentication/authorization checks present

4. **Testing**:
   - [ ] All tests passing
   - [ ] New tests added for new functionality
   - [ ] Edge cases covered
   - [ ] Multi-tenancy isolation tested (for backend)

5. **Accessibility** (Frontend only):
   - [ ] Keyboard navigation works
   - [ ] ARIA labels for icon buttons
   - [ ] Semantic HTML used
   - [ ] Focus indicators visible

**Review Process**:

1. **Read the code changes**:
   - Check git diff or committed files
   - Understand what was implemented
   - Compare against requirements in story description

2. **Run tests and linting**:
   ```bash
   npm run test:all
   npm run lint
   npx tsc --noEmit
   ```

3. **Test locally** (if applicable):
   - Start backend: `npm run dev:backend`
   - Start frontend: `npm run dev:web`
   - Manually test the feature

4. **Provide feedback or approve**:

   **If issues found**:
   - Update status: "Review" → "In Progress"
   - Add detailed aiNote explaining issues
   - Alert user to fix and resubmit

   **If approved**:
   - Update status: "Review" → "Done"
   - Add completion aiNote
   - Log to localChanges
   - Regenerate dashboard

**Approval Template** (when marking "Done"):

```json
{
  "status": "Done",
  "lastModified": "2025-11-09T...",
  "syncStatus": "modified",
  "aiNotes": [
    {
      "timestamp": "2025-11-09T...",
      "agent": "claude-code",
      "note": "✅ Code review complete. All checks passed. Approved and marking as Done. Final status: [X] tests passing, linting clean, TypeScript compiles, architecture patterns followed, HIPAA compliance verified."
    }
  ],
  "localChanges": [
    {
      "timestamp": "2025-11-09T...",
      "agent": "claude-code",
      "field": "status",
      "oldValue": "Review",
      "newValue": "Done",
      "notes": "Code review passed. All quality gates met. Commit: [hash]"
    }
  ]
}
```

**Rejection Template** (if issues found):

```json
{
  "status": "In Progress",
  "lastModified": "2025-11-09T...",
  "syncStatus": "modified",
  "aiNotes": [
    {
      "timestamp": "2025-11-09T...",
      "agent": "claude-code",
      "note": "❌ Code review found issues. Returning to In Progress. Issues: [1] Missing audit logging for PHI access, [2] No multi-tenancy test coverage, [3] TypeScript 'any' types in resolver. Please address and resubmit for review."
    }
  ]
}
```

### Epic Management Workflow Reference

For detailed instructions on epic management, see [.claude/epic-workflow.md](.claude/epic-workflow.md).

---

## FHIR Baseline Implementation (November 2025)

**Status**: Migration 006 created, backend implementation in progress

**Strategic Decision**: Build Forward with Clean Slate Migration
- ✅ Approved: Migration 006 (FHIR baseline refactor)
- ✅ Approved: Keep ROM and integrate with baseline structures
- ✅ Approved: Keep frontend, refactor incrementally
- ✅ Approved: Clinical domain epic organization

**Current Epics** (7 total, 65 stories):

1. **Encounters - Clinical Documentation System** (P0, 14 stories) - In Planning
2. **Conditions - Problem List & Diagnosis Tracking** (P0, 5 stories) - To Do
3. **Allergies & Medications - Patient Safety** (P0, 7 stories) - To Do
4. **Goals - Treatment Goal Tracking** (P1, 6 stories) - To Do
5. **Coverage - Insurance Information** (P1, 6 stories) - To Do
6. **CarePlan & CareTeam - Care Coordination** (P2, 4 stories) - To Do
7. **Functional Assessments - Outcome Measures** (P1, 7 stories) - To Do

**Implementation Timeline**: 20 weeks to USCDI v3 compliance (85%+)
- Phase 1 (Weeks 1-3): Backend baseline (Conditions, Allergies, Medications, Encounters, Goals, Coverage)
- Phase 2 (Weeks 4-10): Frontend implementation (all baseline structure UIs)
- Phase 3 (Weeks 11-14): ROM integration + advanced features (CarePlan, CareTeam, Functional Assessments)
- Phase 4 (Weeks 15-20): Testing, polish, production readiness

**Documentation**:
- [EMR-BASELINE-DATA-STRUCTURES-GAP-ANALYSIS.md](EMR-BASELINE-DATA-STRUCTURES-GAP-ANALYSIS.md) - Gap analysis (9 missing structures)
- [documentation/DATABASE-MIGRATIONS-GUIDE.md](documentation/DATABASE-MIGRATIONS-GUIDE.md) - How migrations work
- [documentation/UI-WORKFLOWS-AND-DATA-STRUCTURES.md](documentation/UI-WORKFLOWS-AND-DATA-STRUCTURES.md) - Clinical workflows explained
- [documentation/20-WEEK-IMPLEMENTATION-STRATEGY.md](documentation/20-WEEK-IMPLEMENTATION-STRATEGY.md) - Complete roadmap

**USCDI v3 Compliance Progress**:
- Current: 38% (36/94 data elements)
- After P0 (Conditions + Allergies + Encounters): ~55%
- After P1 (All baseline structures): **85%+** ✅
- Deadline: December 31, 2025 (8-month buffer with 20-week plan)

---

## Feature Flags (Organization-Based)

**Status**: To be implemented in Migration 007/008

**Purpose**: Enable/disable features per organization for gradual rollout and beta testing.

**Planned Feature Flags**:
```typescript
// organizations table
featureFlags: {
  romCaptureEnabled: boolean;      // ROM capture (hide while fixing bugs)
  romReplayEnabled: boolean;       // ROM replay visualization
  functionalAssessmentsEnabled: boolean;  // ODI, LEFS, QuickDASH
  careCoordinationEnabled: boolean;  // CarePlan, CareTeam features
}
```

**Usage in Backend**:
```typescript
// Check feature flag before executing feature logic
const org = await organizationsRepo.findById(organizationId);
if (!org.featureFlags.romCaptureEnabled) {
  throw new Error('ROM capture not enabled for this organization');
}
```

**Usage in Frontend**:
```typescript
// Conditionally render UI based on feature flags
const { organization } = useAuth();

{organization.featureFlags.romCaptureEnabled && (
  <Button onClick={handleCaptureROM}>Capture ROM</Button>
)}
```

**Strategy for ROM**:
- Week 1-10: ROM disabled in production (romCaptureEnabled: false) while building EMR baseline
- Week 11-14: Fix ROM bugs, integrate with new schema (observations + media_attachments)
- Week 15+: Enable for beta clinics, test thoroughly, then broader rollout

---

## Notes for AI Assistants

1. **Always build libs before apps** - Apps depend on compiled library outputs
2. **Migrations are not reversible** - Test thoroughly before deploying
3. **ML service is archived** - ROM now runs client-side with MediaPipe
4. **HIPAA matters** - Always consider audit logging and encryption for PHI
5. **Multi-tenancy is critical** - Never query across organizations
6. **Modular architecture** - Backend uses domain-driven design; each domain has types, schema, repository, resolvers, and tests
7. **Use BaseRepository** - All new repositories should extend BaseRepository for consistency
8. **Use FieldResolvers.generic()** - For N+1 prevention in nested field resolvers
9. **Epic management is mandatory** - Always update epic status when working on assigned stories; only work on `epics/active/` unless explicitly told otherwise
