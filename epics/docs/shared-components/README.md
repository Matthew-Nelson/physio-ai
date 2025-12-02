# Shared Components & Infrastructure

This directory contains implementation documentation for feature-agnostic shared components that will improve the overall engineering quality of the Physio AI platform.

---

## Quick Reference

| Component | Priority | Effort | Dependencies |
|-----------|----------|--------|--------------|
| [Toast Integration](./toast-integration-sprint.md) | Quick Win | 0.5-1 day | None |
| [Command Palette](./command-palette-implementation.md) | High | 2-3 days | None |
| [Confirmation Dialog](./confirmation-dialog.md) | Patient Safety | 0.5 day | None |
| [useDebounce Hooks](./use-debounce-hooks.md) | Foundation | 0.5 day | None |
| [Clinical Code Autocomplete](./clinical-code-autocomplete.md) | High | 2-3 days | useDebounce |
| [DataTable](./data-table.md) | High | 2-3 days | useDebounce |
| [Keyboard Shortcuts](./keyboard-shortcuts.md) | Medium | 1 day | Command Palette (optional) |
| [Activity Timeline](./activity-timeline.md) | Medium | 1 day | None |
| [Global Loading State](./global-loading-state.md) | Low | 0.5 day | None |

**Total Estimated Effort:** 9-14 days

---

## Recommended Implementation Order

### Phase 1: Quick Wins (1-2 days)
1. **Toast Integration** - Immediate UX improvement, Toaster already wired up
2. **useDebounce Hooks** - Foundation for other components
3. **Confirmation Dialog** - Patient safety for destructive actions

### Phase 2: High-Impact (4-6 days)
4. **Command Palette** - Transforms app productivity
5. **Clinical Code Autocomplete** - Needed for Conditions epic (ICD-10)
6. **DataTable** - Unifies all list views

### Phase 3: Polish (3-4 days)
7. **Keyboard Shortcuts** - Power user productivity
8. **Activity Timeline** - Audit visibility, encounter timeline
9. **Global Loading State** - UX polish

---

## Component Dependencies

```
                                    ┌─────────────────┐
                                    │  Toast System   │
                                    │ (already wired) │
                                    └────────┬────────┘
                                             │
┌─────────────────┐                          │
│ useDebounce     │◄─────────────────────────┼─────────────────┐
│ Hooks           │                          │                 │
└────────┬────────┘                          │                 │
         │                                   │                 │
         ▼                                   ▼                 ▼
┌─────────────────┐               ┌─────────────────┐  ┌──────────────┐
│ Clinical Code   │               │ Command Palette │  │  DataTable   │
│ Autocomplete    │               │ (Cmd+K)         │  │              │
└─────────────────┘               └────────┬────────┘  └──────────────┘
                                           │
                                           ▼
                                  ┌─────────────────┐
                                  │ Keyboard        │
                                  │ Shortcuts       │
                                  └─────────────────┘
```

---

## NPM Packages to Install

```bash
# Required for multiple components
npm install cmdk                    # Command palette
npm install @tanstack/react-table   # DataTable
npm install react-hotkeys-hook      # Keyboard shortcuts
npm install date-fns                # Already installed - date formatting

# Optional (alternatives exist)
npm install use-debounce            # If not using custom hooks
npm install nprogress               # Simpler loading bar alternative
```

---

## Files to Create Summary

### Hooks (`apps/clinician-web/src/hooks/`)
- `useDebounce.ts` - Debounce value and callback hooks
- `useConfirmation.ts` - Convenience hook for confirmation dialogs
- `usePageShortcuts.ts` - Register page-specific keyboard shortcuts
- `useAsyncOperation.ts` - Wrap async operations with loading/error handling

### Components (`apps/clinician-web/src/components/`)
```
components/
├── ui/
│   ├── ConfirmationDialog.tsx
│   ├── GlobalProgressBar.tsx
│   ├── ActivityTimeline.tsx
│   └── DataTable/
│       ├── DataTable.tsx
│       ├── columns.tsx
│       └── index.ts
├── command-palette/
│   ├── CommandPalette.tsx
│   ├── CommandPaletteProvider.tsx
│   └── index.ts
├── keyboard/
│   ├── KeyboardShortcutsProvider.tsx
│   ├── ShortcutsHelpModal.tsx
│   └── index.ts
└── clinical/
    └── ClinicalCodeAutocomplete.tsx
```

### Contexts (`apps/clinician-web/src/contexts/`)
- `LoadingContext.tsx` - Global loading state management

### Types (`apps/clinician-web/src/types/`)
- `clinical-codes.ts` - Code system types and config

### Lib (`apps/clinician-web/src/lib/`)
- `clinical-codes/code-search.ts` - Code search service

### Data (`apps/clinician-web/public/data/`)
- `icd10-codes.json` - ICD-10-CM diagnosis codes
- `rxnorm-common.json` - Common medications (optional)
- `cvx-codes.json` - Vaccine codes (optional)

---

## Integration Points

### Root Layout (`apps/clinician-web/src/app/layout.tsx`)
After all components are implemented:

```typescript
import { LoadingProvider } from '../contexts/LoadingContext';
import { GlobalProgressBar } from '../components/ui/GlobalProgressBar';
import { CommandPaletteProvider } from '../components/command-palette';
import { KeyboardShortcutsProvider } from '../components/keyboard';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <GraphQLProvider>
            <AuthProvider>
              <LoadingProvider>
                <GlobalProgressBar />
                <CommandPaletteProvider>
                  <KeyboardShortcutsProvider>
                    {children}
                  </KeyboardShortcutsProvider>
                </CommandPaletteProvider>
                <Toaster />
              </LoadingProvider>
            </AuthProvider>
          </GraphQLProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
```

---

## Quality Checklist

Before marking any component complete:

- [ ] TypeScript compiles without errors
- [ ] Component is accessible (keyboard nav, ARIA labels)
- [ ] Works on mobile viewports
- [ ] Loading states handled
- [ ] Empty states handled
- [ ] Error states handled
- [ ] Documented with usage examples
- [ ] Tested manually with real data

---

## Notes for Developers

1. **Start with the doc** - Each doc has complete implementation code
2. **Follow existing patterns** - Match the established code style
3. **Test incrementally** - Don't build everything then test
4. **Ask for clarification** - If something is unclear, ask before implementing
5. **Update docs** - If you discover edge cases, update the doc for future reference

---

## Questions?

These docs should be self-contained, but if you need clarification:
1. Check the existing codebase for patterns (`apps/clinician-web/src/components/`)
2. Reference shadcn/ui documentation for base component APIs
3. Reach out to the team if blocked
