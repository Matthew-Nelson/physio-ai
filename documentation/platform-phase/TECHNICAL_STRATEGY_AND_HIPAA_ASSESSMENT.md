# Technical Strategy and HIPAA Assessment
## Physio AI Platform Readiness Evaluation

*Assessment from business decision makers and technical leadership*

---

## Executive Summary

Your team has built a strong, practical foundation with production-capable technology stack and working ML pipeline. This document provides concrete technical design decisions and prioritized engineering roadmap to achieve HIPAA compliance and platform readiness for enterprise deployment.

---

## 1. Current State Assessment

### ✅ **Strengths (What You Have)**

- **Production-capable stack**: React Native + GraphQL + Node backend (good separation)
- **Working ML pipeline**: MediaPipe + OpenCV/FFmpeg + FastAPI (proven end-to-end pose extraction)
- **UX**: Camera + skeleton overlay + feedback — real product feel
- **Small video size optimization** and existing storage + DB flow

### ⚠️ **Major Gaps to Close for Platform & HIPAA Goals**

#### HIPAA Risk
- Current flow uploads raw video to backend → ML service → DB
- This path touches PHI and requires HIPAA-compliant infra, BAAs, logging, encryption, and operational controls

#### Client vs Server Processing
- Currently running heavy processing server-side
- For HIPAA-minimized MVP: shift keypoint extraction to client and only send keypoints/metrics

#### Multi-service Modularity
- Billing, scheduling, messaging, EHR connectors not implemented
- Need domain-specific microservices and event bus

#### Auth / RBAC / Multi-tenancy
- Basic auth only — must add RBAC, tenant isolation, SSO support, MFA for staff

#### Audit & Monitoring
- No immutable audit logs, SIEM, or access logging required for HIPAA

#### Model Hosting & Data Governance
- Current ML service logs and stores keyframes
- Must control logging, PII in logs, and model data retention

#### Operational Compliance
- BAAs with cloud and vendors, pen testing, employee training, incident response, and policy documentation are missing

#### Scaling & Infra Hardening
- Render.com is convenient but likely won't meet enterprise/BaaS HIPAA expectations (check BAAs)

---

## 2. Concrete Technical Design Changes & Decisions

### A. Nx Monorepo Architecture

#### **High-Level Intent**
- Keep existing React Native app (patient use) mostly untouched as a "data producer"
- Build new clinician-facing web app for therapists to:
  - Record or upload range of motion sessions using two synchronized webcams
  - Automatically analyze movement via 3D triangulation of keypoints
  - View angle plots, generate ROM measurements, and attach them to SOAP notes
  - Eventually integrate with scheduling, billing, and EHR functions
- Centralize all projects in one Nx monorepo for consistent standards and tooling

#### **Nx Monorepo Structure**
```
/physio-ai/
├── /apps
│   ├── /mobile-client           → existing React Native + Expo app
│   ├── /clinician-web           → new React + Next.js web portal
│   └── /api-gateway             → GraphQL + Express (Node)
├── /libs
│   ├── /ui                      → shared UI components (React/React Native cross-platform)
│   ├── /types                   → TypeScript types/interfaces for API models
│   ├── /data-access             → GraphQL hooks, Apollo client configs
│   ├── /utils                   → validation, math utilities, common constants
│   ├── /ml                      → client-side pose utils (MediaPipe wrappers, triangulation algorithms)
│   └── /auth                    → shared RBAC helpers & auth guard HOCs
└── /tools
    ├── nx.json
    ├── workspace.json
    ├── tsconfig.base.json
    └── project.json (per app)
```

#### **Why Nx Matters**
- **Code sharing**: Shared TS types, GraphQL fragments, and domain models across apps/services
- **Consistent builds & linting**: Enforce code standards across frontend, backend, and ML logic
- **Incremental builds & caching**: Nx detects affected projects; only rebuild what changed
- **Scalable modularity**: Easy to spin up new microservices reusing existing libs
- **Graph-based dependency visualization**: Ensures correct layering (e.g., web app depends on shared libs, not other apps)

### B. Target System Architecture

