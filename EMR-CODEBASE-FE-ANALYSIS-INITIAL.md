# PhysioAI EMR Frontend - Codebase Analysis & UX Redesign Direction

**Date:** November 6, 2025
**Analyst:** Claude (AI Codebase Analyst)
**Codebase:** `apps/clinician-web` (Next.js 15 + React 19)
**Current Status:** MVP Phase - Active Development

---

## 1. Executive Summary

### Overall Assessment: 7.5/10 - Solid MVP Foundation with Strategic Gaps

The PhysioAI clinician web application demonstrates solid engineering fundamentals with a modern tech stack (Next.js 15, React 19, TailwindCSS, shadcn/ui). The codebase shows consistent architectural patterns, strong type safety, and proper separation of concerns. However, it exhibits characteristics of early-stage MVP development with key UX/UI gaps that would hinder production readiness for daily clinical use.

### State of the Union

#### Visual & Structural Coherence: 7/10
The application uses a cohesive design system (shadcn/ui + Tailwind) with consistent spacing, typography, and color tokens. The visual language is clean and professional. However, data density presentation - critical for EMR systems - lacks sophistication. Information hierarchy breaks down on complex pages (patient detail), and there's insufficient visual differentiation between primary and secondary actions.

#### Clinical UX Readiness: 6/10
The current UI prioritizes technical functionality over clinical workflow optimization. Key friction points:

- **Navigation is fragmented:** Sidebar has 13 items (9 main + 4 bottom), but no clear clinical workflow grouping
- **Context switching is expensive:** No persistent patient context bar when navigating between features
- **Documentation patterns are incomplete:** SOAP notes are embedded in ROM sessions rather than being a first-class documentation system
- **Data entry is modal-heavy:** All creation flows use modals, which breaks flow for complex multi-step documentation

#### Scalability & Maintainability: 8/10
Strong patterns for component composition, GraphQL integration, and form validation. The codebase uses:

- Consistent file structure (feature-based modals, centralized queries)
- Proper TypeScript typing throughout
- Shared Zod schemas for validation
- Protected route patterns

However, test coverage is critically low (2 tests total), and there's no component documentation or Storybook.

### MVP Launch Readiness

**Ready for MVP:** ✅ Yes, with caveats
**Production-Ready for Daily Clinical Use:** ⚠️ Not yet

**Blockers for production:**

- Incomplete SOAP note system (currently just fields in ROM sessions)
- No document/file upload capability visible
- Scheduling system is placeholder (no functional calendar)
- Dashboard uses mock data
- No patient chart navigation tabs or persistent context
---

## 2. Detailed Findings

### A. Architecture Quality: 8/10

#### ✅ Strengths

**1. Consistent Page Structure Pattern**

```tsx
// Every page follows this pattern:
<ProtectedRoute>
  <MainLayout currentPath="/page">
    {/* Content */}
  </MainLayout>
</ProtectedRoute>
```

This is excellent - it ensures authentication, layout consistency, and proper routing state.

**2. Centralized GraphQL Layer**

All queries/mutations in `graphql-queries.ts` (single source of truth). Clean separation between data layer and presentation.

**3. Strong Type Safety**

TypeScript used consistently with proper interfaces and type imports from shared `@physio-ai/types` package.

**4. Form Validation Architecture**

Zod schemas shared between frontend and backend (`@physio-ai/utils`) - eliminates validation drift.

#### ⚠️ Issues

**1. Over-Fetching in Patient Detail Query**

```tsx
// apps/clinician-web/src/app/patients/[id]/page.tsx:48
const { data, loading, error } = useQuery(GET_PATIENT_DETAIL, {
  variables: { id: patientId },
});
```

`GET_PATIENT_DETAIL` fetches: patient, appointments, romSessions, exercisePrescriptions in one query. This creates:

- Long initial load times
- Unnecessary data fetching (user may not scroll to ROM section)
- Cache invalidation complexity

**Recommendation:** Split into separate queries with lazy loading for tabs/sections.

**2. No Loading Skeleton Strategy**

Only `DashboardSkeleton` component exists, but most pages use generic spinner:

```tsx
// Pattern repeated across pages:
<Loader2 className="h-8 w-8 animate-spin" />
```

**Recommendation:** Create skeleton components matching actual page layouts (PatientListSkeleton, PatientDetailSkeleton, etc.).

**3. Modal State Management Inconsistency**

Some modals use `onClose`, others use `onOpenChange`:

```tsx
// ROMCaptureModal uses onClose
<ROMCaptureModal open={open} onClose={() => setOpen(false)} />

// CreatePatientModal uses onOpenChange (Dialog pattern)
<CreatePatientModal open={open} onOpenChange={setOpen} />
```

**Recommendation:** Standardize on Dialog's `onOpenChange` pattern.

### B. UX Consistency: 6.5/10

#### Visual Hierarchy Issues

**1. Patient List Page** (`apps/clinician-web/src/app/patients/page.tsx`)

**Strengths:**
- Clean search/filter UI
- Proper empty states
- Clear table structure
- Active filter count badge

**Issues:**
- **Overly dense table:** 7 columns with varying importance levels
- **No visual weight differentiation:** Patient name (most important) has same visual weight as MRN
- **Actionless "more" button:** `<MoreHorizontal>` button does nothing (line 366-368)
- **Stats cards at bottom:** Quick stats should be at top for "at-a-glance" scanning

**Recommendation:**

Redesign hierarchy:
1. Stats cards at top (total, active, in-treatment)
2. Search/filter bar (current design is good)
3. Table with visual emphasis:
   - Patient name: `font-semibold text-base`
   - Contact info: `text-sm text-muted`
   - Metadata (MRN, dates): `text-xs font-mono`

**2. Patient Detail Page** (`apps/clinician-web/src/app/patients/[id]/page.tsx`)

**Strengths:**
- Comprehensive data presentation
- Active cases with progress bars (excellent)
- Clear section separation with Cards

**Critical Issues:**

❌ **No Chart Navigation Tabs**

The patient detail page is a 900-line single-scroll monster. Clinical users need tabbed navigation:

- **Expected:** `[Overview] [Documents] [ROM Analysis] [Exercises] [Appointments] [Billing]`
- **Actual:** One long scroll with all sections stacked

❌ **Duplicate "Quick Actions" Row**

Lines 250-263 show 3 quick action buttons, but header (lines 210-218) already has "Capture ROM" and "New Appointment". This is redundant and confusing.

