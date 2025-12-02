# Keyboard Shortcuts System

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** Medium - Power user productivity
**Estimated Effort:** 1 day
**Dependencies:** Command Palette (recommended)
**Status:** Planned

---

## Overview

Implement a keyboard shortcuts system for power users. Clinical apps benefit hugely from keyboard navigation since clinicians often have their hands on the keyboard while documenting.

### Goals
- Global shortcuts (work anywhere in the app)
- Context-specific shortcuts (work only on certain pages)
- Shortcuts help modal (show all available shortcuts)
- No conflicts with browser/OS shortcuts

---

## Technical Approach

Use a lightweight hooks-based approach. Options:

1. **Custom implementation** (recommended for control)
2. **react-hotkeys-hook** package (~2kb, well-maintained)

```bash
npm install react-hotkeys-hook
```

---

## Shortcut Categories

### Global Shortcuts (Work Everywhere)
| Shortcut | Action | Notes |
|----------|--------|-------|
| `Cmd+K` | Open command palette | Primary navigation |
| `Cmd+/` | Open shortcuts help | Shows all shortcuts |
| `Escape` | Close modal/dialog | Standard behavior |
| `Cmd+Shift+P` | Go to patients | Quick nav |
| `Cmd+Shift+D` | Go to dashboard | Quick nav |

### Patient Page Shortcuts
| Shortcut | Action | Notes |
|----------|--------|-------|
| `N` | New patient | Opens create modal |
| `/` | Focus search | Jump to search input |
| `J` / `K` | Navigate rows | Vim-style navigation |
| `Enter` | Open selected | View patient detail |

### Patient Detail Shortcuts
| Shortcut | Action | Notes |
|----------|--------|-------|
| `E` | Edit patient | Opens edit modal |
| `A` | Add allergy | Opens allergy modal |
| `M` | Add medication | Opens medication modal |
| `1-9` | Switch tabs | Tab navigation |

### Form Shortcuts
| Shortcut | Action | Notes |
|----------|--------|-------|
| `Cmd+Enter` | Submit form | Quick save |
| `Cmd+S` | Save (auto-save forms) | Force save |
| `Escape` | Cancel/close | Standard |

---

## Implementation

### Step 1: Keyboard Shortcuts Provider

**File:** `apps/clinician-web/src/components/keyboard/KeyboardShortcutsProvider.tsx`

```typescript
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useHotkeys } from 'react-hotkeys-hook';

interface ShortcutDefinition {
  key: string;
  description: string;
  action: () => void;
  scope?: 'global' | string;  // Page-specific scope
  enabled?: boolean;
}

interface KeyboardShortcutsContextType {
  registerShortcut: (shortcut: ShortcutDefinition) => void;
  unregisterShortcut: (key: string, scope?: string) => void;
  shortcuts: ShortcutDefinition[];
  showHelp: boolean;
  setShowHelp: (show: boolean) => void;
  currentScope: string;
  setCurrentScope: (scope: string) => void;
}

const KeyboardShortcutsContext = React.createContext<KeyboardShortcutsContextType | null>(null);

export function useKeyboardShortcuts() {
  const context = React.useContext(KeyboardShortcutsContext);
  if (!context) {
    throw new Error('useKeyboardShortcuts must be used within KeyboardShortcutsProvider');
  }
  return context;
}

export function KeyboardShortcutsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [shortcuts, setShortcuts] = React.useState<ShortcutDefinition[]>([]);
  const [showHelp, setShowHelp] = React.useState(false);
  const [currentScope, setCurrentScope] = React.useState('global');

  const registerShortcut = React.useCallback((shortcut: ShortcutDefinition) => {
    setShortcuts(prev => {
      // Remove existing shortcut with same key+scope
      const filtered = prev.filter(
        s => !(s.key === shortcut.key && s.scope === shortcut.scope)
      );
      return [...filtered, shortcut];
    });
  }, []);

  const unregisterShortcut = React.useCallback((key: string, scope?: string) => {
    setShortcuts(prev =>
      prev.filter(s => !(s.key === key && s.scope === (scope || 'global')))
    );
  }, []);

  // Global shortcuts
  useHotkeys('meta+/', (e) => {
    e.preventDefault();
    setShowHelp(prev => !prev);
  }, { enableOnFormTags: false });

  useHotkeys('meta+shift+p', (e) => {
    e.preventDefault();
    router.push('/patients');
  }, { enableOnFormTags: false });

  useHotkeys('meta+shift+d', (e) => {
    e.preventDefault();
    router.push('/dashboard');
  }, { enableOnFormTags: false });

  useHotkeys('escape', () => {
    if (showHelp) setShowHelp(false);
  });

  return (
    <KeyboardShortcutsContext.Provider
      value={{
        registerShortcut,
        unregisterShortcut,
        shortcuts,
        showHelp,
        setShowHelp,
        currentScope,
        setCurrentScope,
      }}
    >
      {children}
      <ShortcutsHelpModal open={showHelp} onClose={() => setShowHelp(false)} />
    </KeyboardShortcutsContext.Provider>
  );
}
```