```
┌───────────────────────────┐
│ Clinician Web App (Next.js)│
│  - Dual camera interface   │
│  - Real-time 3D ROM calc   │
│  - SOAP note editor (AI)   │
└──────────┬────────────────┘
           │ GraphQL/Apollo
           ▼
┌───────────────────────────┐
│ API Gateway (Express + GQL)│
│  - AuthN/AuthZ (Cognito)   │
│  - Routes to ML service    │
│  - Handles patient/clinic  │
└──────────┬────────────────┘
           │ REST/HTTPS
           ▼
┌────────────────────────────────┐
│ ML Service (Python/FastAPI)     │
│  - MediaPipe pose extraction     │
│  - Stereo triangulation (OpenCV) │
│  - Range-of-motion computation   │
└──────────┬──────────────────────┘
           │
           ▼
┌──────────────────────────────────┐
│ Database (PostgreSQL)             │
│  - Patients, Sessions, ROM data    │
│  - Clinic users, Auth sessions     │
└──────────────────────────────────┘
```

### C. Dual Camera (Web) ROM Analysis Flow

1. **Clinician logs into clinician-web** (Next.js/Apollo)
2. **Web app connects to two webcams** (front + side)
3. **WebRTC synchronization** ensures timestamps aligned; capture frames simultaneously
4. **Local (client-side)**: MediaPipe runs on both streams → 2D keypoints extracted per frame
5. **Triangulation**:
   - Client combines two sets of 2D keypoints to compute 3D positions using known camera calibration matrices
   - 3D ROM metrics (joint angles, max/min, velocity) computed locally
   - Only numeric metrics and keypoint data are uploaded to the backend
6. **Backend** stores results and/or refines analysis server-side if necessary
7. **Clinician sees**:
   - 3D playback
   - Numeric ROM charts
   - Option to attach session to SOAP note

#### **✅ HIPAA Benefit**
No raw video leaves the clinician's machine; only derived data (keypoints/metrics) is transmitted — drastically reducing PHI risk.

### D. Web App Technical Stack

#### **Clinician Web (apps/clinician-web)**
- **Framework**: Next.js 15 (React 19, TypeScript)
- **State/Data**: Apollo Client, connected to GraphQL Gateway
- **Camera/Video**: WebRTC + MediaPipe + OpenCV.js
- **UI**: shadcn/ui + Tailwind (reuse patterns from mobile if possible)
- **Build**: Nx orchestrated build target; uses @nrwl/next plugin

#### **AI-Assisted SOAP Notes (Server)**
- **Service Type**: Node (Express + OpenAI-compatible LLM endpoint or self-hosted model)
- **Data Input**: text-based ROM results, clinician notes
- **Output**: structured SOAP sections (Subjective, Objective, Assessment, Plan)
- **HIPAA compliance**: self-hosted model in secure VPC (no external API unless under BAA)
- **Shared schema**: libs/types/soap.ts

### E. HIPAA-Safe Data Flow (Two Parallel Options)

#### **Option 1: MVP-Minimizing-HIPAA Approach (Recommended Initially)**

- Move MediaPipe pose/keypoint extraction to the client (React Native)
- Client computes angles & simple metrics and only sends pseudonymized keypoints/metrics to backend
- **No raw video, no audio, no names transmitted**
- Server stores metrics under an anonymous session ID
- Only map to PHI once a clinic BAA is signed and the clinic explicitly links IDs

#### **Option 2: Enterprise Option (If You Must Process Videos Server-Side)**

- Migrate backend/ML service to HIPAA-compliant cloud and architecture
- VPC, private subnets, encrypted S3, autoscaling GPU cluster
- Sign BAAs with cloud vendor
- Ensure video upload path uses signed URLs, encrypted transit, server-side KMS keys
- Short retention windows with automatic purging

### B. Infrastructure & Vendor Choices (HIPAA-Ready Baseline)

#### Cloud
- Move from Render to AWS/GCP/Azure HIPAA-eligible services for production
- (or use Render only for non-PHI dev)

#### Storage
- S3 (SSE-KMS) + lifecycle policies for purge

#### Compute
- ECS/EKS or SageMaker for model serving (GPU nodes in private subnets)

