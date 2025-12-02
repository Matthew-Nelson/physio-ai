# useDebounce Hooks

**Type:** Engineering Improvement (Infrastructure)
**Priority:** Foundation
**Estimated Effort:** 0.5 day
**Dependencies:** None
**Status:** Planned

---

## Overview

Create reusable debounce hooks for the application. Debouncing is essential for:
- **Search inputs** - Avoid querying on every keystroke
- **Auto-save** - Don't save on every character typed
- **Window resize handlers** - Prevent excessive recalculations
- **Form validation** - Don't validate while user is still typing

### Current State
No debounce hooks exist in the codebase. Search on the patients page is synchronous (filters in-memory data, which works but won't scale).

---

## Implementation

### File: `apps/clinician-web/src/hooks/useDebounce.ts`

```typescript
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

/**
 * Debounce a value - returns the debounced value after delay
 *
 * @param value - The value to debounce
 * @param delay - Delay in milliseconds
 * @returns The debounced value
 *
 * @example
 * const [search, setSearch] = useState('');
 * const debouncedSearch = useDebounce(search, 300);
 *
 * useEffect(() => {
 *   if (debouncedSearch) {
 *     fetchResults(debouncedSearch);
 *   }
 * }, [debouncedSearch]);
 */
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

/**
 * Debounce a callback function
 *
 * @param callback - The function to debounce
 * @param delay - Delay in milliseconds
 * @returns A debounced version of the callback
 *
 * @example
 * const debouncedSave = useDebouncedCallback((data) => {
 *   saveToServer(data);
 * }, 1000);
 *
 * // Call it whenever data changes
 * useEffect(() => {
 *   debouncedSave(formData);
 * }, [formData]);
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef(callback);

  // Keep callback ref up to date
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    },
    [delay]
  );
}

/**
 * Debounce a callback with cancel and flush capabilities
 *
 * @param callback - The function to debounce
 * @param delay - Delay in milliseconds
 * @returns Object with debounced function, cancel, and flush methods
 *
 * @example
 * const { debouncedFn, cancel, flush } = useDebouncedCallbackWithControls(
 *   (search) => fetchResults(search),
 *   300
 * );
 *
 * // Cancel pending execution
 * cancel();
 *
 * // Execute immediately
 * flush();
 */
export function useDebouncedCallbackWithControls<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): {
  debouncedFn: (...args: Parameters<T>) => void;
  cancel: () => void;
  flush: () => void;
  isPending: boolean;
} {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef(callback);
  const argsRef = useRef<Parameters<T> | null>(null);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      argsRef.current = null;
      setIsPending(false);
    }
  }, []);

  const flush = useCallback(() => {
    if (timeoutRef.current && argsRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      callbackRef.current(...argsRef.current);
      argsRef.current = null;
      setIsPending(false);
    }
  }, []);

  const debouncedFn = useCallback(
    (...args: Parameters<T>) => {
      argsRef.current = args;
      setIsPending(true);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        if (argsRef.current) {
          callbackRef.current(...argsRef.current);
          argsRef.current = null;
        }
        timeoutRef.current = null;
        setIsPending(false);
      }, delay);
    },
    [delay]
  );

  return { debouncedFn, cancel, flush, isPending };
}

/**
 * Throttle a callback - execute at most once per interval
 *
 * @param callback - The function to throttle
 * @param interval - Minimum interval between calls in milliseconds
 * @returns A throttled version of the callback
 *
 * @example
 * const throttledScroll = useThrottledCallback((e) => {
 *   console.log('Scroll position:', e.target.scrollTop);
 * }, 100);
 *
 * <div onScroll={throttledScroll}>...</div>
 */
export function useThrottledCallback<T extends (...args: any[]) => any>(
  callback: T,
  interval: number
): (...args: Parameters<T>) => void {
  const lastRun = useRef<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      const timeSinceLastRun = now - lastRun.current;

      if (timeSinceLastRun >= interval) {
        lastRun.current = now;
        callbackRef.current(...args);
      } else {
        // Schedule for remaining time
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
          lastRun.current = Date.now();
          callbackRef.current(...args);
        }, interval - timeSinceLastRun);
      }
    },
    [interval]
  );
}
```

---

## Usage Examples

### Example 1: Search Input with Debounced Value
```typescript
import { useDebounce } from '@/hooks/useDebounce';
import { useLazyQuery } from '@apollo/client';

function PatientSearch() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [searchPatients, { data, loading }] = useLazyQuery(SEARCH_PATIENTS);

  // Only search when debounced value changes
  useEffect(() => {
    if (debouncedSearch.length >= 2) {
      searchPatients({ variables: { search: debouncedSearch } });
    }
  }, [debouncedSearch, searchPatients]);

  return (
    <div>
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search patients..."
      />
      {loading && <Spinner />}
      {data?.searchPatients.map(patient => (
        <PatientRow key={patient.id} patient={patient} />
      ))}
    </div>
  );
}
```

### Example 2: Auto-Save Form
```typescript
import { useDebouncedCallback } from '@/hooks/useDebounce';

function SOAPNoteEditor({ encounterId }: { encounterId: string }) {
  const [note, setNote] = useState({ subjective: '', objective: '', assessment: '', plan: '' });
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');

  const [updateNote] = useMutation(UPDATE_SOAP_NOTE);

  // Debounced save function
  const debouncedSave = useDebouncedCallback(async (noteData) => {
    setSaveStatus('saving');
    try {
      await updateNote({ variables: { id: encounterId, input: noteData } });
      setSaveStatus('saved');
    } catch (error) {
      setSaveStatus('unsaved');
      toast.error('Failed to save note');
    }
  }, 2000); // Save 2 seconds after last change

  // Trigger save on any change
  const handleChange = (field: string, value: string) => {
    const newNote = { ...note, [field]: value };
    setNote(newNote);
    setSaveStatus('unsaved');
    debouncedSave(newNote);
  };

  return (
    <div>
      <AutoSaveIndicator status={saveStatus} />
      <textarea
        value={note.subjective}
        onChange={(e) => handleChange('subjective', e.target.value)}
      />
      {/* ... other fields ... */}
    </div>
  );
}
```

### Example 3: Cancel/Flush with Controls
```typescript
import { useDebouncedCallbackWithControls } from '@/hooks/useDebounce';

function FormWithSaveControls() {
  const [data, setData] = useState({});

  const { debouncedFn: debouncedSave, cancel, flush, isPending } = useDebouncedCallbackWithControls(
    async (formData) => {
      await saveToServer(formData);
    },
    3000
  );

  // Cancel pending save when user clicks Cancel button
  const handleCancel = () => {
    cancel();
    resetForm();
  };

  // Force save immediately when user clicks Save button
  const handleSaveNow = () => {
    flush();
  };

  return (
    <form>
      {/* Form fields that call debouncedSave on change */}
      <Button onClick={handleCancel}>Cancel</Button>
      <Button onClick={handleSaveNow} disabled={!isPending}>
        {isPending ? 'Save Now' : 'Saved'}
      </Button>
    </form>
  );
}
```

### Example 4: Throttled Scroll Handler
```typescript
import { useThrottledCallback } from '@/hooks/useDebounce';

function InfiniteList() {
  const [page, setPage] = useState(1);

  const handleScroll = useThrottledCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const isNearBottom = scrollTop + clientHeight >= scrollHeight - 100;

    if (isNearBottom) {
      setPage(prev => prev + 1);
    }
  }, 200); // Check at most every 200ms

  return (
    <div onScroll={handleScroll} className="overflow-auto h-[500px]">
      {/* List items */}
    </div>
  );
}
```

---

## API Reference

### `useDebounce<T>(value: T, delay: number): T`
Debounces a value. Returns the debounced value after the specified delay.

| Parameter | Type | Description |
|-----------|------|-------------|
| `value` | `T` | The value to debounce |
| `delay` | `number` | Delay in milliseconds |
| **Returns** | `T` | The debounced value |

### `useDebouncedCallback<T>(callback: T, delay: number): T`
Debounces a callback function.

| Parameter | Type | Description |
|-----------|------|-------------|
| `callback` | `(...args) => any` | The function to debounce |
| `delay` | `number` | Delay in milliseconds |
| **Returns** | `(...args) => void` | Debounced function |

### `useDebouncedCallbackWithControls<T>(callback: T, delay: number)`
Debounces a callback with additional controls.

| Parameter | Type | Description |
|-----------|------|-------------|
| `callback` | `(...args) => any` | The function to debounce |
| `delay` | `number` | Delay in milliseconds |
| **Returns** | `object` | `{ debouncedFn, cancel, flush, isPending }` |

### `useThrottledCallback<T>(callback: T, interval: number): T`
Throttles a callback to execute at most once per interval.

| Parameter | Type | Description |
|-----------|------|-------------|
| `callback` | `(...args) => any` | The function to throttle |
| `interval` | `number` | Minimum interval in milliseconds |
| **Returns** | `(...args) => void` | Throttled function |

---

## Testing Checklist

- [ ] `useDebounce` returns initial value immediately
- [ ] `useDebounce` returns updated value after delay
- [ ] `useDebounce` cancels pending update on unmount
- [ ] `useDebouncedCallback` only calls callback after delay
- [ ] `useDebouncedCallback` resets timer on new call
- [ ] `useDebouncedCallbackWithControls` cancel stops pending call
- [ ] `useDebouncedCallbackWithControls` flush executes immediately
- [ ] `useDebouncedCallbackWithControls` isPending reflects state
- [ ] `useThrottledCallback` executes immediately on first call
- [ ] `useThrottledCallback` waits for interval before next call

---

## Acceptance Criteria

1. **Type-safe** - Full TypeScript support with generics
2. **Memory-safe** - Cleans up timeouts on unmount
3. **Stable references** - Callback refs updated without recreating debounced function
4. **Flexible** - Multiple variants for different use cases
5. **Tested** - Unit tests for all hooks

---

## Files to Create

1. `apps/clinician-web/src/hooks/useDebounce.ts`
2. `apps/clinician-web/src/hooks/__tests__/useDebounce.test.ts` (optional but recommended)

---

## Alternative: Use a Package

If you prefer not to maintain custom hooks, consider:

```bash
npm install use-debounce
```

```typescript
import { useDebounce, useDebouncedCallback } from 'use-debounce';

// Same API, battle-tested, well-maintained
const [debouncedValue] = useDebounce(value, 300);
const debouncedFn = useDebouncedCallback((arg) => doSomething(arg), 300);
```

The custom implementation above is recommended for:
- Full control over behavior
- No additional dependency
- Consistency with codebase patterns
