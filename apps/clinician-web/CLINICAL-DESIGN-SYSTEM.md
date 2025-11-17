# PhysioAI Clinical Design System

**Professional, WCAG AAA-compliant component library for clinical EMR workflows**

Version: 1.0.0
Created: November 12, 2025

---

## 🎯 Overview

This design system provides 8 foundational components optimized for clinical encounter workflows, with a professional color palette, clinical typography scale, and consistent spacing system.

**Key Principles:**
- **Clinical clarity through intelligent simplification**
- **Data-dense yet scannable** - Optimized for speed of use
- **Professional aesthetics** - Suitable for healthcare settings
- **WCAG AAA compliant** - All color combinations meet accessibility standards
- **Encounter-driven** - Built specifically for SOAP note workflows

---

## 🎨 Design Tokens

### Clinical Severity Colors

Used for ROM measurements, vital signs, goal progress, and any clinical data requiring severity indication.

```js
clinical: {
  normal: '#16a34a',    // Green 600 - Normal/healthy range
  caution: '#d97706',   // Amber 600 - Monitor closely
  warning: '#dc2626',   // Red 600 - Requires attention
  critical: '#991b1b',  // Red 800 - Urgent/dangerous
}
```

**Usage:**
- `text-clinical-normal` - Normal ROM, goal on track
- `bg-clinical-caution-light` - Caution-level vital sign
- `border-clinical-warning` - Warning-level alert

### SOAP Context Colors

Color-coded sections for Subjective, Objective, Assessment, Plan tabs.

```js
soap: {
  subjective: '#2563eb',  // Blue 600 - Patient report
  objective: '#7c3aed',   // Violet 600 - Clinical measurements
  assessment: '#0891b2',  // Cyan 600 - Clinical interpretation
  plan: '#059669',        // Emerald 600 - Treatment plan
}
```

**Usage:**
- `bg-soap-subjective-light` - Subjective tab background
- `border-l-soap-objective` - Objective tab left accent
- `text-soap-assessment-text` - Assessment section text

### Status Colors

Semantic colors for encounters, appointments, cases.

```js
status: {
  active: '#16a34a',      // Active treatment
  pending: '#d97706',     // Awaiting action
  completed: '#64748b',   // Finished
  cancelled: '#dc2626',   // Cancelled
  in_progress: '#2563eb', // Currently in progress
  draft: '#9333ea',       // Draft/unsaved
}
```

### Clinical Typography

Optimized for data-dense displays with clear hierarchy.

```js
fontSize: {
  'clinical-2xs': '0.625rem',   // 10px - Micro labels
  'clinical-xs': '0.6875rem',   // 11px - Timestamps, metadata
  'clinical-sm': '0.8125rem',   // 13px - Secondary data
  'clinical-base': '0.9375rem', // 15px - Primary data
  'clinical-lg': '1.0625rem',   // 17px - Section headings
}
```

### Clinical Spacing

Consistent spacing for comfortable data density.

```js
spacing: {
  'clinical-xs': '0.375rem',  // 6px - Tight spacing
  'clinical-sm': '0.625rem',  // 10px - Compact lists
  'clinical-md': '0.875rem',  // 14px - Default spacing
  'clinical-lg': '1.125rem',  // 18px - Section spacing
  'clinical-xl': '1.5rem',    // 24px - Major sections
}
```

---

## 📦 Components

### 1. PatientHeader

**Purpose:** Display patient demographic information consistently across the app.

**Variants:**
- Full display (encounter sidebar, patient detail)
- Compact display (modals, dropdowns, patient switcher)

**Props:**
```tsx
interface PatientHeaderProps {
  patient: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    medicalRecordNumber?: string;
    sex?: 'male' | 'female' | 'other' | 'unknown';
    preferredName?: string;
  };
  compact?: boolean;
  showAvatar?: boolean;
  avatarUrl?: string;
  className?: string;
}
```

**Usage:**
```tsx
// Full display
<PatientHeader patient={patient} />

// Compact display (patient switcher)
<PatientHeader patient={patient} compact />
```

**Features:**
- Avatar with initials fallback
- Calculated age from DOB
- MRN in monospace font
- Preferred name support
- Responsive truncation