#### Auth
- Cognito / Auth0 Enterprise with a BAA
- SAML/OIDC SSO for clinics

#### Secrets & Keys
- AWS KMS / Secret Manager

#### Logging & SIEM
- CloudTrail + CloudWatch + Datadog/ELK
- Ensure logs don't contain PHI or redact

#### Messaging
- Twilio (HIPAA tier) or HIPAA-compliant vendor for SMS/email
- Rich with BAAs

#### LLM/ASR
- Self-hosted or Azure OpenAI under BAA
- Do not use public endpoints without a BAA

#### CI/CD
- GitHub Actions + OIDC with least-privilege roles
- Separate dev/stage/prod accounts

### C. Microservices & System Design

Break into bounded contexts:

- **auth** (SSO, RBAC, tenant management)
- **rom** (ROM ingestion, metrics, calibration)
- **ml** (model inference; separate worker pool for heavy jobs)
- **notes** (SOAP generation and storage)
- **scheduling** (appointments)
- **messaging** (reminders)
- **billing** (claims pipeline)
- **payer-adapter** (insurance connectors)
- **analytics** (aggregated dashboards)

**Architecture:**
- Use an API Gateway + GraphQL gateway that routes to domain services
- Use an event bus (SNS/SQS or Kafka) for decoupling
- Example: schedule → messaging → billing

### D. Data Governance & Security Controls

- **Tokenization service**: map anonymized_session_id ↔ patient_id behind strict RBAC and audit
- **Per-tenant KMS keys** for encryption at rest
- **Audit logs** for every access to PHI (who, what, why)
- **Consent management**: explicit stored consent for video/audio storage, messaging, and research use
- **Data retention & purge APIs**: allow clinics to set retention windows and run secure deletion
- **Pen-testing & vulnerability scanning** pipeline; automated dependency scanning

### E. ML Hosting & Telemetry

- Self-hosted inference on secure GPU nodes
- No external API calls that include PHI
- Disable model telemetry that could leak PHI
- **Logging**: redact any PHI in ML logs and ensure logs are only accessible by HIPAA-authorized roles

### F. Client App Changes (React Native)

- Integrate on-device MediaPipe (or Vision Camera plugin + native TensorFlow Lite/CoreML)
- Extract keypoints and compute angles/metrics locally
- Implement explicit consent screen before any camera usage
- Add local ephemeral storage for videos when needed (encrypted at rest)
- Opt-in toggle for uploading
- Battery/perf optimizations for on-device inference

### F. Developer Guidance for Nx Usage

Engineers should follow these principles to maximize Nx's benefits:

#### **1. Shared Libraries, Not Duplication**
- Every domain concept (user, session, ROM metric, SOAP note) should have a corresponding TypeScript interface in `/libs/types`
- Use GraphQL codegen to generate types automatically into `/libs/types`
- Place business logic (validators, angle calculations, helpers) inside `/libs/utils`

#### **2. Uniform UI System**
- Common components (buttons, forms, modals) go in `/libs/ui`
- Export web-only vs native-friendly versions if needed
- Style via Tailwind and/or ShadCN (web) and NativeBase or RN primitives (mobile)

#### **3. Centralized Config**
- `.eslintrc.base.json` and `tsconfig.base.json` enforce common standards
- Use Nx `project.json` to define build/test/lint targets consistently

#### **4. Modular Services**
- Add new backend services (billing, scheduling, etc.) in `/apps` with shared domain logic reused from `/libs`
- Example: `/apps/billing-api` imports `@physio-ai/types` and `@physio-ai/utils`

#### **5. Cross-App GraphQL Consistency**
- Keep a single schema (`/libs/schema.graphql`) used by both web and mobile
- Generate resolvers/types from it across apps

#### **6. Build Caching & Affected Commands**
- Run `nx affected:build` and `nx graph` before deploying to visualize dependencies
- CI/CD uses Nx Cloud for build caching

### G. Triangulation and ML Design Notes

#### **Web Implementation (Client)**
- Use MediaPipe Pose (or PoseLandmarker) on both camera streams
- Triangulation math: Use known baseline distance between webcams and compute 3D coordinates using OpenCV.js:
  ```javascript
  const points3D = cv.triangulatePoints(P1, P2, points1, points2);
  ```
