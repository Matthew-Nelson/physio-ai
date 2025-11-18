# UI Component Library Roadmap

**Status:** In Progress
**Last Updated:** November 12, 2025

---

## 🎯 Objective

Expand the `@physio-ai/ui` component library with foundational components needed for clinical EMR workflows, using the new clinical design tokens and professional styling.

---

## ✅ Existing Components (22 total)

### Form Components (9)
- [x] Button - Multi-variant button
- [x] Input - Text input field
- [x] Textarea - Multi-line text area
- [x] Label - Form label
- [x] Checkbox - Checkbox component
- [x] Switch - Toggle switch
- [x] RadioGroup - Radio button group
- [x] Select - Dropdown select menu
- [x] Form - React Hook Form integration

### Layout Components (4)
- [x] Card - Container with header/content/footer
- [x] Separator - Horizontal/vertical divider
- [x] Alert - Alert/notification message
- [x] Tabs - Tab navigation interface

### Dialog Components (1)
- [x] Dialog - Modal dialog with overlay

### Data Display Components (4)
- [x] Table - Data table
- [x] Badge - Status badge
- [x] Avatar - User avatar with fallback
- [x] Skeleton - Loading skeleton placeholder

### Utility Components (2)
- [x] Tooltip - Hover tooltip
- [x] ScrollArea - Custom scrollable area

### Custom AI Components (3)
- [x] AIButton - AI-themed button
- [x] AIActionButton - Action button with AI styling
- [x] AIIndicator - AI status indicator

---

## 🚧 Components to Build (9 total)

### Phase 1: High Priority (Week 1) - 3 components
Dependencies: Installed ✅

1. **DropdownMenu** ✅ COMPLETE
   - **Purpose:** Context menus, action menus, nested menu items
   - **Use cases:** Patient actions, table row actions, navigation menus
   - **Radix primitive:** `@radix-ui/react-dropdown-menu` ✅
   - **Complexity:** Medium
   - **Est. time:** 30 minutes
   - **Status:** Complete

2. **Popover** ✅ COMPLETE
   - **Purpose:** Non-modal overlays, date pickers, filters
   - **Use cases:** Date selectors, filter panels, info popovers
   - **Radix primitive:** `@radix-ui/react-popover` ✅
   - **Complexity:** Medium
   - **Est. time:** 20 minutes
   - **Status:** Complete

3. **Toast** ✅ COMPLETE
   - **Purpose:** Success/error messages, transient notifications
   - **Use cases:** "Patient saved", "Error saving", "ROM captured"
   - **Radix primitive:** `@radix-ui/react-toast` ✅
   - **Complexity:** Medium
   - **Est. time:** 40 minutes
   - **Status:** Complete

### Phase 2: Core Components (Week 2) - 4 components
Dependencies: Need to install

4. **DatePicker** ✅ COMPLETE
   - **Purpose:** Date selection (DOB, appointments, encounters)
   - **Use cases:** Clinical workflows require dates everywhere
   - **Library:** `react-day-picker` ✅ Installed
   - **Complexity:** High
   - **Est. time:** 60 minutes
   - **Status:** Complete

5. **Progress** ✅ COMPLETE
   - **Purpose:** Linear progress indicators
   - **Use cases:** Goal progress, file uploads, multi-step forms
   - **Library:** Custom (no dependency)
   - **Complexity:** Low
   - **Est. time:** 15 minutes
   - **Status:** Complete

6. **Breadcrumbs** ✅ COMPLETE
   - **Purpose:** Navigation trail
   - **Use cases:** Patient List > John Smith > Encounter #123
   - **Library:** Custom (no dependency)
   - **Complexity:** Low
   - **Est. time:** 20 minutes
   - **Status:** Complete

7. **Accordion**
   - **Purpose:** Collapsible sections
   - **Use cases:** Patient history, encounter notes, sidebar navigation
   - **Radix primitive:** `@radix-ui/react-accordion` ❌ Need to install
   - **Complexity:** Medium
   - **Est. time:** 30 minutes
   - **Status:** To Do

### Phase 3: Advanced Components (Week 3) - 2 components
Dependencies: Need to install