---

### 2. ClinicalAlertBanner

**Purpose:** Display critical safety alerts (high-criticality allergies, drug interactions).

**Severity Levels:**
- `critical` - Deep red background (cannot be ignored)
- `warning` - Red with lighter background
- `caution` - Amber
- `info` - Blue (non-urgent notices)

**Props:**
```tsx
interface ClinicalAlertBannerProps {
  severity: 'critical' | 'warning' | 'caution' | 'info';
  message: string;
  detail?: string;
  compact?: boolean;
  onClick?: () => void;
  showChevron?: boolean;
  className?: string;
}
```

**Usage:**
```tsx
// Critical allergy alert
<ClinicalAlertBanner
  severity="critical"
  message="HIGH CRITICALITY: Penicillin"
  detail="Anaphylaxis reaction - 2023-05-10"
  onClick={() => openAllergyDetails('id')}
/>

// Compact inline caution
<ClinicalAlertBanner
  severity="caution"
  message="Patient sensitive to NSAIDs"
  compact
/>
```

**Accessibility:**
- ARIA labels
- Keyboard navigation (Enter/Space)
- Color + icon (not color alone)

---

### 3. GoalProgressCard

**Purpose:** Display treatment goal progress with auto-calculated percentage.

**Variants:**
- Full display (goal detail page, care plan)
- Compact display (encounter sidebar)

**Props:**
```tsx
interface GoalProgressCardProps {
  goal: string;
  baseline: number;
  current: number;
  target: number;
  unit: string;
  lastMeasuredDate?: string;
  targetDate?: string;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}
```

**Usage:**
```tsx
// Full display with ROM integration
<GoalProgressCard
  goal="Improve right knee ROM to 130°"
  baseline={95}
  current={latestRomMeasurement}  // Auto-updates from ROM
  target={130}
  unit="°"
  lastMeasuredDate={romDate}
  targetDate="2025-12-15"
/>

// Compact sidebar display
<GoalProgressCard
  goal="Pain reduction to 2/10"
  baseline={7}
  current={4}
  target={2}
  unit="/10"
  compact
/>
```

**Features:**
- Auto-calculated progress percentage
- Color-coded progress bar (green ≥75%, amber 50-74%, red <50%)
- Trend indicator (improving/declining/stable)
- Shows baseline → current → target
- Optional due date

---

### 4. SOAPTabGroup (+ SOAPTabIndicator)

**Purpose:** Vertical sidebar tabs for SOAP note sections with auto-save status.

**Design Decision:** Auto-save indicator shown on ACTIVE tab only (bottom-right of active tab).

**Props:**
```tsx
interface SOAPTabGroupProps {
  activeSection: 'subjective' | 'objective' | 'assessment' | 'plan';
  onSectionChange: (section: SOAPSection) => void;
  sectionStates: {
    [section]: {
      complete?: boolean;
      saveStatus?: 'saved' | 'saving' | 'unsaved' | 'error';
      lastSaved?: Date;
    };
  };
  className?: string;
}
```

**Usage:**
```tsx
const [activeSection, setActiveSection] = useState<SOAPSection>('subjective');
const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
const [lastSaved, setLastSaved] = useState(new Date());

<SOAPTabGroup
  activeSection={activeSection}
  onSectionChange={setActiveSection}
  sectionStates={{
    subjective: {
      complete: true,
      saveStatus: activeSection === 'subjective' ? saveStatus : undefined,
      lastSaved: activeSection === 'subjective' ? lastSaved : undefined,
    },
    objective: { complete: false },
    assessment: { complete: false },
    plan: { complete: false },
  }}
/>
```

**Features:**
- Vertical left-side tabs (vertical sidebar layout)
- Color-coded by SOAP section (left border accent)
- Completion checkmarks (green circle with check)
- Auto-save status (only on active tab)
- Keyboard navigation (arrow keys)

---

### 5. AutoSaveIndicator

**Purpose:** Display save status subtly in bottom-right corner.

**Expert Placement:** Bottom-right corner (fixed or absolute positioning).

**States:**
- `saving` - Animated spinner
- `saved` - Checkmark + relative time ("2 minutes ago")
- `unsaved` - Clock icon + warning color
- `error` - Alert icon + error color

