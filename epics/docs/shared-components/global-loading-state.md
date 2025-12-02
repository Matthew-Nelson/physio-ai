# Global Loading State

**Type:** Engineering Improvement (UX Polish)
**Priority:** Low - Nice to have
**Estimated Effort:** 0.5 day
**Dependencies:** None
**Status:** Planned

---

## Overview

Implement a global loading indicator that provides visual feedback during:
- Page navigations
- Heavy data fetches
- Bulk operations
- Any async operation that takes > 200ms

### Current State
Each component manages its own loading state. This leads to:
- Inconsistent loading patterns
- No feedback during page transitions
- User uncertainty about whether something is happening

### Goal
A subtle, non-intrusive global loading indicator that:
- Shows during Next.js page navigations
- Can be triggered programmatically for long operations
- Doesn't block UI (non-modal)
- Matches the app's design system

---

## Design Options

### Option A: Top Progress Bar (Recommended)
A thin progress bar at the very top of the viewport (like GitHub, YouTube).
- **Pros:** Familiar, non-intrusive, works on all screen sizes
- **Cons:** Can be missed if user isn't looking at top

### Option B: Logo Spinner
The app logo pulses or spins in the header.
- **Pros:** Brand-reinforcing, always visible
- **Cons:** May be distracting, custom animation needed

### Option C: Overlay Spinner
A semi-transparent overlay with centered spinner.
- **Pros:** Very obvious
- **Cons:** Blocks interaction, feels heavy

**Recommendation:** Option A (Progress Bar) with Option B (Logo Spinner) as enhancement

---

## Implementation

### Step 1: Progress Bar Component

**File:** `apps/clinician-web/src/components/ui/GlobalProgress.tsx`

```typescript
'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@physio-ai/ui';

interface GlobalProgressProps {
  className?: string;
}

export function GlobalProgress({ className }: GlobalProgressProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  // Track navigation changes
  React.useEffect(() => {
    setLoading(true);
    setProgress(0);

    // Simulate progress
    const timer1 = setTimeout(() => setProgress(30), 100);
    const timer2 = setTimeout(() => setProgress(60), 200);
    const timer3 = setTimeout(() => setProgress(80), 400);
    const timer4 = setTimeout(() => {
      setProgress(100);
      setTimeout(() => setLoading(false), 200);
    }, 500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [pathname, searchParams]);

  if (!loading) return null;

  return (
    <div
      className={cn(
        'fixed top-0 left-0 right-0 z-[100] h-1 bg-transparent overflow-hidden',
        className
      )}
    >
      <div
        className="h-full bg-primary transition-all duration-300 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
```

### Step 2: Loading Context (For Programmatic Control)

**File:** `apps/clinician-web/src/contexts/LoadingContext.tsx`

```typescript
'use client';

import * as React from 'react';

interface LoadingContextType {
  isLoading: boolean;
  startLoading: (key?: string) => void;
  stopLoading: (key?: string) => void;
  loadingKeys: Set<string>;
}

const LoadingContext = React.createContext<LoadingContextType | null>(null);

export function useGlobalLoading() {
  const context = React.useContext(LoadingContext);
  if (!context) {
    throw new Error('useGlobalLoading must be used within LoadingProvider');
  }
  return context;
}

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [loadingKeys, setLoadingKeys] = React.useState<Set<string>>(new Set());

  const startLoading = React.useCallback((key: string = 'default') => {
    setLoadingKeys(prev => new Set(prev).add(key));
  }, []);

  const stopLoading = React.useCallback((key: string = 'default') => {
    setLoadingKeys(prev => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const isLoading = loadingKeys.size > 0;

  return (
    <LoadingContext.Provider value={{ isLoading, startLoading, stopLoading, loadingKeys }}>
      {children}
    </LoadingContext.Provider>
  );
}
```

### Step 3: Enhanced Progress Bar with Context

**File:** `apps/clinician-web/src/components/ui/GlobalProgressBar.tsx`

```typescript
'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useGlobalLoading } from '@/contexts/LoadingContext';
import { cn } from '@physio-ai/ui';

export function GlobalProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isLoading: contextLoading } = useGlobalLoading();

  const [navigating, setNavigating] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [visible, setVisible] = React.useState(false);

  const isLoading = navigating || contextLoading;

  // Handle navigation
  React.useEffect(() => {
    setNavigating(true);

    const timer = setTimeout(() => {
      setNavigating(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  // Animate progress
  React.useEffect(() => {
    if (isLoading) {
      setVisible(true);
      setProgress(0);

      const intervals = [
        setTimeout(() => setProgress(20), 50),
        setTimeout(() => setProgress(40), 150),
        setTimeout(() => setProgress(60), 300),
        setTimeout(() => setProgress(80), 500),
      ];

      return () => intervals.forEach(clearTimeout);
    } else {
      setProgress(100);
      const hideTimer = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 300);
      return () => clearTimeout(hideTimer);
    }
  }, [isLoading]);

  if (!visible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] h-0.5">
      {/* Background track */}
      <div className="absolute inset-0 bg-primary/20" />

      {/* Progress bar */}
      <div
        className={cn(
          'absolute inset-y-0 left-0 bg-primary transition-all',
          isLoading ? 'duration-[2000ms] ease-out' : 'duration-200 ease-in'
        )}
        style={{ width: `${progress}%` }}
      />

      {/* Glow effect */}
      <div
        className="absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent to-primary/50 blur-sm"
        style={{
          left: `${Math.max(0, progress - 10)}%`,
          opacity: isLoading ? 1 : 0,
          transition: 'opacity 200ms',
        }}
      />
    </div>
  );
}
```

