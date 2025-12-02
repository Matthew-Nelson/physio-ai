# Clinical Code Autocomplete Component

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** High - Reusable across multiple features
**Estimated Effort:** 2-3 days
**Dependencies:** useDebounce hooks
**Status:** Planned

---

## Overview

Create a reusable autocomplete component for clinical code systems. This single component will serve:
- **ICD-10** - Diagnosis codes (Conditions epic)
- **RxNorm** - Medication codes (Medications - already needed)
- **CPT** - Procedure codes (Future billing)
- **SNOMED CT** - Clinical terminology (Future interoperability)
- **CVX** - Vaccine codes (Immunizations)

### Why Build One Component?
All clinical code systems share the same UX pattern:
1. User types search term
2. System searches code + description
3. Results show code + description
4. User selects, component returns structured data

Building separate pickers for each code system would duplicate 80% of the code.

---

## Technical Approach

### Data Source Strategy

| Code System | Source | Rationale |
|-------------|--------|-----------|
| **ICD-10-CM** | Local JSON file | ~70K codes, public domain, fast client-side search |
| **RxNorm** | Local JSON file OR NLM API | Large dataset, can subset to common medications |
| **CPT** | API only | Proprietary (AMA), cannot redistribute |
| **SNOMED CT** | API only | Very large (400K+ concepts) |
| **CVX** | Local JSON file | Small dataset (~200 codes), CDC public domain |

**Recommended:** Start with local JSON for ICD-10 and CVX, add API support for larger/proprietary systems later.

---

## Component API

```typescript
interface ClinicalCodeAutocompleteProps {
  // Code system to search
  codeSystem: 'icd10' | 'rxnorm' | 'cpt' | 'snomed' | 'cvx';

  // Value (controlled)
  value: ClinicalCode | null;
  onChange: (code: ClinicalCode | null) => void;

  // Optional: Filter by category
  category?: string;  // e.g., "musculoskeletal" for ICD-10

  // Optional: Limit results
  maxResults?: number;  // Default: 10

  // UI customization
  placeholder?: string;
  disabled?: boolean;
  error?: string;

  // Optional: Allow free text (code not required)
  allowFreeText?: boolean;
}

interface ClinicalCode {
  code: string;         // e.g., "M75.4", "161"
  display: string;      // e.g., "Impingement syndrome of shoulder"
  system: string;       // e.g., "http://hl7.org/fhir/sid/icd-10-cm"
}
```

---

## Implementation

### Step 1: Create Types

**File:** `apps/clinician-web/src/types/clinical-codes.ts`

```typescript
export type CodeSystem = 'icd10' | 'rxnorm' | 'cpt' | 'snomed' | 'cvx';

export interface ClinicalCode {
  code: string;
  display: string;
  system: string;
}

export const CODE_SYSTEM_CONFIG: Record<CodeSystem, {
  name: string;
  systemUri: string;
  placeholder: string;
  source: 'local' | 'api';
  apiEndpoint?: string;
  localPath?: string;
}> = {
  icd10: {
    name: 'ICD-10-CM',
    systemUri: 'http://hl7.org/fhir/sid/icd-10-cm',
    placeholder: 'Search diagnoses (e.g., shoulder pain, M75.4)',
    source: 'local',
    localPath: '/data/icd10-codes.json',
  },
  rxnorm: {
    name: 'RxNorm',
    systemUri: 'http://www.nlm.nih.gov/research/umls/rxnorm',
    placeholder: 'Search medications (e.g., ibuprofen, 5640)',
    source: 'local',
    localPath: '/data/rxnorm-common.json',
  },
  cpt: {
    name: 'CPT',
    systemUri: 'http://www.ama-assn.org/go/cpt',
    placeholder: 'Search procedure codes',
    source: 'api',
    apiEndpoint: '/api/codes/cpt/search',
  },
  snomed: {
    name: 'SNOMED CT',
    systemUri: 'http://snomed.info/sct',
    placeholder: 'Search clinical terms',
    source: 'api',
    apiEndpoint: '/api/codes/snomed/search',
  },
  cvx: {
    name: 'CVX',
    systemUri: 'http://hl7.org/fhir/sid/cvx',
    placeholder: 'Search vaccines',
    source: 'local',
    localPath: '/data/cvx-codes.json',
  },
};
```

### Step 2: Create Search Service

**File:** `apps/clinician-web/src/lib/clinical-codes/code-search.ts`