8. **Sheet**
   - **Purpose:** Slide-in panels (drawer)
   - **Use cases:** Filters, mobile nav, patient switcher, notifications
   - **Library:** Build on Dialog (no new dependency)
   - **Complexity:** Medium
   - **Est. time:** 40 minutes
   - **Status:** To Do

9. **Combobox**
   - **Purpose:** Searchable dropdown (autocomplete)
   - **Use cases:** Medication search, ICD-10 codes, diagnosis search
   - **Library:** Build with Popover + Command
   - **Complexity:** High
   - **Est. time:** 60 minutes
   - **Status:** To Do

---

## 📦 Dependencies to Install

### Phase 1: Installed ✅
- `@radix-ui/react-dropdown-menu` ✅
- `@radix-ui/react-popover` ✅
- `@radix-ui/react-toast` ✅
- `@radix-ui/react-scroll-area` ✅

### Phase 2: Partially Installed
```bash
# Already installed:
# npm install react-day-picker date-fns -w @physio-ai/ui ✅

# Still need to install:
npm install @radix-ui/react-accordion -w @physio-ai/ui
```

### Phase 3: Need to Install (Optional)
```bash
npm install cmdk -w @physio-ai/ui  # For Command/Combobox
```

---

## 🎨 Design Tokens Integration

All new components will use the clinical design tokens defined in:
- `apps/clinician-web/tailwind.config.js`

### Color System
- **Clinical severity:** `clinical-normal`, `clinical-caution`, `clinical-warning`, `clinical-critical`
- **SOAP contexts:** `soap-subjective`, `soap-objective`, `soap-assessment`, `soap-plan`
- **Status colors:** `status-active`, `status-pending`, `status-completed`, etc.

### Typography
- `text-clinical-2xs` (10px)
- `text-clinical-xs` (11px)
- `text-clinical-sm` (13px)
- `text-clinical-base` (15px)
- `text-clinical-lg` (17px)

### Spacing
- `clinical-xs`, `clinical-sm`, `clinical-md`, `clinical-lg`, `clinical-xl`

---

## 📋 Component Checklist

Each component must have:

- [x] TypeScript types with proper prop interfaces
- [x] React.forwardRef for ref handling
- [x] displayName set for React DevTools
- [x] className prop for style overrides
- [x] Variants using class-variance-authority (CVA)
- [x] Accessibility (ARIA labels, keyboard navigation)
- [x] Documentation in component file (JSDoc comments + usage examples)
- [x] Export from `src/index.ts`
- [x] **Storybook story file** (see Storybook Requirements below)

---

## 📚 Storybook Requirements

**All components MUST have Storybook stories.** This is a mandatory requirement for documentation, testing, and visual regression.

### Story File Location
Stories must be colocated with components:
```
libs/ui/src/components/ui/
├── button.tsx
├── button.stories.tsx  ✅ Story file next to component
├── card.tsx
├── card.stories.tsx    ✅ Story file next to component
```

### Required Stories Per Component

Each component story file must include:

1. **Default Story** - Basic usage with default props
2. **Variants Story** - All visual variants (if applicable)
3. **States Story** - All interactive states (hover, focus, disabled, etc.)
4. **Clinical Use Case** - At least one realistic EMR/clinical example

### Story File Template

```typescript
import type { Meta, StoryObj } from '@storybook/react';
import { ComponentName } from './component-name.js';

const meta = {
  title: 'UI/ComponentName',           // Category in Storybook sidebar
  component: ComponentName,
  parameters: {
    layout: 'centered',                // or 'fullscreen', 'padded'
  },
  tags: ['autodocs'],                  // Auto-generate documentation
  argTypes: {
    // Define controls for interactive props
    variant: {
      control: 'select',
      options: ['default', 'secondary'],
      description: 'Visual variant',
    },
  },
} satisfies Meta<typeof ComponentName>;

export default meta;
type Story = StoryObj<typeof meta>;

// 1. Default story
export const Default: Story = {
  args: {
    children: 'Example',
  },
};

// 2. Variants story
export const Variants: Story = {
  render: () => (
    <div className="flex gap-4">
      <ComponentName variant="default">Default</ComponentName>
      <ComponentName variant="secondary">Secondary</ComponentName>
    </div>
  ),
};

// 3. Clinical use case
export const ClinicalExample: Story = {
  render: () => (
    <ComponentName>
      {/* Realistic clinical scenario */}
    </ComponentName>
  ),
};
```