❌ **Appointments vs. ROM Sessions Confusion**

Two cards side-by-side (lines 561-738):
- "Appointments" (general visits)
- "ROM Assessments" (specific measurements)

This distinction is clinically confusing. ROM assessments ARE appointments. Should be unified with filtering/tagging.

❌ **Medical History is Shallow**

Lines 505-557 show medical history, but only displays: conditions, allergies, medications. Missing:
- Surgical history detail
- Family history
- Social history (smoking, alcohol, activity level)
- Past injuries/PT history

**3. Dashboard Page** (`apps/clinician-web/src/app/dashboard/page.tsx`)

**Major Issue: All Mock Data**

Lines 20-80: Hardcoded stats and "recent sessions" array. This page is non-functional placeholder.

**Recommendation:** Either remove from MVP or connect to real GraphQL queries.

#### Layout Consistency

**✅ Good:**
- All pages use `app-container` utility for consistent max-width
- Header height consistent (`h-16` / 4rem)
- Sidebar width consistent (`w-64` / 16rem)
- Card component used uniformly

**⚠️ Issues:**
- Sidebar has 13 navigation items (9 main + 4 bottom) - too many for MVP
- Several routes are placeholders (`/sessions`, `/reports`, `/soap-notes`, `/calendar`)
- Mixing dev tools (UI Library, Skeleton Demo) with production nav

---

### C. Data Presentation & Information Density: 6/10

#### Critical EMR Challenge: Presenting Dense Clinical Data Clearly

**Issue 1: Active Cases Display Overwhelms**

Patient detail page, lines 333-502: Active cases card is visually excellent but:
- Takes up massive vertical space
- Progress bars are informative but hard to scan quickly
- Goals text is prose (hard to skim)

**Recommendation:**

Compact view by default:
```
┌─────────────────────────────────────────┐
│ Rotator Cuff Tear (M75.1) • ACTIVE     │
│ Week 4/12 │ 8/20 visits │ Dr. Smith    │
└─────────────────────────────────────────┘
[Expand for details]
```

Expanded view shows current UI

**Issue 2: ROM Sessions Lack Clinical Context**

Lines 631-738: ROM sessions display measurements but:
- No comparison to previous values
- No reference range indicators (normal/limited/severe)
- No trend visualization
- "Assessment" text is buried in small font

**Recommendation:**

```
┌────────────────────────────────────────┐
│ Shoulder Flexion ROM     Nov 3, 2025   │
│ ────────────────────────────────────── │
│ 145° ↑ +15° from last week             │
│ ▮▮▮▮▮▮▮▮▯▯ 72% of normal range        │
│                                         │
│ Assessment: Improved ROM with reduced  │
│ pain during elevation...               │
└────────────────────────────────────────┘
```

**Issue 3: No Data Visualization**

EMR systems should show trends. Current UI is all text/numbers. Missing:
- ROM trend charts
- Compliance graphs for exercise prescriptions
- Visit frequency timeline

---
### D. Clinical Workflow Analysis: 5.5/10

#### User Flow Gaps

**Scenario: Clinician Starting Their Day**

**Current Flow:**
1. Login → Dashboard (mock data)
2. Sidebar → Patients
3. Search/filter patient
4. Click patient row → Patient detail (all data loads)
5. Scroll to find relevant section
6. Click "Capture ROM" → Modal opens
7. Complete ROM → Modal closes
8. Want to document findings → no SOAP note button visible
9. Must create ROM session first, which has S.O.A.P fields embedded

**Issues:**
- **No "today's patients" shortcut:** Dashboard doesn't show scheduled appointments
- **Context loss:** After ROM capture, no clear path to documentation
- **Multi-step documentation is clunky:** ROM capture + SOAP notes should be single workflow
- **No quick patient switching:** Must return to list to see next patient

**Expected EMR Flow:**
1. Login → Dashboard shows today's schedule
2. Click patient in schedule → Opens patient chart in "encounter mode"
3. Persistent patient context bar at top (patient name, age, case)
4. Tab navigation: Overview | Documents | Images | Orders
5. Quick actions always visible: `[Add Note] [Add Vitals] [Add ROM]`
6. Can switch between patients without losing context

#### Missing Features for Clinical Viability

**1. No Encounter/Visit Concept**

Current system has "Appointments" and "ROM Sessions" but no unified "Encounter" or "Visit" object that ties together:
- SOAP note
- ROM assessments done during visit
- Exercises prescribed during visit
- Next appointment scheduled

**2. SOAP Notes are Not First-Class**

Lines 813-866 in patient detail show "Recent SOAP Notes" but they're just ROM session fields (subjective, objective, assessment, plan). Should be:
- Standalone document type
- Versioned and signed
- Searchable
- Printable

**3. No Document Upload/Management**

No visible file upload for:
- Insurance cards
- Physician referrals
- Imaging reports
- Consent forms

**4. Scheduling is Non-Functional**

Sidebar has "Calendar" link, but no `/calendar/page.tsx` exists. Appointments are stored (visible in patient detail) but no way to create/manage them.

---

### E. Component Reusability: 7/10

#### Well-Designed Reusable Components

**1. Modal Components** (`apps/clinician-web/src/components/`)

- `CreatePatientModal`, `EditPatientModal`, `ChangePasswordModal`
- Properly encapsulated (manage own form state)
- Use shared validation schemas
- Consistent error handling patterns

**2. Layout Components**

- `MainLayout`, `Header`, `Sidebar` are properly composed
- Accept `currentPath` prop for active state
- No prop drilling (use AuthContext)

#### Components That Should Exist But Don't

**1. PatientContextBar**

```tsx
// Should be at top of every patient-related page
<PatientContextBar
  patient={patient}
  activeCase={activeCase}
  onSwitchPatient={...}
/>
```

**2. ROMResultCard**

Currently inline in patient detail. Should be:

```tsx
<ROMResultCard
  session={session}
  showComparison={true}
  showTrend={true}
  onReplay={...}
/>
```

**3. CaseProgressCard**

Lines 364-489 of patient detail should be extracted:

```tsx
<CaseProgressCard
  case={caseItem}
  compact={false}
  showGoals={true}
/>
```

**4. EmptyState Component**

Pattern repeated 5+ times:

```tsx
<div className="text-center py-8 text-muted-foreground">
  <Icon className="mx-auto h-8 w-8 mb-2 opacity-50" />
  <p>No items found</p>
</div>
```

Should be:

```tsx
<EmptyState icon={Icon} message="No items found" action={<Button>...</Button>} />
```

---
### F. State Management: 7.5/10

#### Current Approach

- **Global State:** AuthContext (user, token, login, logout)
- **Server State:** Apollo Client (queries, mutations, cache)
- **Local UI State:** useState hooks in components
- **Form State:** React Hook Form + Zod

#### Strengths

**1. Clean Separation**

- Authentication = Context
- Data = GraphQL
- Forms = React Hook Form
- No state management library needed (appropriate for MVP size)

**2. Apollo Refetch Pattern**

```tsx
const [createPatient] = useMutation(CREATE_PATIENT_MUTATION, {
  refetchQueries: [{ query: GET_PATIENTS }],
  onCompleted: () => { /* close modal */ }
});
```

Simple and reliable for MVP. Ensures list freshness after mutations.

#### Issues

**1. No Optimistic Updates**

All mutations wait for server response. For better UX:

```tsx
const [createPatient] = useMutation(CREATE_PATIENT_MUTATION, {
  optimisticResponse: { /* predicted response */ },
  update: (cache, { data }) => { /* update cache immediately */ }
});
```

**2. Fetch Policy Too Aggressive**

Apollo Client config (`apps/clinician-web/src/lib/apollo-client.tsx:27-31`):

```tsx
defaultOptions: {
  query: { fetchPolicy: 'network-only' }  // Always hits server
}
```

This bypasses Apollo's cache entirely. Should use `cache-first` or `cache-and-network` for most queries.

**3. Modal State Duplication**

Patient detail page (`apps/clinician-web/src/app/patients/[id]/page.tsx:42-46`):

```tsx
const [editModalOpen, setEditModalOpen] = useState(false);
const [romCaptureOpen, setRomCaptureOpen] = useState(false);
const [replayModalOpen, setReplayModalOpen] = useState(false);
const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
```

Could use URL params or a single modal state object.

---

### G. Form Patterns & Validation: 8.5/10

#### Excellent Implementation

**1. Shared Zod Schemas**

Frontend and backend use same validation from `@physio-ai/utils`. Eliminates validation drift.

**2. React Hook Form Integration**

`CreatePatientModal` (`apps/clinician-web/src/components/patients/CreatePatientModal.tsx`):

```tsx
const { register, handleSubmit, control, formState: { errors } } = useForm({
  resolver: zodResolver(CreatePatientSchema),
  mode: 'onBlur',  // Good: validates on blur, not every keystroke
});
```

**3. Proper Error Display**

Field-level errors shown inline with clear messaging (lines 125-129, 142-146).

**4. Loading States**

Form submit buttons show loading spinner and disable inputs during submission.

#### Minor Issues

**1. Incomplete Validation Coverage**

- **P0 forms validated:** Login, ChangePassword, CreatePatient, EditPatient
- **P1 forms NOT validated:** CreateExercise, CreatePrescription, ROM capture

**2. No Dirty Form Warning**

If user fills out form and tries to close modal, no "unsaved changes" warning.

**3. Server Error Handling**

Shows error alert but no retry button:

```tsx
{serverError && (
  <Alert variant="destructive">{serverError.message}</Alert>
)}
```

Should add: `<Button onClick={retry}>Try Again</Button>`

---

### H. Performance & Loading States: 6/10

#### Issues

**1. Missing Skeletons**

Only `DashboardSkeleton` exists. Most pages show spinner during load.

**2. No Progressive Enhancement**

Patient detail page loads all data before showing anything. Should show:
- Demographics immediately
- Lazy load appointments, ROM, prescriptions

**3. Large Query Payloads**

`GET_PATIENT_DETAIL` query fetches deeply nested data. Should paginate ROM sessions and appointments.

**4. No Image Optimization**

Avatar images referenced but no Next.js `Image` component used.

---

### I. Accessibility: 6.5/10

#### Strengths

- Focus styles defined in `global.css` (line 47-50)
- `aria-invalid` attributes on form inputs
- Proper semantic HTML (`nav`, `main`, `aside`)
- shadcn/ui components have built-in a11y

#### Issues

- No `aria-label` on icon-only buttons (`Header.tsx`: Settings, Logout buttons)
- No keyboard shortcuts defined
- No skip-to-content link
- Tables lack `<caption>` elements
- No screen reader announcements for loading/error states

---

### J. Security & HIPAA Compliance: 7/10

#### Implemented

- ✅ JWT token authentication
- ✅ Client-side encryption for ROM keyframes
- ✅ HIPAA notice in ErrorBoundary
- ✅ No video transmission (keyframes only)
- ✅ Protected route pattern enforced

#### Gaps

- ⚠️ Tokens in localStorage (vulnerable to XSS)
- ⚠️ No session timeout UI
- ⚠️ No audit log visible to clinicians
- ⚠️ Encryption key derived from org ID (should use KMS)
- ⚠️ No "break-glass" emergency access UI

---

## 3. Refactor / Redesign Plan

### Short-Term (MVP Polish) - 2-3 Weeks

**Goal:** Make current features production-viable for pilot clinics.

#### Week 1: Navigation & Context

**1. Refactor Sidebar (2 days)**

```tsx
// Reduce from 13 items to 7 core items
navigationItems = [
  'Dashboard',        // Today's schedule + stats
  'Patients',         // Search & browse
  'Calendar',         // Appointment scheduling
  'Documents',        // SOAP notes library
  'Exercises',        // Library + prescriptions
  'Reports',          // Analytics
  'Settings',         // User & org settings
];

// Remove from sidebar:
// - ROM Analysis (move to patient chart)
// - Sessions (merge with appointments)
// - SOAP Notes (merge with Documents)
// - UI Library, Skeleton Demo (dev only)
```

**2. Create PatientContextBar Component (1 day)**

```tsx
// apps/clinician-web/src/components/patients/PatientContextBar.tsx
<div className="sticky top-16 z-40 bg-background border-b">
  <div className="app-container flex items-center justify-between h-14">
    <div className="flex items-center gap-4">
      <Avatar patient={patient} />
      <div>
        <h2>{patient.name}, {age}</h2>
        <p className="text-sm text-muted">{activeCase.diagnosis}</p>
      </div>
    </div>
    <div className="flex gap-2">
      <Button size="sm">Add Note</Button>
      <Button size="sm">Schedule</Button>
      <PatientSwitcher />
    </div>
  </div>
</div>
```