```typescript
import { CodeSystem, ClinicalCode, CODE_SYSTEM_CONFIG } from '@/types/clinical-codes';

// Cache for loaded code files
const codeCache: Map<CodeSystem, ClinicalCode[]> = new Map();

/**
 * Load codes from local JSON file
 */
async function loadLocalCodes(codeSystem: CodeSystem): Promise<ClinicalCode[]> {
  // Check cache first
  if (codeCache.has(codeSystem)) {
    return codeCache.get(codeSystem)!;
  }

  const config = CODE_SYSTEM_CONFIG[codeSystem];
  if (config.source !== 'local' || !config.localPath) {
    throw new Error(`Code system ${codeSystem} does not support local loading`);
  }

  try {
    const response = await fetch(config.localPath);
    const data = await response.json();

    // Transform to standard format
    const codes: ClinicalCode[] = data.map((item: any) => ({
      code: item.code,
      display: item.display || item.description || item.name,
      system: config.systemUri,
    }));

    codeCache.set(codeSystem, codes);
    return codes;
  } catch (error) {
    console.error(`Failed to load ${codeSystem} codes:`, error);
    return [];
  }
}

/**
 * Search codes via API
 */
async function searchApiCodes(
  codeSystem: CodeSystem,
  query: string,
  limit: number
): Promise<ClinicalCode[]> {
  const config = CODE_SYSTEM_CONFIG[codeSystem];
  if (config.source !== 'api' || !config.apiEndpoint) {
    throw new Error(`Code system ${codeSystem} does not support API search`);
  }

  const response = await fetch(
    `${config.apiEndpoint}?q=${encodeURIComponent(query)}&limit=${limit}`
  );
  const data = await response.json();

  return data.results.map((item: any) => ({
    code: item.code,
    display: item.display,
    system: config.systemUri,
  }));
}

/**
 * Search clinical codes
 */
export async function searchClinicalCodes(
  codeSystem: CodeSystem,
  query: string,
  options: { limit?: number; category?: string } = {}
): Promise<ClinicalCode[]> {
  const { limit = 10, category } = options;
  const config = CODE_SYSTEM_CONFIG[codeSystem];

  if (!query || query.length < 2) {
    return [];
  }

  const searchLower = query.toLowerCase();

  if (config.source === 'local') {
    const codes = await loadLocalCodes(codeSystem);

    // Filter by search term
    const filtered = codes.filter(code => {
      const matchesSearch =
        code.code.toLowerCase().includes(searchLower) ||
        code.display.toLowerCase().includes(searchLower);

      // Category filter (if applicable)
      // ICD-10 categories are by first character: M = musculoskeletal, S = injury, etc.
      const matchesCategory = !category || code.code.startsWith(category);

      return matchesSearch && matchesCategory;
    });

    // Sort: exact code matches first, then alphabetically
    filtered.sort((a, b) => {
      const aExact = a.code.toLowerCase() === searchLower;
      const bExact = b.code.toLowerCase() === searchLower;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return a.display.localeCompare(b.display);
    });

    return filtered.slice(0, limit);
  } else {
    return searchApiCodes(codeSystem, query, limit);
  }
}

/**
 * Get a single code by code value
 */
export async function getCodeByValue(
  codeSystem: CodeSystem,
  code: string
): Promise<ClinicalCode | null> {
  const config = CODE_SYSTEM_CONFIG[codeSystem];

  if (config.source === 'local') {
    const codes = await loadLocalCodes(codeSystem);
    return codes.find(c => c.code === code) || null;
  } else {
    // API lookup
    const response = await fetch(
      `${config.apiEndpoint}/${encodeURIComponent(code)}`
    );
    if (!response.ok) return null;
    const data = await response.json();
    return {
      code: data.code,
      display: data.display,
      system: config.systemUri,
    };
  }
}
```

### Step 3: Create Autocomplete Component

**File:** `apps/clinician-web/src/components/clinical/ClinicalCodeAutocomplete.tsx`