### Running Storybook

```bash
# Start Storybook dev server (from monorepo root)
npm run storybook

# Build static Storybook
npm run build-storybook

# View at http://localhost:6006
```

### Storybook Benefits

- **Visual Testing:** See all component variants at a glance
- **Documentation:** Auto-generated docs from TypeScript types
- **Isolation:** Test components without running full app
- **Interactive Controls:** Adjust props in real-time
- **Accessibility Testing:** Built-in a11y addon
- **Snapshot Testing:** Visual regression testing (future)

### Quality Gates

**A component is NOT considered complete until:**
- ✅ Component TypeScript file exists
- ✅ Component exported from `src/index.ts`
- ✅ **Storybook story file exists with all required stories**
- ✅ Story renders without errors in Storybook
- ✅ All variants and states are documented in stories
- ✅ At least one clinical use case story exists

---

## 🚀 Build Process

### For Each Component:

1. **Create component file** in `libs/ui/src/components/ui/`
2. **Use clinical design tokens** where appropriate
3. **Export from index.ts**
4. **Build library:** `npm run build:ui`
5. **Create Storybook story** with all required examples
6. **User validates in Storybook** before moving to next component

### Example Workflow:

```bash
# 1. Create component
touch libs/ui/src/components/ui/popover.tsx

# 2. Implement component (use existing Radix primitive)
# ... code ...

# 3. Export from index
echo "export * from './components/ui/popover.js';" >> libs/ui/src/index.ts

# 4. Build library
npm run build:ui

# 5. Create Storybook story
touch libs/ui/src/components/ui/popover.stories.tsx
# ... implement stories (Default, Variants, States, Clinical Use Cases) ...

# 6. View in Storybook
npm run storybook
# View at http://localhost:6006

# 7. User validates
# User reviews component in Storybook, provides feedback, iterate as needed
```

---

## 📊 Progress Tracker

| Component | Status | Complexity | Time Est. | Actual Time | Notes |
|-----------|--------|------------|-----------|-------------|-------|
| DropdownMenu | ✅ Complete | Medium | 30 min | ~30 min | Built with full features |
| Popover | ✅ Complete | Medium | 20 min | ~20 min | Built with all positioning options |
| Toast | ✅ Complete | Medium | 40 min | ~40 min | Toast + useToast hook + Toaster |
| DatePicker | ✅ Complete | High | 60 min | ~60 min | Calendar + DatePicker with all formats |
| Progress | ✅ Complete | Low | 15 min | ~15 min | With clinical use case stories |
| Breadcrumbs | ✅ Complete | Low | 20 min | ~20 min | Composition-based with 7 subcomponents |
| Accordion | ⚪ To Do | Medium | 30 min | - | Need dependency |
| Sheet | ⚪ To Do | Medium | 40 min | - | - |
| Combobox | ⚪ To Do | High | 60 min | - | Need dependency |

**Total estimated time:** ~5 hours
**Completed:** 6/9 (67%)

---

## 🎯 Success Criteria

### Component Quality
- [ ] All 9 components built and tested
- [ ] All components use clinical design tokens appropriately
- [ ] All components have comprehensive TypeScript types
- [ ] All components are accessible (WCAG AA minimum)
- [ ] All components have Storybook stories

### Documentation
- [ ] Each component has usage examples in file (JSDoc comments)
- [ ] Storybook stories demonstrate all variants and use cases
- [ ] README updated with new components

### Integration
- [ ] All components exported from `@physio-ai/ui`
- [ ] Clinical web app can import and use all components
- [ ] Storybook documentation is complete and accurate

---

## 📝 Notes

- **Clinical context:** All components should work well in clinical/medical settings
- **Professional aesthetics:** Avoid overly playful or consumer-focused styling
- **Data density:** Components should support dense information display
- **Accessibility:** HIPAA compliance requires WCAG AA minimum
- **Consistency:** Follow existing component patterns (forwardRef, displayName, className prop)

---

**Next:** Build DropdownMenu component