**Props:**
```tsx
interface AutoSaveIndicatorProps {
  status: 'saved' | 'saving' | 'unsaved' | 'error';
  lastSaved?: Date;
  errorMessage?: string;
  position?: 'fixed' | 'absolute' | 'static';
  compact?: boolean;
  className?: string;
}
```

**Usage:**
```tsx
// Fixed position (global form)
<AutoSaveIndicator
  status={saveStatus}
  lastSaved={lastSaved}
  position="fixed"
/>

// Absolute within container
<div className="relative">
  <Textarea ... />
  <AutoSaveIndicator
    status={saveStatus}
    lastSaved={lastSaved}
    position="absolute"
  />
</div>

// With auto-save logic (2-second debounce)
useEffect(() => {
  setSaveStatus('unsaved');
  const timer = setTimeout(() => {
    setSaveStatus('saving');
    saveToBackend(data)
      .then(() => {
        setSaveStatus('saved');
        setLastSaved(new Date());
      })
      .catch(() => setSaveStatus('error'));
  }, 2000);
  return () => clearTimeout(timer);
}, [data]);
```

---

### 6. ClinicalDataRow (+ ClinicalDataList)

**Purpose:** Display key-value pairs in sidebar lists (conditions, medications, vitals).

**Design Philosophy:**
- Data is primary (bold), label is secondary (muted)
- Optional severity color-coding
- Consistent spacing creates rhythm

**Props:**
```tsx
interface ClinicalDataRowProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  severity?: 'normal' | 'caution' | 'warning' | 'critical' | null;
  asBadge?: boolean;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  compact?: boolean;
  onClick?: () => void;
  showChevron?: boolean;
  className?: string;
}
```

**Usage:**
```tsx
// Simple data row
<ClinicalDataRow
  label="Last Visit"
  value="Nov 8, 2025"
  icon={Calendar}
/>

// Severity-coded (vital sign)
<ClinicalDataRow
  label="Heart Rate"
  value="110 bpm"
  severity="caution"
  icon={Activity}
/>

// Clickable row
<ClinicalDataRow
  label="Primary Diagnosis"
  value="M25.561 - Right knee pain"
  icon={Stethoscope}
  onClick={() => openDetails('id')}
/>

// Full list with title
<ClinicalDataList title="Active Conditions">
  <ClinicalDataRow label="Primary" value="M25.561" onClick={...} />
  <ClinicalDataRow label="Secondary" value="M79.3" onClick={...} />
</ClinicalDataList>

// Compact list
<ClinicalDataList title="Visits" compact>
  <ClinicalDataRow label="Used" value="5/12" compact />
  <ClinicalDataRow label="Remaining" value="7" compact />
</ClinicalDataList>
```

---

### 7. ClinicalEmptyState

**Purpose:** Standardized empty state display for lists and sections.

**Variants:**
- `ClinicalEmptyState` - Generic empty state
- `NoDataEmptyState` - No data recorded
- `FilteredEmptyState` - No results match filters
- `ErrorEmptyState` - Error loading data

**Props:**
```tsx
interface ClinicalEmptyStateProps {
  icon?: LucideIcon;
  message: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };
  compact?: boolean;
  bordered?: boolean;
  className?: string;
}
```

**Usage:**
```tsx
// Generic empty state
<ClinicalEmptyState
  icon={Pill}
  message="No medications recorded"
  description="Add medications to track patient's current medications."
  action={{
    label: "Add Medication",
    onClick: () => setModalOpen(true)
  }}
/>

// Pre-configured variants
<NoDataEmptyState
  entityType="allergies"
  onAdd={() => setAddModalOpen(true)}
/>

<FilteredEmptyState
  onClearFilters={() => {
    setSearchTerm('');
    setFilters({});
  }}
/>

<ErrorEmptyState
  errorMessage="Failed to connect to server"
  onRetry={() => refetch()}
/>

// Replace existing empty states
{medications.length === 0 ? (
  <NoDataEmptyState entityType="medications" onAdd={openModal} />
) : (
  <MedicationList medications={medications} />
)}
```

---

## 🚀 Quick Start

### 1. Import Components