- Output: Compute joint angles from 3D vectors (e.g., hip flexion, knee extension)

#### **Server Optional Refinement**
- Use Python/OpenCV for accuracy improvements post-upload

### H. HIPAA & Compliance Considerations (Web App)

Since the web app runs in a clinic setting:
- Use on-device processing for video & keypoints
- Ensure the app uses HTTPS and short-lived JWTs for authentication
- Store only derived keypoints + metadata on backend
- Add a "Do not upload video" default mode, only enabling upload if explicit consent obtained
- Backend (and any database) must be on a HIPAA-eligible host before production use

---

## 3. Prioritized Engineering Backlog

### **Tier 0 — Critical (Must Do Before Touching PHI)**

#### Switch Client to Extract Keypoints Locally
- **Purpose**: Eliminate PHI uploads for ROM MVP
- **Acceptance**: App uploads only keypoints+angles JSON; no raw video transmitted in baseline flow

#### Implement Anonymized SessionIDs/Tokenization Service
- **Purpose**: Decouple metrics from PHI until clinic BAA signed
- **Acceptance**: Backend stores only anonymized IDs in the ROM DB; tokenization service can resolve only with appropriate RBAC

#### Add Explicit Consent UX
- **Purpose**: Legal & ethical capture for camera/audio
- **Acceptance**: Consent recorded in DB (versioned), toggles for video upload

#### Audit Logging Baseline
- **Purpose**: Record every access to patient-linked data
- **Acceptance**: Immutable audit entries for CRUD operations on PHI or mapping actions

### **Tier 1 — HIPAA Foundation (For Pilot Clinics)**

#### Migrate Production to HIPAA-Eligible Cloud Account
- **Purpose**: Ensure infra is on cloud that will sign BAAs
- **Acceptance**: Architecture documented; BAA in progress with vendor

#### Encrypt at Rest & in Transit, KMS Integration
- **Acceptance**: DB & storage encrypted with per-tenant keys

#### RBAC + SSO + MFA
- **Acceptance**: Clinic staff sign in via SSO; MFA enforced for admin roles

#### Secure ML Hosting / Disable External Telemetry
- **Acceptance**: ML containers run in private subnets; no outgoing PHI to external APIs

### **Tier 2 — Product Features & Platform**

#### SOAP Notes Service
- Self-hosted LLM or HIPAA-L3 provider
- **Acceptance**: Notes generated only inside HIPAA infra; log redaction

#### Scheduling Microservice + Non-PHI Reminders
- **Acceptance**: Non-identifying SMS reminders flow implemented

#### Additional Services
- Messaging service (HIPAA vendor, consent checks)
- Billing prototype (auto-code suggestions, no claims submission)
- Event bus for composability
- EHR connector stub (FHIR)
- Analytics dashboards (non-PHI, aggregated) and PHI dashboards in HIPAA console

### **Tier 3 — Hardening & Enterprise**

- Per-tenant keys & optional VPC isolation for large clients
- Pen test + SOC2 preparation
- Retention & purge automation
- Operational runbook, incident response, employee HIPAA training

---

## 4. Developer Handoff Materials

### Immediate Deliverables

1. **Architecture Decision Record (ADR)** describing the client-first keypoint approach and HIPAA rationale
2. **Sequence diagrams** for ROM capture → keypoint flow and for the end-to-end SOAP note flow (client → auth → notes → EHR)
3. **API contracts** (GraphQL schema + REST endpoints) showing exactly what is PHI vs non-PHI
4. **Data classification doc** mapping each DB field → PHI/non-PHI and retention
5. **Deployment topology**: IaC Terraform modules for prod/stage/dev and secure env variables
6. **Security checklist** for PR reviews (e.g., "no PHI in logs, no dev secrets committed")
7. **SLA/security expectations doc** for sales/pilot discussions

---

## 5. Validation Plan (Clinical + Technical)

### ROM Accuracy Validation
- Compare client-extracted angle vs goniometer on N patients
- Record error distribution

