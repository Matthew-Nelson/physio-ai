# Command Palette (Cmd+K) Implementation

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** High Impact
**Estimated Effort:** 2-3 days
**Dependencies:** None
**Status:** Planned

---

## Overview

Implement a global command palette (triggered by `Cmd+K` / `Ctrl+K`) that enables:
- **Patient Search** - Find patients by name, MRN, DOB from anywhere
- **Quick Navigation** - Jump to any page instantly
- **Actions** - Execute common operations without navigating
- **Recent Patients** - Quick access to recently viewed patients

### Why This Matters
Every clinical app clinicians use (Epic, WebPT, Athena) has global patient search. This is table stakes for productivity. A command palette transforms a "click around" experience into a "type and go" experience.

---

## Technical Approach

### Recommended Package: `cmdk`
[cmdk](https://cmdk.paco.me/) is the same command menu library that shadcn/ui uses. It's:
- Accessible (full keyboard navigation)
- Composable (works with our existing components)
- Small (~3kb gzipped)
- Used by Vercel, Linear, Raycast

```bash
npm install cmdk
```

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│  CommandPalette (Global Provider)                        │
│  ┌─────────────────────────────────────────────────────┐│
│  │  CommandDialog (Modal)                               ││
│  │  ┌─────────────────────────────────────────────────┐││
│  │  │  CommandInput (Search box)                      │││
│  │  └─────────────────────────────────────────────────┘││
│  │  ┌─────────────────────────────────────────────────┐││
│  │  │  CommandList                                    │││
│  │  │  ├── CommandGroup: "Recent Patients"            │││
│  │  │  │   └── CommandItem: John Smith (MRN-001)      │││
│  │  │  │   └── CommandItem: Jane Doe (MRN-002)        │││
│  │  │  ├── CommandGroup: "Search Results"             │││
│  │  │  │   └── CommandItem: (dynamic from search)     │││
│  │  │  ├── CommandGroup: "Navigation"                 │││
│  │  │  │   └── CommandItem: → Dashboard               │││
│  │  │  │   └── CommandItem: → Patients                │││
│  │  │  │   └── CommandItem: → Exercises               │││
│  │  │  ├── CommandGroup: "Actions"                    │││
│  │  │  │   └── CommandItem: + New Patient             │││
│  │  │  │   └── CommandItem: + New Case                │││
│  │  │  └─────────────────────────────────────────────┘││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Step 1: Create Command Palette Component

**File:** `apps/clinician-web/src/components/command-palette/CommandPalette.tsx`

```typescript
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import { useQuery, useLazyQuery } from '@apollo/client';
import { useDebounce } from '@/hooks/useDebounce';
import {
  Search,
  User,
  LayoutDashboard,
  Dumbbell,
  Plus,
  Clock,
  ArrowRight
} from 'lucide-react';
import { Dialog, DialogContent } from '@physio-ai/ui';
import { SEARCH_PATIENTS } from '@/lib/graphql-queries';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const debouncedSearch = useDebounce(search, 300);

  // Recent patients from localStorage
  const [recentPatients, setRecentPatients] = React.useState<Patient[]>([]);

  // Search patients query (lazy - only when search term exists)
  const [searchPatients, { data: searchResults, loading }] = useLazyQuery(SEARCH_PATIENTS);

  // Load recent patients on mount
  React.useEffect(() => {
    const stored = localStorage.getItem('recentPatients');
    if (stored) {
      setRecentPatients(JSON.parse(stored));
    }
  }, [open]);

  // Search when debounced term changes
  React.useEffect(() => {
    if (debouncedSearch.length >= 2) {
      searchPatients({ variables: { search: debouncedSearch, limit: 5 } });
    }
  }, [debouncedSearch, searchPatients]);

  const handleSelect = (callback: () => void) => {
    callback();
    onOpenChange(false);
    setSearch('');
  };

  const navigateToPatient = (patient: Patient) => {
    // Add to recent patients
    addToRecentPatients(patient);
    router.push(`/patients/${patient.id}`);
  };

  const addToRecentPatients = (patient: Patient) => {
    const updated = [
      patient,
      ...recentPatients.filter(p => p.id !== patient.id)
    ].slice(0, 5); // Keep last 5

    localStorage.setItem('recentPatients', JSON.stringify(updated));
    setRecentPatients(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 max-w-[640px] overflow-hidden">
        <Command className="rounded-lg border-none" loop>
          {/* Search Input */}
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Search patients, navigate, or take action..."
              className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
            />
            {loading && (
              <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
            )}
          </div>

          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              No results found.
            </Command.Empty>

            {/* Recent Patients (shown when no search) */}
            {!search && recentPatients.length > 0 && (
              <Command.Group heading="Recent Patients">
                {recentPatients.map(patient => (
                  <Command.Item
                    key={patient.id}
                    value={`recent-${patient.id}`}
                    onSelect={() => handleSelect(() => navigateToPatient(patient))}
                    className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer aria-selected:bg-accent"
                  >
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="font-medium">
                        {patient.firstName} {patient.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        MRN: {patient.medicalRecordNumber || 'N/A'}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Search Results */}
            {search && searchResults?.searchPatients?.length > 0 && (
              <Command.Group heading="Patients">
                {searchResults.searchPatients.map(patient => (
                  <Command.Item
                    key={patient.id}
                    value={`patient-${patient.id}-${patient.firstName}-${patient.lastName}`}
                    onSelect={() => handleSelect(() => navigateToPatient(patient))}
                    className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer aria-selected:bg-accent"
                  >
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="font-medium">
                        {patient.firstName} {patient.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        MRN: {patient.medicalRecordNumber} • DOB: {patient.dateOfBirth}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Navigation */}
            <Command.Group heading="Navigation">
              <Command.Item
                value="dashboard"
                onSelect={() => handleSelect(() => router.push('/dashboard'))}
                className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer aria-selected:bg-accent"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Command.Item>
              <Command.Item
                value="patients"
                onSelect={() => handleSelect(() => router.push('/patients'))}
                className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer aria-selected:bg-accent"
              >
                <User className="h-4 w-4" />
                <span>Patients</span>
              </Command.Item>
              <Command.Item
                value="exercises"
                onSelect={() => handleSelect(() => router.push('/exercises'))}
                className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer aria-selected:bg-accent"
              >
                <Dumbbell className="h-4 w-4" />
                <span>Exercise Library</span>
              </Command.Item>
            </Command.Group>

            {/* Actions */}
            <Command.Group heading="Actions">
              <Command.Item
                value="new-patient"
                onSelect={() => handleSelect(() => {
                  router.push('/patients?action=create');
                })}
                className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer aria-selected:bg-accent"
              >
                <Plus className="h-4 w-4" />
                <span>New Patient</span>
                <kbd className="ml-auto text-xs bg-muted px-1.5 py-0.5 rounded">
                  ⌘ N
                </kbd>
              </Command.Item>
            </Command.Group>
          </Command.List>

          {/* Footer */}
          <div className="border-t px-3 py-2 text-xs text-muted-foreground flex items-center gap-4">
            <span><kbd className="bg-muted px-1 rounded">↑↓</kbd> Navigate</span>
            <span><kbd className="bg-muted px-1 rounded">↵</kbd> Select</span>
            <span><kbd className="bg-muted px-1 rounded">Esc</kbd> Close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
```

### Step 2: Create useDebounce Hook

**File:** `apps/clinician-web/src/hooks/useDebounce.ts`

```typescript
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  const debouncedCallback = ((...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    const newTimeoutId = setTimeout(() => {
      callback(...args);
    }, delay);

    setTimeoutId(newTimeoutId);
  }) as T;

  return debouncedCallback;
}
```

### Step 3: Create Command Palette Provider

**File:** `apps/clinician-web/src/components/command-palette/CommandPaletteProvider.tsx`

```typescript
'use client';

import * as React from 'react';
import { CommandPalette } from './CommandPalette';

interface CommandPaletteContextType {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const CommandPaletteContext = React.createContext<CommandPaletteContextType | null>(null);

export function useCommandPalette() {
  const context = React.useContext(CommandPaletteContext);
  if (!context) {
    throw new Error('useCommandPalette must be used within CommandPaletteProvider');
  }
  return context;
}

export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  // Global keyboard shortcut
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K (Mac) or Ctrl+K (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }

      // Escape to close
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  return (
    <CommandPaletteContext.Provider value={{ open, setOpen }}>
      {children}
      <CommandPalette open={open} onOpenChange={setOpen} />
    </CommandPaletteContext.Provider>
  );
}
```

### Step 4: Add Search Query to GraphQL

**File:** `apps/clinician-web/src/lib/graphql-queries.ts` (add to existing file)

```typescript
export const SEARCH_PATIENTS = gql`
  query SearchPatients($search: String!, $limit: Int) {
    searchPatients(search: $search, limit: $limit) {
      id
      firstName
      lastName
      dateOfBirth
      medicalRecordNumber
      email
    }
  }
`;
```

### Step 5: Add Backend Search Resolver (if not exists)

**File:** `apps/backend/src/domains/patients/patients.resolvers.ts` (add to existing)

```typescript
// In Query resolvers
searchPatients: async (
  _parent: unknown,
  args: { search: string; limit?: number },
  context: GraphQLContext
) => {
  const user = requireAuth(context);
  const organizationId = getOrganizationId(context);

  const searchTerm = `%${args.search}%`;
  const limit = args.limit || 10;

  const result = await pool.query(
    `SELECT * FROM patients
     WHERE organization_id = $1
     AND (
       first_name ILIKE $2
       OR last_name ILIKE $2
       OR medical_record_number ILIKE $2
       OR CONCAT(first_name, ' ', last_name) ILIKE $2
     )
     ORDER BY last_name, first_name
     LIMIT $3`,
    [organizationId, searchTerm, limit]
  );

  return result.rows.map(mapToPatientEntity);
};
```

### Step 6: Integrate Provider in Layout

**File:** `apps/clinician-web/src/app/layout.tsx`

```typescript
import { CommandPaletteProvider } from '../components/command-palette/CommandPaletteProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <GraphQLProvider>
            <AuthProvider>
              <CommandPaletteProvider>
                {children}
              </CommandPaletteProvider>
              <Toaster />
            </AuthProvider>
          </GraphQLProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
```

### Step 7: Add Trigger Button to Header

**File:** `apps/clinician-web/src/components/layout/Header.tsx` (modify existing)

```typescript
import { useCommandPalette } from '../command-palette/CommandPaletteProvider';

export function Header({ user, onLogout }: HeaderProps) {
  const { setOpen } = useCommandPalette();

  return (
    <header>
      {/* ... existing logo ... */}

      {/* Search Trigger - Add this after logo */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground bg-muted/50 rounded-md hover:bg-muted transition-colors"
      >
        <Search className="h-4 w-4" />
        <span className="hidden md:inline">Search...</span>
        <kbd className="hidden md:inline-flex h-5 items-center gap-1 rounded border bg-background px-1.5 text-xs">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {/* ... rest of header ... */}
    </header>
  );
}
```

---

## File Structure

```
apps/clinician-web/src/
├── components/
│   └── command-palette/
│       ├── CommandPalette.tsx        # Main component
│       ├── CommandPaletteProvider.tsx # Context + keyboard handler
│       └── index.ts                   # Exports
├── hooks/
│   └── useDebounce.ts                 # Debounce hooks
└── lib/
    └── graphql-queries.ts             # Add SEARCH_PATIENTS query
```

---

## Features Breakdown

### 1. Patient Search
- Debounced search (300ms delay)
- Searches: first name, last name, MRN, full name
- Shows DOB and MRN in results
- Minimum 2 characters to trigger search

### 2. Recent Patients
- Stored in localStorage (persists across sessions)
- Shows last 5 viewed patients
- Updates when navigating to patient detail
- Shown when command palette opens with no search

### 3. Navigation
- Dashboard, Patients, Exercises, etc.
- Can be extended with more routes
- Keyboard shortcut hints shown

### 4. Actions
- "New Patient" action
- Can trigger modals via URL params or global state
- Extensible for future actions (New Encounter, etc.)

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+K` / `Ctrl+K` | Open command palette |
| `Escape` | Close command palette |
| `↑` / `↓` | Navigate options |
| `Enter` | Select option |
| Type anything | Filter/search |

---

## Testing Checklist

- [ ] `Cmd+K` opens palette on Mac
- [ ] `Ctrl+K` opens palette on Windows
- [ ] `Escape` closes palette
- [ ] Arrow keys navigate options
- [ ] Enter selects focused option
- [ ] Typing filters results
- [ ] Patient search returns results after 2+ characters
- [ ] Search is debounced (no query on every keystroke)
- [ ] Recent patients appear when opening with no search
- [ ] Clicking patient navigates to patient detail
- [ ] Patient added to recent list after navigation
- [ ] Navigation items work (Dashboard, Patients, etc.)
- [ ] "New Patient" action works
- [ ] Loading spinner shows during search
- [ ] "No results" message shows for empty searches
- [ ] Keyboard shortcut hint visible in header

---

## Acceptance Criteria

1. **Global access** - Command palette accessible from any authenticated page
2. **Patient search works** - Can find patients by name, MRN
3. **Recent patients tracked** - Last 5 patients shown for quick access
4. **Keyboard-first** - Full keyboard navigation without mouse
5. **Fast** - Search results appear within 500ms
6. **Accessible** - Screen reader friendly, proper ARIA labels
7. **Responsive** - Works on mobile (tap trigger instead of Cmd+K)

---

## Future Enhancements

1. **Fuzzy matching** - Use fuse.js for typo-tolerant search
2. **More actions** - New Encounter, New Case, New Prescription
3. **Search everything** - Include encounters, exercises, medications in results
4. **Shortcut customization** - Let users set their own shortcuts
5. **Command history** - Track and quick-access previously run commands

---

## Dependencies to Install

```bash
npm install cmdk
```

---

## Notes for Developer

- **cmdk handles accessibility** - Don't override its ARIA attributes
- **Keep search fast** - Use database indexes on searchable fields
- **localStorage limits** - Don't store too much in recent patients (5 is good)
- **Test keyboard shortcuts** - They can conflict with browser shortcuts
- **Mobile considerations** - `Cmd+K` doesn't work, need visible trigger button
