# Physio AI - Comprehensive Project Status & Roadmap

**Last Updated**: February 2, 2025
**Status**: Active Development - MVP Phase + Architecture Refactoring
**Architecture**: npm Workspaces Monorepo (formerly NX)

---

## 📋 Table of Contents

1. [Current State - What's Built](#current-state---whats-built)
2. [Architecture Overview](#architecture-overview)
3. [Feature Implementation Status](#feature-implementation-status)
4. [Future Roadmap](#future-roadmap)
5. [Repository Quirks & Tips](#repository-quirks--tips)
6. [Documentation Cleanup Needed](#documentation-cleanup-needed)

---

## 🎯 Current State - What's Built

### **Core Infrastructure** ✅ COMPLETE

#### **Backend (GraphQL API)**
- **Tech Stack**: Node.js, Express, Apollo Server, PostgreSQL
- **Architecture**: Simplified MVP with 3-role RBAC (CLINICIAN, CLINIC_ADMIN, PATIENT)
- **Status**: Production-ready, deployed on Render
- **Location**: `apps/backend/`

**What's Implemented:**
- ✅ GraphQL schema with 10 core tables (MVP architecture)
- ✅ JWT-based authentication with refresh tokens
- ✅ HIPAA-compliant audit logging
- ✅ Password hashing with bcrypt
- ✅ CORS configuration for Vercel/Render
- ✅ Database migrations system (`migrate-database.js`)
- ✅ Feature gating service (organizations can enable/disable features)

**Key Files:**
- `src/schema.ts` - Modular GraphQL schema (combines domain schemas)
- `src/resolvers.ts` - Modular resolvers (merges domain resolvers)
- `src/domains/` - Domain-driven architecture (organizations, appointments, audit, auth)
- `src/auth.ts` - Authentication middleware
- `src/database/db.ts` - PostgreSQL connection
- `migrations/` - SQL migration files
- ~~`src/schema-mvp.ts`~~ - Legacy monolithic schema (being phased out)
- ~~`src/resolvers-mvp.ts`~~ - Legacy monolithic resolvers (being phased out)

#### **Frontend (Clinician Web App)**
- **Tech Stack**: Next.js 15, React 19, TailwindCSS, Apollo Client
- **Architecture**: Server-side rendering, protected routes
- **Status**: Active development
- **Location**: `apps/clinician-web/`

**What's Implemented:**
- ✅ Authentication flow (login, JWT management)
- ✅ Protected route system
- ✅ Patient management (CRUD operations)
- ✅ Patient detail page with complete data view
- ✅ Dashboard skeleton
- ✅ Shared UI component library (`@physio-ai/ui`)
- ✅ ROM capture with MediaPipe Pose
- ✅ ROM replay with encrypted keyframes
- ✅ GraphQL client configuration

**Key Files:**
- `src/app/` - Next.js pages (patients, dashboard, ROM)
- `src/components/` - React components (modals, layouts)
- `src/lib/` - Utilities (GraphQL queries, encryption, ROM analysis)

#### **Database Schema** ✅ MVP COMPLETE

**10 Core Tables:**
1. `organizations` - Multi-tenant isolation
2. `users` - Clinicians, admins, patients
3. `patients` - Patient demographics & medical history
4. `cases` - Episodes of care (insurance tracking)
5. `rom_sessions` - Range of motion assessments
6. `rom_keyframes` - Encrypted pose data (NEW - HIPAA compliant)
7. `exercises` - Exercise library
8. `exercise_prescriptions` - Treatment plans
9. `exercise_logs` - Patient compliance tracking
10. `appointments` - Scheduling data
11. `audit_logs` - HIPAA compliance logging

**Migrations:**
- `001_fresh_mvp_schema.sql` - Initial 10-table schema
- `002_add_cases_table.sql` - Added cases/episodes of care
- `003_add_rom_keyframes.sql` - Added encrypted keyframe storage

---

### **Backend Architecture Refactoring** 🎯 PHASE 2 - IN PROGRESS

**Status**: Foundation domains integrated into live server
**Goal**: Migrate from monolithic schema/resolvers to modular domain architecture

#### ✅ Completed (Phase 2.1 - Foundation Domains):

**Modular Domain Structure Created:**
- `src/domains/` - Organized by business domain (DDD pattern)
- Each domain self-contained: types, repository, resolvers, schema, tests
- Consistent patterns: BaseRepository, guards, audit logging

**4 Foundation Domains Migrated & Integrated:**

1. **Organizations Domain** (`src/domains/organizations/`)
   - ✅ 21 tests passing
   - Admin-only access with `requireAdmin` guard
   - Custom repository (no org filtering for org queries)

2. **Appointments Domain** (`src/domains/appointments/`)
   - ✅ 15 tests passing
   - Full CRUD with multi-tenancy
   - Field mapping for updates

3. **Audit Domain** (`src/domains/audit/`)
   - ✅ 14 tests passing
   - Read-only repository (immutable logs)
   - HIPAA compliance with PHI tracking
   - Risk level assessment

4. **Auth Domain** (`src/domains/auth/`)
   - ✅ 12 tests passing
   - Authentication resolvers: `me`, `authenticate`, `refreshToken`, `logout`, `changePassword`
   - Delegates to HIPAAAuthService

**Integration Complete:**
- ✅ `schema.ts` - Combines base schema + domain schemas
- ✅ `resolvers.ts` - Merges all domain resolvers
- ✅ `main.ts` - Updated to use modular code
- ✅ All 237 tests passing
- ✅ Server running with new architecture

**Shared Infrastructure:**
- ✅ `BaseRepository<T>` - Generic CRUD with multi-tenancy
- ✅ `OrganizationGuard` - Auth helpers (requireAuth, requireAdmin, etc.)
- ✅ `AuditLogger` - Standardized audit logging
- ✅ `FieldResolverHelpers` - Relationship loading with DataLoaders
- ✅ Custom errors - Domain-specific error types

**Test Coverage Added:** 62 new tests (237 total)

#### 📋 Remaining (Phase 2.2-2.4 - Core Clinical Domains):

**Next Domains to Migrate:**
- [ ] Users domain
- [ ] Patients domain
- [ ] Cases domain (episodes of care)
- [ ] ROM Sessions domain
- [ ] ROM Keyframes domain
- [ ] Exercises domain
- [ ] Exercise Prescriptions domain

**Once Complete:**
- [ ] Remove old `schema-mvp.ts` and `resolvers-mvp.ts`
- [ ] Full modular architecture across all domains
- [ ] Easier to maintain and extend
- [ ] Better test coverage and organization

---

### **Feature: ROM Analysis (Range of Motion)** 🚀 IN PROGRESS

**Status**: Core functionality complete, testing phase  
**Implementation**: Client-side MediaPipe Pose, encrypted keyframe storage

#### ✅ What's Working:

1. **Real-Time Pose Detection**
   - MediaPipe Pose running in browser (no server processing)
   - 33 keypoint detection with confidence scores
   - Location: `apps/clinician-web/src/lib/mediapipe/use-pose-detector.ts`

2. **Angle Calculation**
   - Shoulder flexion/extension angles
   - Data-driven movement configurations
   - Location: `apps/clinician-web/src/lib/rom/angle-calculator.ts`
   - Config: `apps/clinician-web/src/lib/rom/movement-config.ts`

3. **Automatic Movement Detection**
   - Detects starting pose automatically
   - Tracks movement through completion
   - Auto-stops when movement finished
   - Visual feedback (skeleton colors change with state)

4. **Client-Side Encryption**
   - AES-256-GCM encryption before transmission
   - Web Crypto API implementation
   - Location: `apps/clinician-web/src/lib/encryption/keyframe-encryption.ts`

5. **Encrypted Storage**
   - Keyframes stored in `rom_keyframes` table
   - IV, salt, and version stored separately (standard practice)
   - HIPAA-compliant design (no raw video transmission)

6. **ROM Capture Modal**
   - Full UI for capturing ROM assessments
   - Real-time skeleton overlay
   - Quality indicators and state feedback
   - Location: `apps/clinician-web/src/components/rom/ROMCaptureModal.tsx`

7. **ROM Replay Modal**
   - Decrypt and replay captured movements
   - Three.js-based skeleton visualization
   - Location: `apps/clinician-web/src/components/rom/ROMReplayModal.tsx`

8. **Integration with Patient Detail**
   - ROM sessions appear on patient detail page
   - Links to cases (episodes of care)
   - Full SOAP notes integration

#### 🔨 What's Next for ROM:

- [ ] Multi-joint support (knee, hip, ankle)
- [ ] Progress charts and trend analysis
- [ ] Comparison views (left vs right limb)
- [ ] Export reports (PDF for insurance)
- [ ] Buggy scrubber
- [ ] Replay background needs UI revisit
- [ ] Queueing System
- [ ] Full screen capability
- [ ] UI reflow for setup
- [ ] Start/Stop timing is kinda terrible

---

### **Feature: Patient Management** ✅ COMPLETE

**Status**: Production-ready

#### What's Implemented:
- ✅ Patient list view with search/filter
- ✅ Create patient modal
- ✅ Edit patient modal
- ✅ Patient detail page with:
  - Demographics
  - Active cases (episodes of care)
  - ROM sessions with keyframe replay
  - Appointments
  - Exercise prescriptions
  - Exercise logs (compliance tracking)
- ✅ Assign patients to clinicians
- ✅ Medical record number tracking
- ✅ HIPAA-compliant audit logging

**Location**: 
- `apps/clinician-web/src/app/patients/`
- `apps/clinician-web/src/components/patients/`

---

### **Feature: Authentication & Authorization** ✅ COMPLETE

**Status**: Production-ready, HIPAA-compliant

#### What's Implemented:
- ✅ JWT-based authentication
- ✅ Refresh token rotation
- ✅ Password hashing (bcrypt)
- ✅ Protected routes (client & server)
- ✅ Session management
- ✅ Context-based auth (React Context)
- ✅ 3-role RBAC (CLINICIAN, CLINIC_ADMIN, PATIENT)

**Location**:
- Backend: `apps/backend/src/auth.ts`
- Frontend: `apps/clinician-web/src/contexts/AuthContext.tsx`
- Middleware: `apps/clinician-web/src/middleware-auth.ts`

---

### **Feature: Shared UI Library** ✅ COMPLETE

**Status**: Production-ready, shadcn/ui-based

#### What's Implemented:
- ✅ 21 reusable UI components
- ✅ TailwindCSS theming
- ✅ AI-specific components (AIButton, AIIndicator)
- ✅ Form components with validation
- ✅ Responsive design patterns

**Components**:
- Button, Card, Dialog, Form, Input, Label
- Select, Table, Tabs, Badge, Alert
- Skeleton (loading states)
- Avatar, Checkbox, Radio, Switch
- Separator, Textarea, Tooltip
- AIButton, AIIndicator, AIActionButton

**Location**: `libs/ui/`

---

### **ML Service (Python)** ⚠️ LEGACY - NOT IN USE

**Status**: Archived (replaced by client-side MediaPipe)

The Python ML service was part of the original mobile app architecture. It's no longer used because:
- ROM analysis now runs entirely client-side in the browser
- MediaPipe Pose provides better accuracy and lower latency
- No video transmission reduces HIPAA compliance complexity

**Location**: `apps/ml-service/` (keep for reference, not active)

---

## 🏗️ Architecture Overview

### **Monorepo Structure**

```
physio-ai/
├── apps/
│   ├── backend/           # Node.js GraphQL API
│   ├── clinician-web/     # Next.js web application
│   └── ml-service/        # Python ML (archived)
├── libs/
│   ├── auth/              # Authentication utilities
│   ├── ui/                # Shared React components
│   ├── types/             # TypeScript type definitions
│   ├── utils/             # Utility functions
│   ├── ml/                # ML utilities (minimal)
│   └── sample-lib/        # Example library
├── scripts/               # Development scripts
└── documentation/         # Project documentation
```

### **Tech Stack**

#### Backend
- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **API**: Apollo GraphQL Server
- **Database**: PostgreSQL 17
- **Auth**: JWT (jsonwebtoken)
- **Password**: bcrypt
- **Deployment**: Render

#### Frontend
- **Framework**: Next.js 15 (React 19)
- **Styling**: TailwindCSS
- **API Client**: Apollo Client
- **AI/ML**: MediaPipe Pose (WASM)
- **3D Rendering**: Three.js
- **Encryption**: Web Crypto API
- **Deployment**: Vercel

#### DevOps
- **Package Manager**: npm workspaces
- **Version Control**: Git with pre-push hooks
- **CI/CD**: Render (backend), Vercel (frontend)
- **Testing**: Jest (configured, not fully implemented)

---

## 📊 Feature Implementation Status

### **Phase 1: MVP Foundation** (Current Phase)

| Feature | Status | Progress | Notes |
|---------|--------|----------|-------|
| **Patient Records/EMR** | ✅ Complete | 100% | CRUD, detail view, audit logs |
| **ROM Analysis** | 🚧 Testing | 85% | Core complete, needs charts/export |
| **Authentication** | ✅ Complete | 100% | JWT, RBAC, HIPAA-compliant |
| **Clinician Dashboard** | 🔨 In Progress | 30% | Skeleton exists, needs widgets |
| **Exercise Prescription** | 🚧 In Progress | 85% | Clinician side complete, patient portal MVP in progress |
| **Database & Migrations** | ✅ Complete | 100% | 10 tables, 3 migrations |
| **UI Component Library** | ✅ Complete | 100% | 21 components, documented |

### **Phase 2: Growth Features** (Planned)

| Feature | Status | Priority | Est. Effort |
|---------|--------|----------|-------------|
| **Scheduling** | 📋 Planned | Medium | 5-6 weeks |
| **SOAP Notes (AI)** | 📋 Planned | Medium | 6-8 weeks |
| **Patient Portal** | 📋 Planned | Medium | 6-7 weeks |
| **Session Summaries** | 📋 Planned | Low | 4-5 weeks |

### **Phase 3: Scale & Revenue** (Future)

| Feature | Status | Priority | Est. Effort |
|---------|--------|----------|-------------|
| **Billing System** | 📋 Planned | Low-Medium | 8-10 weeks |
| **Insurance Interfacing** | 📋 Planned | Low | 12+ weeks |

---

## 🚀 Future Roadmap

### **Immediate Priorities (Next 30-60 Days)**

1. **Complete ROM Analysis MVP**
   - [ ] Add progress charts (trend analysis over time)
   - [ ] Export ROM reports (PDF generation)
   - [ ] Normal range overlays on visualization
   - [ ] Multi-joint support (knee, hip, ankle)
   - [ ] Clinical validation testing

2. **Clinician Dashboard**
   - [ ] Today's appointments widget
   - [ ] Patient list with quick actions
   - [ ] ROM session summary
   - [ ] Quick stats (active patients, pending tasks)

3. **Exercise Prescription UI**
   - [ ] Exercise library browser
   - [ ] Prescription creation modal
   - [ ] Assignment to patients
   - [ ] Display on patient detail page

4. **Testing & Quality**
   - [ ] Write unit tests for critical paths
   - [ ] E2E testing with Playwright
   - [ ] HIPAA compliance audit
   - [ ] Performance optimization

### **Mid-Term Goals (3-6 Months)**

1. **Patient Portal**
   - Patient-facing dashboard
   - View ROM progress
   - Exercise compliance tracking
   - Appointment management

2. **AI-Enhanced Features**
   - AI-generated SOAP notes
   - Automated session summaries
   - Clinical insights from ROM trends

3. **Scheduling System**
   - Calendar integration
   - Appointment booking
   - Reminder notifications
   - No-show tracking

### **Long-Term Vision (6-12 Months)**

1. **Billing & Revenue Cycle**
   - CPT code management
   - Claims generation
   - Payment tracking
   - Insurance verification

2. **Advanced ROM Features**
   - Gait analysis
   - Balance testing
   - Functional movement screening
   - Predictive analytics

3. **Platform Expansion**
   - Mobile app (React Native)
   - EMR integrations (Epic, Cerner)
   - Wearable device integration
   - Multi-language support

---

## 🔧 Repository Quirks & Tips

### **1. Database Migrations**

**How it works:**
- Migrations are in `apps/backend/migrations/`
- Numbered sequentially: `001_`, `002_`, `003_`
- Script: `apps/backend/migrate-database.js`

**Running migrations:**
```bash
# Automatic (runs during build)
npm run build:backend

# Manual
node apps/backend/migrate-database.js
```

**Adding a new migration:**
1. Create `00X_description.sql` in `migrations/`
2. Use sequential numbering
3. Test locally first
4. Migrations run alphabetically (no tracking table yet)

**⚠️ Important**: Migrations are NOT reversible. Always test on a dev database first.

### **2. Scripts Directory**

**Location**: `/scripts/`

**Available scripts:**
- `setup-git-hooks.sh` - Install pre-push hooks
- `pre-push-hook.sh` - TypeScript compilation check
- `create-mock-data.js` - Generate test data (not yet implemented)
- `generate-mvp-mock-data.js` - MVP test data generator

**Usage:**
```bash
# Setup git hooks (run once after cloning)
npm run setup:hooks

# Hooks automatically run on git push
# Blocks push if TypeScript has errors
```

**Note**: Pre-push hooks don't run tests (require database). Run tests manually before deploying.

### **3. npm Workspaces (not NX anymore!)**

**We migrated from NX to npm workspaces** for simplicity.

**Building libraries:**
```bash
# Build all libraries
npm run build:libs

# Build specific library
npm run build --workspace=@physio-ai/ui
```

**Important**: Libraries must be built before apps can use them. The build order matters:
1. `types` (no dependencies)
2. `utils` (no dependencies)
3. `auth` (depends on types)
4. `ui` (depends on utils)
5. `ml` (no dependencies)
6. `sample-lib` (example)

**Automatic builds:**
- `npm run build:backend` - Builds libs first
- `npm run build:web` - Builds libs first

### **4. Environment Variables**

**Backend** (`apps/backend/.env`):
```env
DATABASE_URL=postgresql://user:password@localhost:5432/physio_ai
NODE_ENV=development
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here
```

**Frontend** (`apps/clinician-web/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/graphql
```

**Production:**
- Backend: Set env vars in Render dashboard
- Frontend: Set in Vercel dashboard (NEXT_PUBLIC_* vars)

### **5. Development Workflow**

**Starting development:**
```bash
# Terminal 1: Backend
npm run dev:backend

# Terminal 2: Frontend
npm run dev:web

# Backend runs on: http://localhost:4000/graphql
# Frontend runs on: http://localhost:3000
```

**Common issues:**

**"Cannot find module '@physio-ai/types'"**
```bash
# Rebuild libraries
npm run build:libs
```

**"Database connection failed"**
```bash
# Check PostgreSQL is running
# Verify DATABASE_URL in apps/backend/.env
# Test connection: psql $DATABASE_URL
```

**"GraphQL schema errors"**
```bash
# Clear Apollo cache
rm -rf apps/clinician-web/.next
npm run dev:web
```

### **6. Testing (Partially Configured)**

**Jest is configured but tests are minimal.**

```bash
# Run all tests (if they exist)
npm run test

# Run specific workspace tests
npm run test --workspace=@physio-ai/backend
```

**TODO**: Write comprehensive test suite.

### **7. Deployment**

**Backend (Render):**
- Build: `bash apps/backend/render-build.sh`
- Start: `bash apps/backend/render-start.sh`
- Migrations run automatically during build
- Deployed to: https://physio-ai-backend.onrender.com

**Frontend (Vercel):**
- Build: `npm run build:web`
- Output: `apps/clinician-web/.next`
- Deployed automatically from `main` branch
- Deployed to: Vercel URL (configure in Vercel dashboard)

### **8. GraphQL Schema**

**Schema is in**: `apps/backend/src/schema-mvp.ts`

**Testing queries:**
1. Open Apollo Sandbox: http://localhost:4000/graphql
2. Add auth header:
   ```json
   {
     "Authorization": "Bearer <your-jwt-token>"
   }
   ```
3. Run queries

**Getting a JWT token:**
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

### **9. HIPAA Compliance**

**Key points:**
- All PHI in `audit_logs` table
- Patient data requires `organizationId` check
- ROM keyframes encrypted client-side
- No raw video transmission
- JWT tokens expire (configurable)

**Audit logging**: Automatically logs all patient data access in `audit_logs` table.

### **10. ROM Capture Specifics**

**MediaPipe CDN Loading:**
- Uses CDN for WASM files (not bundled)
- Config: `apps/clinician-web/src/lib/mediapipe/use-pose-detector.ts`
- If CDN fails, capture won't work

**Camera requirements:**
- 720p minimum, 1080p recommended
- 30 FPS for smooth tracking
- Good lighting required
- 6-8 feet distance from camera

**Encryption flow:**
1. Capture frames in browser (MediaPipe)
2. Calculate angles client-side
3. Buffer frames (every N frames)
4. Encrypt with Web Crypto API (AES-256-GCM)
5. Send encrypted payload to backend
6. Backend stores encrypted (never decrypts for storage)
7. Frontend decrypts for replay only

---

## 🗂️ Documentation Structure

### **✅ Cleanup Complete!** (January 23, 2025)

Documentation has been reorganized for clarity and maintainability.

### **New Structure:**

```
physio-ai/
├── PROJECT_STATUS_AND_ROADMAP.md      # ⭐ Main reference doc
├── README.md                          # Quick start guide
│
├── documentation/
│   ├── current/                       # 🎯 ACTIVE DOCUMENTATION
│   │   ├── README.md                  # Index of current docs
│   │   ├── features/
│   │   │   ├── rom-analysis/          # 10 ROM implementation docs
│   │   │   └── feature-gating.md
│   │   ├── compliance/
│   │   │   ├── rbac-and-hipaa.md      # MVP RBAC & HIPAA
│   │   │   ├── hipaa-checklist.md     # Compliance checklist
│   │   │   └── schema-hipaa-validation.md
│   │   ├── deployment/
│   │   │   ├── ci-cd-guide.md         # GitHub Actions setup
│   │   │   └── production-guide.md    # Production deployment
│   │   ├── architecture/              # (Coming soon)
│   │   └── development/               # (Coming soon)
│   │
│   ├── roadmap/                       # 🚀 FUTURE PLATFORM PHASES
│   │   ├── features-core/             # Core feature plans
│   │   ├── features-ai-assisted/      # AI feature plans
│   │   └── enterprise architectures   # Scaling docs
│   │
│   └── archive/                       # 📦 HISTORICAL REFERENCE
│       ├── mobile-app-phase/          # 65 legacy files (archived)
│       ├── nx-migration/              # NX docs (archived)
│       └── completed-migrations/      # Database & GraphQL migrations
```

### **Benefits Achieved:**

- ✅ **Reduced confusion**: Outdated docs clearly separated
- ✅ **Improved navigation**: Clear hierarchy and index files
- ✅ **Preserved history**: All docs archived (nothing deleted)
- ✅ **Better maintenance**: Easy to find and update current docs

### **Documentation Locations:**

| Type | Location | Purpose |
|------|----------|---------|
| **Main Overview** | `PROJECT_STATUS_AND_ROADMAP.md` | Complete project status |
| **Current Docs** | `documentation/current/` | Active, accurate documentation |
| **Roadmaps** | `documentation/roadmap/` | Future platform phases |
| **Archive** | `documentation/archive/` | Historical reference |

### **Quick Access:**

- 📖 [Current Documentation Index](documentation/current/README.md)
- 🚀 [Feature Roadmap](documentation/roadmap/features-core/00-feature-priority-ranking.md)
- 🔧 [ROM Analysis Docs](documentation/current/features/rom-analysis/)
- 🔒 [HIPAA Compliance](documentation/current/compliance/)
- 📦 [Deployment Guides](documentation/current/deployment/)

---

## 📈 Success Metrics (Current)

### **MVP Goals:**
- ✅ 3-role RBAC system functional
- ✅ Patient CRUD operations working
- ✅ ROM capture with client-side encryption
- ✅ GraphQL API deployed to production
- 🔨 ROM replay and visualization (in testing)
- 🔨 Clinician dashboard MVP

### **Performance Targets:**
- Backend API: <200ms response time ✅
- Frontend page load: <2s ✅
- ROM capture: 15-30 FPS (achievable with good hardware)
- Database queries: <100ms ✅

### **HIPAA Compliance:**
- ✅ All PHI encrypted at rest
- ✅ TLS/HTTPS for all communication
- ✅ Audit logging for all PHI access
- ✅ Role-based access control
- ✅ JWT expiration and refresh tokens
- ✅ No raw video transmission (keyframes only)

---

## 🎓 Learning Resources

### **For New Developers:**

1. **Start here**: Read this file!
2. **Setup**: Follow README.md for initial setup
3. **Architecture**: Read `SIMPLIFIED_MVP_RBAC_HIPAA.md`
4. **ROM System**: Read `features-ai-assisted/rom-generated-notes/ROM_MODULAR_ARCHITECTURE.md`
5. **GraphQL**: Explore `apps/backend/src/schema-mvp.ts`

### **Key Concepts to Understand:**

1. **Multi-tenancy**: Everything scoped by `organization_id`
2. **HIPAA**: Why encryption and audit logs matter
3. **GraphQL**: How queries/mutations work
4. **MediaPipe**: How pose detection works
5. **npm Workspaces**: How monorepo sharing works

---

## 🚨 Known Issues & Limitations

### **1. MediaPipe WASM Loading**
- Relies on CDN (unpkg.com)
- Can fail if CDN is down
- **Fix**: Bundle WASM files locally (future)

### **2. No Automated Tests**
- Jest configured but minimal tests written
- **Fix**: Write comprehensive test suite

### **3. ROM Replay Performance**
- Three.js can be slow on low-end devices
- **Fix**: Optimize rendering, add quality settings

### **4. Migration System**
- No rollback mechanism
- No migration tracking table
- **Fix**: Implement proper migration framework

### **5. Error Handling** ✅ P0 COMPLETE

**Status**: Structured error handling implemented for P0 domains (Auth + Patients)

**Completed:**
- ✅ Custom error classes (`AppError`, `ValidationError`, `NotFoundError`, `AuthenticationError`, `AuthorizationError`)
- ✅ GraphQL error formatter with structured error codes and field-level validation errors
- ✅ Frontend ErrorBoundary component with "Report Error" and "Go Home" buttons
- ✅ Field-level validation errors in all P0 forms
- ✅ Server error display in forms (login, change password, patient CRUD)

**Location**:
- Backend: `apps/backend/src/error-formatter.ts`
- Error classes: `libs/utils/src/errors/`
- Frontend: `apps/clinician-web/src/components/error/ErrorBoundary.tsx`

**Remaining Work**:
- [ ] Hook up "Report Error" button to error reporting service (Sentry/LogRocket)
- [ ] Extend error handling to P1/P2 domains
- [ ] Add toast notifications for non-blocking errors (sonner library)

---

## 📞 Contact & Support

For questions about this codebase:
- Review this document first
- Check relevant docs in `documentation/current/`
- Review code comments in key files
- Test locally before asking

---

## 📅 Document History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | Jan 23, 2025 | Initial comprehensive analysis |
| 1.1 | Jan 23, 2025 | Updated after documentation cleanup completion |

---

**🎉 You're now up to speed on the Physio AI project!**

Use this document as your source of truth for understanding where we are and where we're going.