**3. Add Tabbed Navigation to Patient Detail (2 days)**

```tsx
// Refactor apps/clinician-web/src/app/patients/[id]/page.tsx
<PatientContextBar patient={patient} />
<Tabs defaultValue="overview">
  <TabsList>
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="documents">Documents</TabsTrigger>
    <TabsTrigger value="rom">ROM Analysis</TabsTrigger>
    <TabsTrigger value="exercises">Exercises</TabsTrigger>
    <TabsTrigger value="appointments">Appointments</TabsTrigger>
  </TabsList>

  <TabsContent value="overview">
    {/* Demographics, active cases, recent activity */}
  </TabsContent>

  <TabsContent value="documents">
    {/* SOAP notes, uploads */}
  </TabsContent>

  {/* ... */}
</Tabs>
```
#### Week 2: Data Presentation & Loading States

**4. Create Loading Skeletons (2 days)**

```tsx
// apps/clinician-web/src/components/ui/skeletons/
// - PatientListSkeleton.tsx
// - PatientDetailSkeleton.tsx
// - AppointmentCardSkeleton.tsx
// - CaseCardSkeleton.tsx
```

**5. Refactor Patient List Table (1 day)**

- Reduce columns from 7 to 5 (remove "Active Cases", show as icon badge)
- Increase font weight for patient name
- Make MRN `font-mono text-xs`
- Move stats cards to top

**6. Create Reusable Empty State Component (1 day)**

```tsx
<EmptyState
  icon={Users}
  title="No patients found"
  description="Try adjusting your search filters"
  action={<Button>Add Patient</Button>}
/>
```

**7. Add ROM Comparison & Trends (2 days)**

```tsx
<ROMResultCard
  session={currentSession}
  previousSession={prevSession}
  showDelta={true}
  showReferenceRange={true}
/>
```

#### Week 3: Dashboard & Quick Fixes

**8. Connect Dashboard to Real Data (2 days)**

- Replace mock data with GraphQL queries
- Show today's appointments
- Show pending tasks (notes to sign, etc.)
- Add quick patient search

**9. Standardize Modal Patterns (1 day)**

- All modals use `onOpenChange` (Dialog pattern)
- Add dirty form warnings
- Add retry buttons to error alerts

**10. Fix Duplicate Quick Actions (0.5 day)**

- Remove redundant quick action row from patient detail
- Keep actions in PatientContextBar only

**11. Implement Optimistic Updates (1 day)**

- Add to `CREATE_PATIENT_MUTATION`
- Add to `UPDATE_PATIENT_MUTATION`
- Show toast notifications on success

---
### Medium-Term (Scalable Foundation) - 4-6 Weeks

**Goal:** Establish patterns for rapid feature development and clinical completeness.

#### Month 2: Core Clinical Features

**12. Implement Encounter/Visit System (1 week)**

```tsx
// New domain: encounters
type Encounter = {
  id: string;
  patientId: string;
  caseId: string;
  appointmentId: string;
  startTime: DateTime;
  endTime: DateTime;
  clinicianId: string;

  // Documentation
  soapNote: SOAPNote;
  romAssessments: ROMSession[];
  exercisesPrescribed: ExercisePrescription[];

  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
};

// New page: /encounters/[id]
// Consolidates all visit documentation
```

**13. Build SOAP Note Editor (1 week)**

```tsx
// apps/clinician-web/src/components/documents/SOAPNoteEditor.tsx
<Card>
  <Tabs>
    <TabsList>
      <TabsTrigger>Subjective</TabsTrigger>
      <TabsTrigger>Objective</TabsTrigger>
      <TabsTrigger>Assessment</TabsTrigger>
      <TabsTrigger>Plan</TabsTrigger>
    </TabsList>

    <TabsContent value="subjective">
      <Textarea placeholder="Patient reports..." autosave />
    </TabsContent>
    {/* ... */}
  </Tabs>

  <div className="flex justify-between">
    <Button variant="outline">Save Draft</Button>
    <Button>Sign & Complete</Button>
  </div>
</Card>
```

**14. Add File Upload System (1 week)**

- Document upload component
- Image viewer modal
- PDF renderer
- File categorization (insurance, referral, imaging, consent)

**15. Build Functional Calendar (1 week)**

- Month/week/day views
- Drag-to-schedule appointments
- Clinician availability management
- Color-coded by appointment type

**16. Create Component Library Documentation (3 days)**

- Set up Storybook
- Document all reusable components
- Add usage examples
- Define component API standards
#### Month 3: Data Visualization & Advanced UX

**17. Add ROM Trend Charts (1 week)**

```tsx
// Using recharts or similar
<ROMTrendChart
  sessions={romSessions}
  metric="flexionDegrees"
  referenceRange={{ min: 150, max: 180 }}
/>
```

**18. Create Treatment Progress Dashboard (1 week)**

- Case progress timeline
- Visit frequency chart
- Exercise compliance graphs
- Outcome measure tracking

**19. Implement Keyboard Shortcuts (3 days)**

```tsx
// Global shortcuts
// Cmd+K: Quick patient search
// Cmd+N: New patient
// Cmd+Shift+N: New SOAP note
// Cmd+S: Save draft
// Cmd+Enter: Sign & submit
```

**20. Add Bulk Actions to Patient List (2 days)**

- Multi-select checkboxes
- Bulk assign clinician
- Bulk export
- Bulk status change

---

### Long-Term (Design System & Polish) - 8-12 Weeks

**Goal:** Production-quality UX with comprehensive design system.

#### Quarter 2: Design System Maturation

**21. Formalize Design Tokens (1 week)**

```js
// tailwind.config.js expansion
module.exports = {
  theme: {
    extend: {
      // Clinical color system
      colors: {
        clinical: {
          normal: '#22c55e',
          caution: '#f59e0b',
          warning: '#ef4444',
          critical: '#dc2626',
        },
        // ...
      },

      // Consistent spacing scale
      spacing: {
        'clinical-compact': '0.75rem',
        'clinical-comfortable': '1rem',
        'clinical-spacious': '1.5rem',
      },

      // Typography scale for clinical data
      fontSize: {
        'clinical-xs': ['0.6875rem', { lineHeight: '1rem' }],
        'clinical-sm': ['0.8125rem', { lineHeight: '1.25rem' }],
        'clinical-base': ['0.9375rem', { lineHeight: '1.5rem' }],
        // ...
      },
    },
  },
};
```