```tsx
import {
  PatientHeader,
  ClinicalAlertBanner,
  GoalProgressCard,
  SOAPTabGroup,
  AutoSaveIndicator,
  ClinicalDataRow,
  ClinicalDataList,
  ClinicalEmptyState,
  NoDataEmptyState,
} from '@/components/clinical';
```

### 2. Use Design Tokens

```tsx
// Colors
className="bg-clinical-normal text-clinical-normal-text"
className="border-l-soap-subjective"
className="text-status-active"

// Typography
className="text-clinical-sm"    // 13px secondary data
className="text-clinical-base"  // 15px primary data

// Spacing
className="space-y-clinical-md"   // 14px vertical spacing
className="gap-clinical-sm"       // 10px gap
className="p-clinical-lg"         // 18px padding
```

### 3. View Live Examples

```bash
npm run dev:web
```

Then navigate to:
- **Encounter prototype:** http://localhost:3000/encounters/1
- **Design system showcase:** http://localhost:3000/clinical-design-system

---

## 📊 Design System in Action: Encounter Flow

### Encounter Page Layout

```tsx
<div className="grid grid-cols-[320px_1fr] gap-6">
  {/* LEFT SIDEBAR - Patient Context */}
  <aside className="border-r p-clinical-md space-y-clinical-lg overflow-y-auto">
    <PatientHeader patient={patient} />

    <ClinicalAlertBanner
      severity="critical"
      message="HIGH CRITICALITY: Penicillin"
      onClick={openAllergyDetails}
    />

    <ClinicalDataList title="Active Conditions">
      <ClinicalDataRow label="Primary" value="M25.561" icon={Stethoscope} />
      <ClinicalDataRow label="Secondary" value="M79.3" icon={Stethoscope} />
    </ClinicalDataList>

    <GoalProgressCard
      goal="Improve knee ROM to 130°"
      baseline={95}
      current={120}
      target={130}
      unit="°"
      compact
    />

    <ClinicalDataList title="Current Medications" compact>
      <ClinicalDataRow label="Ibuprofen" value="400mg TID" icon={Pill} compact />
    </ClinicalDataList>
  </aside>

  {/* MAIN AREA - SOAP Note */}
  <main className="relative flex">
    {/* Vertical SOAP Tabs */}
    <SOAPTabGroup
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      sectionStates={sectionStates}
    />

    {/* SOAP Content */}
    <div className="flex-1">
      <Textarea value={soapData[activeSection]} ... />
    </div>

    {/* Auto-save Indicator */}
    <AutoSaveIndicator status={saveStatus} lastSaved={lastSaved} position="absolute" />
  </main>
</div>
```

---

## 🎓 Best Practices

### Color Usage

✅ **Do:**
- Use clinical severity colors for data with medical significance
- Use SOAP colors only for SOAP-related UI
- Use status colors for workflow states
- Ensure sufficient contrast (WCAG AAA)

❌ **Don't:**
- Use green for alerts/warnings (green = normal/good)
- Mix severity and status colors inconsistently
- Rely on color alone (always pair with icon/text)

### Typography

✅ **Do:**
- Use `clinical-sm` for labels and secondary data
- Use `clinical-base` for primary data and values
- Use `clinical-lg` for section headings
- Maintain consistent hierarchy

❌ **Don't:**
- Use standard Tailwind font sizes in clinical components
- Mix clinical and standard typography on same screen
- Use font sizes smaller than `clinical-2xs` (10px)

### Spacing

✅ **Do:**
- Use clinical spacing tokens consistently
- Stack lists with `space-y-clinical-sm` or `space-y-clinical-md`
- Use `gap-clinical-sm` for inline flex/grid elements
- Maintain rhythm with consistent spacing

❌ **Don't:**
- Use standard Tailwind spacing in clinical components
- Mix spacing scales within same component

### Component Patterns

✅ **Do:**
- Use `compact` variants in sidebars and space-constrained contexts
- Provide `onClick` handlers for interactive components
- Show completion indicators for multi-step flows
- Implement auto-save with 2-second debounce