### Step 4: useAsyncOperation Hook

**File:** `apps/clinician-web/src/hooks/useAsyncOperation.ts`

```typescript
'use client';

import { useState, useCallback } from 'react';
import { useGlobalLoading } from '@/contexts/LoadingContext';
import { toast } from 'sonner';

interface UseAsyncOperationOptions {
  showGlobalLoading?: boolean;
  loadingKey?: string;
  successMessage?: string;
  errorMessage?: string;
}

export function useAsyncOperation<T extends (...args: any[]) => Promise<any>>(
  operation: T,
  options: UseAsyncOperationOptions = {}
) {
  const {
    showGlobalLoading = true,
    loadingKey,
    successMessage,
    errorMessage = 'An error occurred',
  } = options;

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const { startLoading, stopLoading } = useGlobalLoading();

  const execute = useCallback(
    async (...args: Parameters<T>): Promise<Awaited<ReturnType<T>> | null> => {
      setIsLoading(true);
      setError(null);

      const key = loadingKey || `async-${Date.now()}`;
      if (showGlobalLoading) {
        startLoading(key);
      }

      try {
        const result = await operation(...args);

        if (successMessage) {
          toast.success(successMessage);
        }

        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        toast.error(errorMessage, { description: error.message });
        return null;
      } finally {
        setIsLoading(false);
        if (showGlobalLoading) {
          stopLoading(key);
        }
      }
    },
    [operation, showGlobalLoading, loadingKey, successMessage, errorMessage, startLoading, stopLoading]
  );

  return { execute, isLoading, error };
}
```

---

## Integration in Layout

**File:** `apps/clinician-web/src/app/layout.tsx`

```typescript
import { LoadingProvider } from '../contexts/LoadingContext';
import { GlobalProgressBar } from '../components/ui/GlobalProgressBar';

export default function RootLayout({ children }: { children: React.ReactNode }) {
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

## Usage Examples

### Automatic (Page Navigation)
Progress bar shows automatically during Next.js page transitions. No code needed.

### Manual (Long Operation)
```typescript
import { useGlobalLoading } from '@/contexts/LoadingContext';

function BulkExportButton() {
  const { startLoading, stopLoading } = useGlobalLoading();

  const handleExport = async () => {
    startLoading('bulk-export');
    try {
      await exportAllPatients();
    } finally {
      stopLoading('bulk-export');
    }
  };

  return <Button onClick={handleExport}>Export All</Button>;
}
```

### With useAsyncOperation Hook
```typescript
import { useAsyncOperation } from '@/hooks/useAsyncOperation';

function DeletePatientButton({ patientId }: { patientId: string }) {
  const [deletePatient] = useMutation(DELETE_PATIENT);

  const { execute, isLoading } = useAsyncOperation(
    () => deletePatient({ variables: { id: patientId } }),
    {
      successMessage: 'Patient deleted',
      errorMessage: 'Failed to delete patient',
    }
  );

  return (
    <Button onClick={execute} disabled={isLoading}>
      {isLoading ? 'Deleting...' : 'Delete'}
    </Button>
  );
}
```

### Multiple Concurrent Operations
```typescript
const { startLoading, stopLoading, loadingKeys } = useGlobalLoading();

// Start multiple operations
startLoading('fetch-patients');
startLoading('fetch-medications');

// Loading bar shows as long as any key is active

// Stop when done
stopLoading('fetch-patients');
// Still loading because 'fetch-medications' is active

stopLoading('fetch-medications');
// Now loading bar hides
```

---

## Optional: Header Logo Spinner

Add a subtle pulse to the logo when loading:

```typescript
// In Header.tsx
const { isLoading } = useGlobalLoading();

<div className={cn(
  'h-8 w-8 rounded-lg bg-primary flex items-center justify-center',
  isLoading && 'animate-pulse'
)}>
  <span className="text-primary-foreground font-bold text-sm">PA</span>
</div>
```

---

## Testing Checklist

- [ ] Progress bar appears on page navigation
- [ ] Progress bar animates smoothly
- [ ] Progress bar completes and hides
- [ ] Manual startLoading/stopLoading works
- [ ] Multiple concurrent operations work
- [ ] useAsyncOperation shows/hides loading
- [ ] Toast messages work with useAsyncOperation
- [ ] No flickering on fast navigations
- [ ] Works with slow network (simulated)

---

## Acceptance Criteria

1. **Automatic navigation feedback** - Progress bar on page changes
2. **Programmatic control** - Can trigger for custom operations
3. **Non-blocking** - Doesn't prevent user interaction
4. **Subtle** - Doesn't distract from content
5. **Consistent** - Same behavior across all pages
6. **No flicker** - Doesn't show for instant operations

---

## Files to Create

1. `apps/clinician-web/src/components/ui/GlobalProgressBar.tsx`
2. `apps/clinician-web/src/contexts/LoadingContext.tsx`
3. `apps/clinician-web/src/hooks/useAsyncOperation.ts`

## Dependencies

None - uses existing Next.js and React APIs.

---

## CSS Alternative (Simpler)

If you want the absolute minimum implementation, you can use NProgress:

```bash
npm install nprogress @types/nprogress
```

```typescript
// In layout.tsx or a provider
'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';

NProgress.configure({ showSpinner: false });

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    NProgress.done();
    return () => {
      NProgress.start();
    };
  }, [pathname, searchParams]);

  return null;
}
```

Then customize the CSS to match your design system.