**22. Build Advanced Table Component (1 week)**

```tsx
// apps/clinician-web/src/components/ui/DataTable.tsx
<DataTable
  data={patients}
  columns={patientColumns}
  sortable
  filterable
  exportable
  selectable
  stickyHeader
  virtualScroll  // For large datasets
  onRowClick={handlePatientClick}
/>
```

**23. Implement Advanced Search (2 weeks)**

- Fuzzy search across patients, notes, diagnoses
- Search result highlighting
- Recent searches
- Saved search filters

**24. Add Print/Export Functionality (1 week)**

- Print-optimized SOAP note layout
- Export to PDF
- Batch print encounter summaries
- Patient progress reports

**25. Create Onboarding Tooltips (1 week)**

- First-time user guided tour
- Feature discovery highlights
- Contextual help tooltips

**26. Accessibility Audit & Remediation (2 weeks)**

- WCAG 2.1 AA compliance
- Screen reader testing
- Keyboard navigation audit
- Color contrast fixes
- ARIA label completion

**27. Performance Optimization (2 weeks)**

- Implement virtual scrolling for long lists
- Code splitting by route
- Image optimization with Next.js Image
- Lazy load heavy components (ROM replay)
- Bundle size analysis and reduction

**28. Mobile Responsive Refinement (2 weeks)**

- Optimize patient list for tablet
- Touch-friendly button sizing
- Collapsible sidebar on mobile
- Mobile-optimized forms

---
## 4. Annotated Component Map

### Mapping: Existing → Canonical EMR Components

| # | Canonical EMR Component | Current Implementation | Status | Recommendation |
|---|------------------------|----------------------|--------|----------------|
| 1 | Patient List Table | ✅ `/patients/page.tsx` | **REFACTOR** | • Reduce columns (7→5)<br>• Add visual hierarchy<br>• Move stats to top<br>• Implement bulk actions |
| 2 | Patient Overview Page | ⚠️ `/patients/[id]/page.tsx` | **MAJOR REFACTOR** | • Split into tabbed navigation<br>• Add PatientContextBar<br>• Extract sections into components<br>• Current: 900-line monolith |
| 3 | SOAP Note Editor | ❌ Missing (embedded in ROM) | **BUILD NEW** | • Create standalone editor<br>• Auto-save functionality<br>• Version history<br>• Digital signature<br>• Currently: just fields in ROM sessions |
| 4 | Documentation Feed | ⚠️ Partial (lines 813-866) | **EXPAND** | • Current: only shows ROM notes<br>• Add: all note types<br>• Add: filtering by type<br>• Add: search within notes |
| 5 | Scheduler / Calendar | ❌ Placeholder only | **BUILD NEW** | • Link exists in sidebar<br>• No actual implementation<br>• Need: month/week/day views<br>• Need: drag-to-schedule |
| 6 | Encounter Modal | ⚠️ ROM Capture Modal | **REPURPOSE** | • Current: ROMCaptureModal<br>• Expand to full encounter<br>• Include SOAP note<br>• Include vitals, treatments |
| 7 | Chart Navigation | ❌ Missing | **BUILD NEW** | • No persistent navigation<br>• Need: sticky tabs<br>• Need: patient context bar<br>• Need: quick switcher |
| 8 | Global Header | ✅ `/components/layout/Header.tsx` | **MINOR REFACTOR** | • Add patient context display<br>• Add quick patient search<br>• Current notifications badge non-functional |
| 9 | Alerts & Tasks Panel | ⚠️ Dashboard only | **EXPAND** | • Current: hardcoded notices<br>• Need: real task system<br>• Need: notes to sign<br>• Need: overdue follow-ups |
| 10 | Admin Dashboard | ❌ Settings placeholder | **BUILD NEW** | • No user management UI<br>• No org settings UI<br>• Need: role assignment<br>• Need: feature flags |

### Detailed Component Analysis

#### ✅ KEEP & REFACTOR (Good Foundation)

**PatientsPage** (`/app/patients/page.tsx`)

**Why Keep:** Solid search/filter UX, proper empty states, real data integration

**Refactor:**
- Extract `PatientSearchBar` component (lines 193-261)
- Extract `PatientStatsCards` component (lines 378-421)
- Reduce table columns, add visual weight
- Create `PatientTableRow` component for reusability

**CreatePatientModal** (`/components/patients/CreatePatientModal.tsx`)

**Why Keep:** Best practice form validation, proper error handling, clean UX

**Refactor:**
- Extract form field components for reuse
- Add dirty form warning before close
- Minor: Add retry button to error alert

**MainLayout** (`/components/layout/MainLayout.tsx`)

**Why Keep:** Clean composition, proper context usage

**Refactor:**
- Add optional `patientContext` prop for patient-specific pages
- Add `maxWidth` prop for layout customization

**Sidebar** (`/components/layout/Sidebar.tsx`)

**Why Keep:** Clean implementation, active state works

**Refactor:**
- Reduce navigation items (13 → 7)
- Group related items into collapsible sections
- Add badge logic for notifications

#### ⚠️ MAJOR REFACTOR NEEDED

**PatientDetailPage** (`/app/patients/[id]/page.tsx`)

**Issues:**
- 900+ lines (should be ~200)
- No tabbed navigation
- Duplicate quick actions
- Mixed responsibilities

**Refactor Plan:**

Split into:
1. `/app/patients/[id]/page.tsx` (routing + tabs)
2. `/app/patients/[id]/overview/page.tsx`
3. `/app/patients/[id]/documents/page.tsx`
4. `/app/patients/[id]/rom/page.tsx`
5. `/app/patients/[id]/exercises/page.tsx`
6. `/app/patients/[id]/appointments/page.tsx`

Extract components:
- `<CaseProgressCard />`
- `<MedicalHistoryCard />`
- `<ROMSessionCard />`
- `<AppointmentTimeline />`
- `<ExercisePrescriptionCard />`

**DashboardPage** (`/app/dashboard/page.tsx`)

**Issues:**
- All mock data (non-functional)
- No real clinical value

**Refactor Plan:**