```typescript
'use client';

import * as React from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { searchClinicalCodes } from '@/lib/clinical-codes/code-search';
import { CodeSystem, ClinicalCode, CODE_SYSTEM_CONFIG } from '@/types/clinical-codes';
import { Input } from '@physio-ai/ui';
import { cn } from '@physio-ai/ui';
import { Search, Loader2, X, Check } from 'lucide-react';

interface ClinicalCodeAutocompleteProps {
  codeSystem: CodeSystem;
  value: ClinicalCode | null;
  onChange: (code: ClinicalCode | null) => void;
  category?: string;
  maxResults?: number;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  allowFreeText?: boolean;
  className?: string;
}

export function ClinicalCodeAutocomplete({
  codeSystem,
  value,
  onChange,
  category,
  maxResults = 10,
  placeholder,
  disabled = false,
  error,
  allowFreeText = false,
  className,
}: ClinicalCodeAutocompleteProps) {
  const config = CODE_SYSTEM_CONFIG[codeSystem];
  const [inputValue, setInputValue] = React.useState(value?.display || '');
  const [isOpen, setIsOpen] = React.useState(false);
  const [results, setResults] = React.useState<ClinicalCode[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const debouncedSearch = useDebounce(inputValue, 300);

  // Search when debounced value changes
  React.useEffect(() => {
    if (debouncedSearch.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    searchClinicalCodes(codeSystem, debouncedSearch, { limit: maxResults, category })
      .then(setResults)
      .finally(() => setLoading(false));
  }, [debouncedSearch, codeSystem, maxResults, category]);

  // Sync input value with external value
  React.useEffect(() => {
    if (value) {
      setInputValue(value.display);
    }
  }, [value]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(i => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(i => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (results[highlightedIndex]) {
          handleSelect(results[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
    }
  };

  const handleSelect = (code: ClinicalCode) => {
    onChange(code);
    setInputValue(code.display);
    setIsOpen(false);
    setHighlightedIndex(0);
  };

  const handleClear = () => {
    onChange(null);
    setInputValue('');
    setResults([]);
    inputRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setIsOpen(true);
    setHighlightedIndex(0);

    // If allowing free text and user clears, clear the value
    if (!newValue && allowFreeText) {
      onChange(null);
    }
  };

  const handleBlur = () => {
    // Delay to allow click on results
    setTimeout(() => {
      setIsOpen(false);

      // If free text allowed and no code selected, create free text entry
      if (allowFreeText && inputValue && !value) {
        onChange({
          code: '',
          display: inputValue,
          system: config.systemUri,
        });
      }
    }, 200);
  };

  return (
    <div className={cn('relative', className)}>
      {/* Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || config.placeholder}
          disabled={disabled}
          className={cn(
            'pl-9 pr-8',
            error && 'border-destructive',
            value && 'pr-16'
          )}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-autocomplete="list"
        />

        {/* Loading spinner */}
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}

        {/* Clear button */}
        {value && !loading && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Selected code badge */}
        {value?.code && (
          <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs font-mono bg-muted px-1.5 py-0.5 rounded">
            {value.code}
          </span>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-1 text-sm text-destructive">{error}</p>
      )}

      {/* Results dropdown */}
      {isOpen && (results.length > 0 || loading) && (
        <ul
          ref={listRef}
          className="absolute z-50 w-full mt-1 max-h-60 overflow-auto rounded-md border bg-popover shadow-lg"
          role="listbox"
        >
          {results.map((code, index) => (
            <li
              key={`${code.code}-${index}`}
              role="option"
              aria-selected={index === highlightedIndex}
              className={cn(
                'flex items-center gap-3 px-3 py-2 cursor-pointer',
                index === highlightedIndex && 'bg-accent',
                value?.code === code.code && 'bg-accent/50'
              )}
              onMouseEnter={() => setHighlightedIndex(index)}
              onClick={() => handleSelect(code)}
            >
              {/* Code badge */}
              <span className="flex-shrink-0 font-mono text-xs bg-muted px-1.5 py-0.5 rounded min-w-[60px] text-center">
                {code.code}
              </span>

              {/* Description */}
              <span className="flex-1 text-sm truncate">{code.display}</span>

              {/* Selected checkmark */}
              {value?.code === code.code && (
                <Check className="h-4 w-4 text-primary flex-shrink-0" />
              )}
            </li>
          ))}

          {loading && results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              Searching...
            </li>
          )}
        </ul>
      )}

      {/* No results */}
      {isOpen && !loading && inputValue.length >= 2 && results.length === 0 && (
        <div className="absolute z-50 w-full mt-1 px-3 py-2 rounded-md border bg-popover text-sm text-muted-foreground">
          No {config.name} codes found for "{inputValue}"
          {allowFreeText && (
            <span className="block mt-1 text-xs">
              Press Enter to use as free text
            </span>
          )}
        </div>
      )}
    </div>
  );
}
```

### Step 4: Create Data Files

**File:** `apps/clinician-web/public/data/icd10-codes.json`

You'll need to generate this from the CMS ICD-10-CM files. Here's a sample structure:

```json
[
  { "code": "M75.0", "display": "Adhesive capsulitis of shoulder" },
  { "code": "M75.1", "display": "Rotator cuff tear or rupture, not specified as traumatic" },
  { "code": "M75.2", "display": "Bicipital tendinitis" },
  { "code": "M75.3", "display": "Calcific tendinitis of shoulder" },
  { "code": "M75.4", "display": "Impingement syndrome of shoulder" },
  { "code": "M75.5", "display": "Bursitis of shoulder" }
]
```

**Script to generate ICD-10 JSON:**

```bash
# Download from CMS
curl -O https://www.cms.gov/files/zip/2024-code-tables-tabular-and-index.zip
unzip 2024-code-tables-tabular-and-index.zip

# Parse with Node script (create apps/backend/scripts/generate-icd10-json.js)
node apps/backend/scripts/generate-icd10-json.js
```

---

## Usage Examples

### Basic Usage
```typescript
import { ClinicalCodeAutocomplete } from '@/components/clinical/ClinicalCodeAutocomplete';

function ConditionForm() {
  const [diagnosis, setDiagnosis] = useState<ClinicalCode | null>(null);

  return (
    <ClinicalCodeAutocomplete
      codeSystem="icd10"
      value={diagnosis}
      onChange={setDiagnosis}
      placeholder="Search for diagnosis..."
    />
  );
}
```

### With Category Filter (Musculoskeletal Only)
```typescript
<ClinicalCodeAutocomplete
  codeSystem="icd10"
  category="M"  // ICD-10 chapter M = Musculoskeletal
  value={diagnosis}
  onChange={setDiagnosis}
/>
```

### With Form Integration (react-hook-form)
```typescript
import { Controller } from 'react-hook-form';

<Controller
  name="diagnosis"
  control={control}
  render={({ field, fieldState }) => (
    <ClinicalCodeAutocomplete
      codeSystem="icd10"
      value={field.value}
      onChange={field.onChange}
      error={fieldState.error?.message}
    />
  )}
/>
```

### Medication Search
```typescript
<ClinicalCodeAutocomplete
  codeSystem="rxnorm"
  value={medication}
  onChange={setMedication}
  allowFreeText  // Allow entering medication not in RxNorm
/>
```

---

## Testing Checklist

- [ ] ICD-10 codes load from local JSON
- [ ] Search returns results after 2+ characters
- [ ] Search is debounced (300ms)
- [ ] Exact code matches appear first
- [ ] Arrow keys navigate results
- [ ] Enter selects highlighted result
- [ ] Escape closes dropdown
- [ ] Click selects result
- [ ] Clear button clears selection
- [ ] Selected code badge displays
- [ ] Error state displays correctly
- [ ] Disabled state works
- [ ] Free text mode works when allowFreeText=true
- [ ] RxNorm search works (when data available)
- [ ] Loading spinner shows during search

---

## Acceptance Criteria

1. **Works with ICD-10** - Can search and select diagnosis codes
2. **Works with RxNorm** - Can search and select medication codes
3. **Fast search** - Results appear within 300ms
4. **Keyboard accessible** - Full keyboard navigation
5. **Mobile friendly** - Touch-friendly result selection
6. **Form compatible** - Works with react-hook-form
7. **Extensible** - Easy to add new code systems

---

## Files to Create

1. `apps/clinician-web/src/types/clinical-codes.ts`
2. `apps/clinician-web/src/lib/clinical-codes/code-search.ts`
3. `apps/clinician-web/src/components/clinical/ClinicalCodeAutocomplete.tsx`
4. `apps/clinician-web/public/data/icd10-codes.json`
5. `apps/clinician-web/public/data/rxnorm-common.json` (optional)
6. `apps/clinician-web/public/data/cvx-codes.json` (optional)

---

## Data Sources

| Code System | Source | License |
|-------------|--------|---------|
| ICD-10-CM | [CMS.gov](https://www.cms.gov/medicare/coding-billing/icd-10-codes) | Public Domain |
| RxNorm | [NLM](https://www.nlm.nih.gov/research/umls/rxnorm/) | UMLS License (free) |
| CVX | [CDC](https://www2a.cdc.gov/vaccines/iis/iisstandards/vaccines.asp?rpt=cvx) | Public Domain |
| CPT | AMA | Proprietary (license required) |
| SNOMED CT | IHTSDO | NLM License (free in US) |

---

## Future Enhancements

1. **Fuzzy matching** - Typo-tolerant search with fuse.js
2. **Recent codes** - Show recently used codes
3. **Favorites** - Let clinicians pin frequently used codes
4. **Hierarchy browsing** - Browse ICD-10 by chapter/category
5. **Code validation** - Validate entered codes against backend
6. **Multi-select** - Select multiple codes (for problem list)