### Step 2: Shortcuts Help Modal

**File:** `apps/clinician-web/src/components/keyboard/ShortcutsHelpModal.tsx`

```typescript
'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@physio-ai/ui';
import { useKeyboardShortcuts } from './KeyboardShortcutsProvider';

interface ShortcutsHelpModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_SECTIONS = [
  {
    title: 'Global',
    shortcuts: [
      { key: '⌘ K', description: 'Open command palette' },
      { key: '⌘ /', description: 'Show keyboard shortcuts' },
      { key: '⌘ ⇧ P', description: 'Go to Patients' },
      { key: '⌘ ⇧ D', description: 'Go to Dashboard' },
      { key: 'Esc', description: 'Close modal/dialog' },
    ],
  },
  {
    title: 'Patient List',
    shortcuts: [
      { key: 'N', description: 'New patient' },
      { key: '/', description: 'Focus search' },
      { key: 'J / K', description: 'Navigate up/down' },
      { key: 'Enter', description: 'Open selected patient' },
    ],
  },
  {
    title: 'Patient Detail',
    shortcuts: [
      { key: 'E', description: 'Edit patient' },
      { key: 'A', description: 'Add allergy' },
      { key: 'M', description: 'Add medication' },
      { key: '1-9', description: 'Switch tabs' },
    ],
  },
  {
    title: 'Forms',
    shortcuts: [
      { key: '⌘ Enter', description: 'Submit form' },
      { key: '⌘ S', description: 'Save' },
      { key: 'Esc', description: 'Cancel' },
    ],
  },
];

export function ShortcutsHelpModal({ open, onClose }: ShortcutsHelpModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {SHORTCUT_SECTIONS.map(section => (
            <div key={section.title}>
              <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                {section.title}
              </h3>
              <div className="space-y-1">
                {section.shortcuts.map(shortcut => (
                  <div
                    key={shortcut.key}
                    className="flex items-center justify-between py-1"
                  >
                    <span className="text-sm">{shortcut.description}</span>
                    <kbd className="px-2 py-1 text-xs font-mono bg-muted rounded">
                      {shortcut.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t text-center text-xs text-muted-foreground">
          Press <kbd className="px-1 bg-muted rounded">⌘ /</kbd> to toggle this help
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

### Step 3: usePageShortcuts Hook

**File:** `apps/clinician-web/src/hooks/usePageShortcuts.ts`

```typescript
'use client';

import { useEffect } from 'react';
import { useHotkeys, Options } from 'react-hotkeys-hook';
import { useKeyboardShortcuts } from '@/components/keyboard/KeyboardShortcutsProvider';

interface ShortcutConfig {
  key: string;
  description: string;
  action: () => void;
  options?: Options;
}

/**
 * Register page-specific keyboard shortcuts
 *
 * @example
 * usePageShortcuts('patients', [
 *   { key: 'n', description: 'New patient', action: () => setCreateModalOpen(true) },
 *   { key: '/', description: 'Focus search', action: () => searchRef.current?.focus() },
 * ]);
 */
export function usePageShortcuts(
  scope: string,
  shortcuts: ShortcutConfig[]
) {
  const { setCurrentScope } = useKeyboardShortcuts();

  // Set current scope on mount
  useEffect(() => {
    setCurrentScope(scope);
    return () => setCurrentScope('global');
  }, [scope, setCurrentScope]);

  // Register each shortcut
  shortcuts.forEach(({ key, action, options }) => {
    useHotkeys(
      key,
      (e) => {
        e.preventDefault();
        action();
      },
      {
        enableOnFormTags: false, // Don't trigger in inputs by default
        ...options,
      },
      [action]
    );
  });
}
```

### Step 4: Usage in Pages

**File:** Example in `apps/clinician-web/src/app/patients/page.tsx`

```typescript
'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePageShortcuts } from '@/hooks/usePageShortcuts';