### End-to-End Pilot
- 1 clinic (sign BAA): validate SOAP fidelity, recovery of metrics, clinician workflow

### Performance Testing
- Load test ML pipeline and billing/scheduling flows
- Simulate multi-clinic scale

### Privacy Review
- Ensure crash logs, analytics, and third-party SDKs do not leak PII/PHI

---

## 6. Operational & Compliance Checklist

### Must-Have Before Pilots with PHI

- [ ] Signed BAAs with cloud provider and any vendor touching PHI (messaging, hosting, EHR connector)
- [ ] Documented risk assessment and remediation plan
- [ ] Audit logging and retention policies
- [ ] Employee HIPAA training certificates
- [ ] Incident response plan and breach notification templates
- [ ] Pen testing scheduled before enterprise onboarding

---

## 7. Recommended Short-Term Tactical Moves

### ✅ **Do Immediately**

- **Stop uploading raw video** to non-HIPAA infra for real patients
- **Switch to client-only keypoint upload flow** for existing users
- **Start vendor BAA conversations** with your cloud provider and messaging vendors now (procurement can take weeks)
- **Build the tokenization service early** — it's cheap and makes testing/iterating safer

### ❌ **Don't Do**

- Use public LLM/ASR endpoints for PHI until a BAA is in place

---

## 8. Example GraphQL Mutation (Privacy-First)

Use this exact pattern in your schema for ROM upload:

```graphql
mutation UploadKeypoints($sessionId: ID!, $deviceMeta: JSON!, $keypoints: JSON!, $angles: JSON!, $consent: ConsentInput!) {
  uploadKeypoints(input: {
    sessionId: $sessionId,
    deviceMeta: $deviceMeta,
    keypoints: $keypoints,
    angles: $angles,
    consent: $consent
  }) {
    status
    analysisId
  }
}
```

**Notes:**
- `sessionId` is a pseudonym unless BAA exists
- `consent` must include `videoStored` and `audioStored` booleans

---

## 9. Next Steps for the Engineering Team

| Priority | Task | Description | Owner |
|----------|------|-------------|-------|
| 1 | Set up Nx monorepo | Scaffold repo with existing mobile app + new Next.js web app + shared libs | Infra Lead |
| 2 | Create clinician-web app | Basic layout, auth flow, and dual webcam feed | Frontend Lead |
| 3 | Implement MediaPipe dual feed capture | Two webcams, calibration, local keypoint extraction | ML Engineer |
| 4 | Triangulation + angle calculation (client) | Compute 3D joint data and ROM metrics | ML Engineer |
| 5 | Upload metrics to backend | Define GraphQL schema for ROM results | Backend Lead |
| 6 | Add AI SOAP Notes Service | Prototype internal LLM microservice | AI Engineer |
| 7 | Deploy GraphQL Gateway | Unified entrypoint for all services | Backend Lead |
| 8 | Integrate Nx Cloud CI/CD | Add caching, linting, build rules | DevOps |
| 9 | HIPAA compliance checklist | Encryption, BAA vendors, access logging | Ops Lead |

## 10. Immediate Action Items for Tech Leads

### Priority Tasks
1. **Set up Nx monorepo** - Migrate existing mobile app and scaffold new web app
2. **Client keypoint extraction integration** - Move MediaPipe processing to client-side
3. **Tokenization service** - Decouple metrics from PHI
4. **Consent UX** - Implement explicit consent screens
5. **Vendor BAA kickoff** - Start conversations with cloud and messaging vendors

### Deliverables
- **ADR, API spec, and sequence diagrams** to the engineering team as their immediate spec
- **Nx monorepo setup** with proper project structure and shared libraries
- **Dual-camera web app prototype** for clinician ROM analysis
- **Start pilot BAA conversations** and prepare a "HIPAA readiness" checklist for legal/ops

### Architecture Diagram (Optional)
Consider generating a visual architecture diagram showing:
- Nx structure (apps/libs)
- Data flow between clinician web → GraphQL → ML service
- HIPAA data boundaries
- Future services (billing, scheduling, SOAP, analytics)

---

*This document serves as the foundation for technical strategy and should be updated as decisions are made and progress is achieved.*