❌ **Don't:**
- Make everything clickable (only when there's detail view)
- Hide save status from users (transparency builds trust)
- Use full components where compact would fit better

---

## 🔧 Customization

### Extending Colors

Add to `tailwind.config.js`:

```js
colors: {
  // Your organization's brand color
  brand: {
    primary: '#your-color',
    secondary: '#your-color',
  },
}
```

### Custom Components

Follow the established patterns:

```tsx
// Example: Custom vital signs card
export function VitalSignsCard({ vitals }) {
  return (
    <Card className="p-clinical-md">
      <ClinicalDataList title="Vital Signs" compact>
        <ClinicalDataRow
          label="Heart Rate"
          value={`${vitals.hr} bpm`}
          severity={getHRSeverity(vitals.hr)}
          icon={Heart}
          compact
        />
        <ClinicalDataRow
          label="Blood Pressure"
          value={`${vitals.systolic}/${vitals.diastolic}`}
          severity={getBPSeverity(vitals.systolic, vitals.diastolic)}
          icon={Activity}
          compact
        />
      </ClinicalDataList>
    </Card>
  );
}
```

---

## 📝 Migration Guide

### Replacing Existing Components

#### Before (inconsistent styling)

```tsx
<div className="flex items-center gap-3">
  <Avatar className="h-10 w-10">...</Avatar>
  <div>
    <div className="font-semibold">{patient.firstName} {patient.lastName}</div>
    <div className="text-sm text-muted-foreground">{patient.email}</div>
  </div>
</div>
```

#### After (using PatientHeader)

```tsx
<PatientHeader patient={patient} compact />
```

---

#### Before (hardcoded allergy alert)

```tsx
<div className="bg-red-50 border-l-4 border-red-600 p-4">
  <div className="flex items-start">
    <AlertTriangle className="h-5 w-5 text-red-600" />
    <div className="ml-3">
      <p className="font-bold text-red-800">HIGH CRITICALITY: Penicillin</p>
      <p className="text-sm text-red-700">Anaphylaxis reaction</p>
    </div>
  </div>
</div>
```

#### After (using ClinicalAlertBanner)

```tsx
<ClinicalAlertBanner
  severity="critical"
  message="HIGH CRITICALITY: Penicillin"
  detail="Anaphylaxis reaction - 2023-05-10"
  onClick={() => openAllergyDetails('id')}
/>
```

---

#### Before (inconsistent empty states)

```tsx
{medications.length === 0 && (
  <div className="text-center py-8">
    <p className="text-muted-foreground">No medications recorded</p>
  </div>
)}
```

#### After (using NoDataEmptyState)

```tsx
{medications.length === 0 && (
  <NoDataEmptyState
    entityType="medications"
    onAdd={() => setAddModalOpen(true)}
  />
)}
```

---

## 🎯 Next Steps

### Week 2: Complete Migration

1. **Replace existing patient displays** with `PatientHeader`
2. **Replace allergy warnings** with `ClinicalAlertBanner`
3. **Standardize empty states** with `ClinicalEmptyState` variants
4. **Add goal tracking** with `GoalProgressCard`

### Week 3: Build Encounter Page

1. **Implement vertical SOAP tabs** with `SOAPTabGroup`
2. **Add auto-save** with `AutoSaveIndicator`
3. **Build sidebar lists** with `ClinicalDataRow` + `ClinicalDataList`
4. **Integrate ROM capture** with goal auto-updates

### Week 4: Storybook Documentation

1. Set up Storybook
2. Document all 8 components
3. Add interactive controls
4. Deploy to Chromatic/Vercel

---

## 📚 Resources

- **Live Prototype:** `/encounters/1`
- **Design System Showcase:** `/clinical-design-system`
- **Tailwind Config:** `apps/clinician-web/tailwind.config.js`
- **Components:** `apps/clinician-web/src/components/clinical/`
- **Design Tokens:** See Tailwind config extensions

---

## 🤝 Contributing

When adding new components:

1. Follow the established naming convention (`Clinical*`, `SOAP*`)
2. Use clinical design tokens (colors, typography, spacing)
3. Provide both full and compact variants
4. Include comprehensive JSDoc comments
5. Add usage examples in component file
6. Update this README

---

**Questions?** Open an issue or reach out to the design system team.

**Version:** 1.0.0 (November 2025)