```tsx
// Replace with:
const { data } = useQuery(GET_CLINICIAN_DASHBOARD, {
  variables: { clinicianId: user.id, date: today }
});

// Show:
// - Today's appointments (clickable → open patient chart)
// - Pending tasks (unsigned notes, overdue follow-ups)
// - Quick stats (patients seen this week, compliance rates)
// - Quick patient search
```

#### ❌ BUILD NEW (Missing Critical Components)

**SOAPNoteEditor**

```tsx
// apps/clinician-web/src/components/documents/SOAPNoteEditor.tsx
<SOAPNoteEditor
  encounterId={encounterId}
  patientId={patientId}
  initialDraft={existingNote}
  onSave={handleSave}
  onSign={handleSign}
  autoSave={true}
  autoSaveInterval={30000}  // 30 seconds
/>
```

**PatientContextBar**

```tsx
// apps/clinician-web/src/components/patients/PatientContextBar.tsx
<PatientContextBar
  patient={patient}
  activeCase={activeCase}
  showQuickActions={true}
  onSwitchPatient={handleSwitch}
/>
```

**EncounterView** (consolidates visit documentation)

```tsx
// apps/clinician-web/src/app/encounters/[id]/page.tsx
<EncounterView
  encounter={encounter}
  patient={patient}
>
  <SOAPNoteEditor />
  <ROMCaptureSection />
  <VitalsSection />
  <TreatmentSection />
  <BillingSection />
</EncounterView>
```

**Calendar** (appointment scheduling)

```tsx
// apps/clinician-web/src/app/calendar/page.tsx
<Calendar
  view="week"  // month | week | day
  clinicians={clinicians}
  appointments={appointments}
  onSchedule={handleSchedule}
  onReschedule={handleReschedule}
  onCancel={handleCancel}
/>
```

**DocumentUploader**

```tsx
// apps/clinician-web/src/components/documents/DocumentUploader.tsx
<DocumentUploader
  patientId={patientId}
  allowedTypes={['pdf', 'jpg', 'png', 'dicom']}
  maxSize={10 * 1024 * 1024}  // 10MB
  category="insurance"  // insurance | referral | imaging | consent
  onUpload={handleUpload}
/>
```

---
### 🧩 Component Hierarchy Proposal

```
App Root
├── RootLayout (providers)
│   ├── ErrorBoundary
│   ├── GraphQLProvider
│   └── AuthProvider
│
├── Public Routes
│   └── LoginPage
│
└── Protected Routes
    ├── MainLayout
    │   ├── Header
    │   │   ├── QuickSearch
    │   │   ├── NotificationBell
    │   │   └── UserMenu
    │   ├── Sidebar
    │   └── Main Content
    │
    ├── Dashboard
    │   ├── TodaySchedule
    │   ├── PendingTasks
    │   └── QuickStats
    │
    ├── Patients
    │   ├── PatientList
    │   │   ├── SearchBar
    │   │   ├── FilterBar
    │   │   ├── StatsCards
    │   │   └── PatientTable
    │   │
    │   └── PatientDetail
    │       ├── PatientContextBar
    │       └── Tabs
    │           ├── Overview
    │           │   ├── DemographicsCard
    │           │   ├── ActiveCasesCard
    │           │   └── MedicalHistoryCard
    │           │
    │           ├── Documents
    │           │   ├── DocumentFeed
    │           │   ├── SOAPNoteEditor
    │           │   └── DocumentUploader
    │           │
    │           ├── ROM Analysis
    │           │   ├── ROMSessionList
    │           │   ├── ROMTrendChart
    │           │   ├── ROMCaptureButton
    │           │   └── ROMReplayModal
    │           │
    │           ├── Exercises
    │           │   ├── ActivePrescriptions
    │           │   ├── ComplianceChart
    │           │   └── PrescribeButton
    │           │
    │           └── Appointments
    │               ├── AppointmentTimeline
    │               ├── ScheduleButton
    │               └── AppointmentHistory
    │
    ├── Encounters
    │   └── EncounterView
    │       ├── EncounterHeader
    │       ├── SOAPNoteEditor
    │       ├── ROMAssessmentSection
    │       ├── VitalsSection
    │       ├── TreatmentSection
    │       └── BillingSection
    │
    ├── Calendar
    │   ├── CalendarHeader (view switcher)
    │   ├── CalendarGrid (month/week/day)
    │   ├── AppointmentCard
    │   └── ScheduleModal
    │
    ├── Exercises
    │   ├── ExerciseLibrary
    │   ├── ExerciseCard
    │   └── CreateExerciseModal
    │
    └── Settings
        ├── UserSettings
        ├── OrganizationSettings
        └── UserManagement
```

---

## 5. Future UX Direction

### North Star Vision

> **"Clinical clarity through intelligent simplification"**

### Guiding Principles

#### 1. Clinical Clarity Over Visual Flourish

**What This Means:**

Every pixel serves a clinical purpose. No gradients, shadows, or animations unless they communicate clinical information (e.g., progress bars, trend indicators, alert severity).

**Example:**

❌ **Bad:** Fancy card with drop shadow, rounded corners, and gradient background just to show "Last Visit: Nov 3"

✅ **Good:**
```
┌─────────────────────────────┐
│ Last Visit: Nov 3, 2025     │
│ ↑ 15° ROM improvement       │ ← Trend indicator
│ Signed by Dr. Smith         │
└─────────────────────────────┘
```

**Implementation:**

- Use color only to convey meaning (red = critical, yellow = warning, green = normal)
- Use whitespace to separate concepts, not decorative borders
- Typography hierarchy based on clinical importance:
  - **Bold, large:** Patient name, diagnosis
  - **Medium:** Section headers, measurements
  - **Small, muted:** Metadata (dates, clinician names)

#### 2. Speed of Use: Minimize Friction

**Target:** <3 clicks to any common action from dashboard

**Common Actions:**

- View today's patients: 0 clicks (on dashboard)
- Open patient chart: 1 click (from dashboard list)
- Start SOAP note: 2 clicks (patient → "Add Note")
- Capture ROM: 2 clicks (patient → "Capture ROM")
- Schedule follow-up: 2 clicks (patient → "Schedule")

**Keyboard-First Design:**

**Global shortcuts (work anywhere):**
- `Cmd+K`: Quick search (fuzzy find patients, notes, exercises)
- `Cmd+N`: New patient
- `Cmd+Shift+N`: New SOAP note
- `Cmd+,`: Settings