export default function PatientsPage() {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Register page shortcuts
  usePageShortcuts('patients', [
    {
      key: 'n',
      description: 'New patient',
      action: () => setCreateModalOpen(true),
    },
    {
      key: '/',
      description: 'Focus search',
      action: () => searchRef.current?.focus(),
    },
    {
      key: 'j',
      description: 'Next row',
      action: () => setSelectedIndex(i => Math.min(i + 1, patients.length - 1)),
    },
    {
      key: 'k',
      description: 'Previous row',
      action: () => setSelectedIndex(i => Math.max(i - 1, 0)),
    },
    {
      key: 'enter',
      description: 'Open selected',
      action: () => {
        if (patients[selectedIndex]) {
          router.push(`/patients/${patients[selectedIndex].id}`);
        }
      },
    },
  ]);

  return (
    // ... page content with searchRef attached to Input
  );
}
```

---

## Integration in Layout

**File:** `apps/clinician-web/src/app/layout.tsx`

```typescript
import { KeyboardShortcutsProvider } from '../components/keyboard/KeyboardShortcutsProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <GraphQLProvider>
            <AuthProvider>
              <CommandPaletteProvider>
                <KeyboardShortcutsProvider>
                  {children}
                </KeyboardShortcutsProvider>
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

---

## Keyboard Indicator in Header

Add a small keyboard icon that opens the shortcuts help:

```typescript
// In Header.tsx
import { useKeyboardShortcuts } from '../keyboard/KeyboardShortcutsProvider';
import { Keyboard } from 'lucide-react';

const { setShowHelp } = useKeyboardShortcuts();

<Button
  variant="ghost"
  size="icon"
  onClick={() => setShowHelp(true)}
  title="Keyboard shortcuts (⌘/)"
>
  <Keyboard className="h-4 w-4" />
</Button>
```

---

## Important Considerations

### Avoiding Conflicts
- Don't use browser shortcuts (`Cmd+T`, `Cmd+W`, `Cmd+N` for new window)
- Don't use OS shortcuts (`Cmd+Space`, `Cmd+Tab`)
- Test on both Mac and Windows (Cmd vs Ctrl)
- Disable shortcuts when typing in inputs (`enableOnFormTags: false`)

### Cross-Platform Keys
```typescript
// react-hotkeys-hook handles this automatically:
// 'meta+k' = Cmd+K on Mac, Ctrl+K on Windows

// For display, detect platform:
const isMac = typeof window !== 'undefined' && navigator.platform.includes('Mac');
const modKey = isMac ? '⌘' : 'Ctrl';
```

### Accessibility
- All shortcut actions must be achievable without shortcuts
- Shortcuts are enhancements, not requirements
- Document shortcuts in help modal
- Consider users who can't use certain key combinations

---

## Testing Checklist

- [ ] `Cmd+/` opens shortcuts help modal
- [ ] `Cmd+K` opens command palette
- [ ] `Escape` closes open modals
- [ ] `Cmd+Shift+P` navigates to patients
- [ ] `Cmd+Shift+D` navigates to dashboard
- [ ] Page-specific shortcuts work (N for new patient)
- [ ] Shortcuts don't fire when typing in inputs
- [ ] Shortcuts work on both Mac and Windows
- [ ] Help modal shows all available shortcuts
- [ ] No conflicts with browser shortcuts

---

## Acceptance Criteria

1. **Global shortcuts** - Work from any page
2. **Page shortcuts** - Context-specific shortcuts
3. **Help modal** - Shows all available shortcuts
4. **No conflicts** - Don't override browser/OS shortcuts
5. **Form safety** - Don't trigger when typing
6. **Cross-platform** - Works on Mac and Windows

---

## Files to Create

1. `apps/clinician-web/src/components/keyboard/KeyboardShortcutsProvider.tsx`
2. `apps/clinician-web/src/components/keyboard/ShortcutsHelpModal.tsx`
3. `apps/clinician-web/src/components/keyboard/index.ts`
4. `apps/clinician-web/src/hooks/usePageShortcuts.ts`

## Dependencies

```bash
npm install react-hotkeys-hook
```