**Patient chart shortcuts:**
- `O`: Jump to Overview
- `D`: Jump to Documents
- `R`: Jump to ROM
- `E`: Jump to Exercises
- `A`: Jump to Appointments
- `N`: New SOAP note
- `Shift+N`: New appointment

**Auto-Save Everything:**

- SOAP notes: Save every 30 seconds
- Forms: Persist to localStorage on change
- Search filters: Remember last used
- Tab selection: Remember per patient

#### 3. Information Proximity: Related Data, Same View

**Problem:** Current patient detail requires scrolling 900 lines to see all relevant info.

**Solution:** Tabbed interface with intelligent cross-linking.

**Example: Documentation Tab**

```
[Documents] Tab
├── Recent Notes (most recent 5)
│   ├── Nov 3: Initial Evaluation (SOAP) → Click to expand
│   ├── Nov 1: Progress Note (SOAP) → Click to expand
│   └── Oct 28: ROM Assessment → Shows ROM data inline
│
├── Filters: [All Types ▾] [Last 30 Days ▾] [Search...]
│
└── Document Feed (chronological)
    ├── Nov 3, 2025 - Initial Evaluation
    │   [S] Patient reports decreased shoulder ROM...
    │   [O] ROM: Shoulder flexion 145° (↑15° from baseline)
    │        → See ROM chart
    │   [A] Improving ROM with continued PT
    │   [P] Continue current exercises, progress resistance
    │
    │   Signed by: Dr. Emily Carter, PT, DPT
    │   [Edit Draft] [Print] [Export PDF]
    │
    └── Nov 1, 2025 - Progress Note
        ...
```

**Inline Contextual Data:**

- When viewing SOAP note that references ROM measurement → Show ROM chart inline
- When viewing exercise prescription → Show compliance graph inline
- When viewing appointment → Show any associated notes inline
#### 4. Consistency: Predictable Patterns

**Problem:** Current UI mixes different patterns for similar actions.

**Solution:** Establish canonical patterns for common workflows.

**Pattern Library**

**Pattern 1: List → Detail → Action**

- Patient List → Patient Detail → Actions (Add Note, Schedule, etc.)
- Exercise List → Exercise Detail → Action (Prescribe)
- Document List → Document Detail → Action (Edit, Print)

**Pattern 2: Context Bar + Tabs**

```
[Patient Context Bar]
────────────────────────────────────
[Tab Navigation]
[Tab Content]
```

**Pattern 3: Modal Forms**

```
[Dialog Header with Icon]
[Description text]
────────────────────────────────────
[Form Fields]
[Validation errors inline]
────────────────────────────────────
[Cancel] [Submit]
```

**Pattern 4: Empty States**

```
[Large Icon (opacity 20%)]
"No items found"
[Optional CTA Button]
```

**Pattern 5: Loading States**

```
[Skeleton matching actual layout]
NOT: Generic spinner
```

**Pattern 6: Error States**

```
[Alert with icon]
[Error message]
[Retry Button] [Go Back Button]
```
#### 5. Scalability: Design for Growth

**Assumption:** Clinic will grow from 10 patients to 1000+ patients.

**Implications:**

**Virtual Scrolling:**

```tsx
// For patient list, document feed, etc.
<VirtualizedList
  items={patients}
  itemHeight={64}
  overscan={10}
  renderItem={(patient) => <PatientRow patient={patient} />}
/>
```

**Pagination:**

```tsx
// For heavy queries
const { data, fetchMore } = useQuery(GET_PATIENTS, {
  variables: { limit: 50, offset: 0 }
});

// Load more on scroll
const handleLoadMore = () => {
  fetchMore({ variables: { offset: data.patients.length } });
};
```

**Search Performance:**

```tsx
// Debounced search with server-side filtering
const [searchTerm, setSearchTerm] = useState('');
const debouncedSearch = useDebounce(searchTerm, 300);

useQuery(SEARCH_PATIENTS, {
  variables: { search: debouncedSearch },
  skip: debouncedSearch.length < 2
});
```

**Code Splitting:**

```tsx
// Lazy load heavy features
const ROMReplayModal = lazy(() => import('./ROMReplayModal'));
const Calendar = lazy(() => import('./Calendar'));
```

#### 6. MVP Focus: Essential Over Elegant

**MVP = Minimum Viable Product, Not Minimum Visual Product**

**What This Means:**

- Prioritize functional completeness over visual polish
- Ensure core workflows work end-to-end before adding "nice-to-haves"
- Use simple, proven patterns rather than novel interactions

**MVP Feature Prioritization:**

**P0 (Must Have for Pilot):**

- ✅ Patient management (CRUD)
- ⚠️ SOAP note creation (currently incomplete)
- ⚠️ Appointment scheduling (placeholder only)
- ✅ ROM capture & replay
- ⚠️ Exercise prescription (no validation)
- ❌ Document upload (missing)

**P1 (Important, Post-Pilot):**

- Bulk actions on patient list
- Advanced search/filtering
- Trend charts for ROM
- Compliance tracking dashboards
- Print/export functionality

**P2 (Future Enhancement):**

- AI-assisted documentation
- Voice dictation for notes
- Patient portal integration
- Insurance claim submission
- Analytics dashboards

---
### Long-Term Design System Philosophy

#### Atomic Design Approach (Modified for EMR)

**Atoms (Base Primitives)**

- Button, Input, Label, Badge, Avatar
- Already implemented via shadcn/ui
- ✅ Keep as-is

**Molecules (Simple Combos)**

- FormField (Label + Input + Error)
- StatCard (Icon + Value + Description)
- EmptyState (Icon + Message + Action)
- **Action:** Extract these from current pages

**Organisms (Complex Combos)**

- PatientContextBar
- SOAPNoteEditor
- ROMSessionCard
- DocumentFeed
- **Action:** Build these as standalone components

**Templates (Page Layouts)**

- ListTemplate (search + filter + table)
- DetailTemplate (context bar + tabs + content)
- DashboardTemplate (stats + feed + quick actions)
- **Action:** Refactor existing pages to use templates

**Pages (Instances)**

- PatientListPage uses ListTemplate
- PatientDetailPage uses DetailTemplate
- DashboardPage uses DashboardTemplate

#### Design System Documentation Standards

Every component should document:

- **Purpose:** What clinical need does this serve?
- **Usage:** When to use this vs. alternatives
- **API:** Props, types, defaults
- **Examples:** Code snippets showing common use cases
- **Accessibility:** ARIA labels, keyboard navigation
- **Mobile:** Responsive behavior

**Example:**

```tsx
/**
 * ROMSessionCard
 *
 * Purpose:
 * Displays a range of motion assessment result with comparison to previous
 * values and reference ranges. Used in patient chart ROM tab and encounter view.
 *
 * Usage:
 * - Patient chart: showComparison={true}, showTrend={true}
 * - Encounter view: showComparison={false}, showTrend={false}
 *
 * API:
 * @param session - ROM session data
 * @param previousSession - Previous session for comparison (optional)
 * @param showComparison - Show delta from previous session
 * @param showTrend - Show trend indicator (up/down/stable)
 * @param showReferenceRange - Show clinical reference range bar
 * @param onReplay - Callback for replay button (optional)
 *
 * Accessibility:
 * - Trend indicators include screen reader text
 * - Replay button has aria-label
 * - Reference range bar has aria-describedby
 *
 * Mobile:
 * - Stacks vertically on <sm breakpoint
 * - Hides trend chart on <md breakpoint
 */
export function ROMSessionCard({ ... }) { ... }
```

---
### Visual Design Direction

#### Color System

**Current:** Generic shadcn/ui colors (primary, secondary, destructive, muted)

**Proposed Clinical Color System:**

```js
// tailwind.config.js
colors: {
  // Existing shadcn colors (keep)
  primary: { ... },
  secondary: { ... },

  // Clinical severity scale
  clinical: {
    normal: {
      DEFAULT: '#22c55e',    // Green-500
      light: '#86efac',      // Green-300
      dark: '#16a34a',       // Green-600
    },
    caution: {
      DEFAULT: '#f59e0b',    // Amber-500
      light: '#fcd34d',      // Amber-300
      dark: '#d97706',       // Amber-600
    },
    warning: {
      DEFAULT: '#ef4444',    // Red-500
      light: '#fca5a5',      // Red-300
      dark: '#dc2626',       // Red-600
    },
    critical: {
      DEFAULT: '#991b1b',    // Red-900
      light: '#dc2626',      // Red-600
      dark: '#7f1d1d',       // Red-950
    },
  },

  // Clinical context colors
  context: {
    subjective: '#3b82f6',   // Blue-500 (patient reported)
    objective: '#8b5cf6',    // Violet-500 (measured)
    assessment: '#0891b2',   // Cyan-600 (clinical judgment)
    plan: '#059669',         // Emerald-600 (treatment)
  },
}
```

**Usage:**

- ROM measurements: Use clinical scale (normal/caution/warning/critical)
- Pain scales: Use clinical scale
- SOAP sections: Use context colors for visual coding
- Progress bars: Use clinical scale based on thresholds

#### Typography Scale

**Current:** Default Tailwind scale

**Proposed Clinical Scale:**

```js
fontSize: {
  // Clinical data sizes (smaller for density)
  'clinical-xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.01em' }],     // 11px
  'clinical-sm': ['0.8125rem', { lineHeight: '1.25rem', letterSpacing: '0.01em' }],  // 13px
  'clinical-base': ['0.9375rem', { lineHeight: '1.5rem' }],                          // 15px
  'clinical-lg': ['1.0625rem', { lineHeight: '1.75rem' }],                           // 17px

  // Data display (monospace for measurements)
  'data-xs': ['0.6875rem', { lineHeight: '1rem', fontFamily: 'monospace' }],
  'data-sm': ['0.8125rem', { lineHeight: '1.25rem', fontFamily: 'monospace' }],
  'data-base': ['0.9375rem', { lineHeight: '1.5rem', fontFamily: 'monospace' }],
}
```

**Usage:**

- Patient names: `text-lg font-semibold`
- Section headers: `text-base font-medium`
- Data labels: `clinical-sm text-muted`
- Measurements: `data-base clinical-normal`
- Metadata: `clinical-xs text-muted`

#### Spacing System

**Current:** Default Tailwind (0, 1, 2, 3, 4, 6, 8, 12, 16...)

**Proposed Clinical Density Modes:**

```js
spacing: {
  // Clinical density modes
  'clinical-compact': '0.75rem',      // 12px - high-density tables
  'clinical-comfortable': '1rem',     // 16px - default
  'clinical-spacious': '1.5rem',      // 24px - easy reading

  // Section spacing
  'section-gap': '2rem',              // Between major sections
  'card-gap': '1rem',                 // Between cards
}
```

**Usage:**

- User preference: Allow clinician to choose density mode
- Default: comfortable
- Tables: compact mode by default
- Forms: spacious mode for clarity

#### Responsive Strategy

**Desktop-First for Clinical, Mobile-Friendly for Context**

**Rationale:** Clinicians primarily use desktop/laptop during patient encounters. Mobile/tablet is for quick reference, not primary documentation.

**Breakpoint Strategy:**

```js
// tailwind.config.js
screens: {
  'tablet': '768px',     // iPad (portrait)
  'laptop': '1024px',    // Small laptop
  'desktop': '1280px',   // Standard desktop
  'wide': '1536px',      // Wide desktop
}
```

**Responsive Patterns:**

**Desktop (1280px+):**

- Sidebar always visible (w-64)
- Two-column layouts (demographics + actions)
- Inline modals/popovers preferred over full-screen
- Charts show full detail

**Laptop (1024px - 1280px):**

- Sidebar always visible
- Single-column layouts
- Modals use default size
- Charts slightly condensed

**Tablet (768px - 1024px):**

- Sidebar collapsible (hamburger menu)
- Single-column layouts
- Modals use more screen space
- Tables scroll horizontally

**Mobile (<768px):**

- Sidebar hidden (hamburger menu)
- Stack everything vertically
- Modals are full-screen
- Tables show condensed card view instead

---

### Summary: Future UX Principles

- **Clinical Clarity:** Every design choice serves clinical workflow
- **Speed of Use:** <3 clicks to common actions, keyboard-first
- **Information Proximity:** Related data in same view, inline context
- **Consistency:** Predictable patterns, documented in Storybook
- **Scalability:** Virtual scrolling, pagination, code splitting
- **MVP Focus:** Functional completeness before visual perfection

#### The Goal

> Create an EMR that clinicians prefer to use because it makes their job easier, not because it looks pretty. Beautiful design is a byproduct of thoughtful clinical workflow optimization.

---

**End of Document**
