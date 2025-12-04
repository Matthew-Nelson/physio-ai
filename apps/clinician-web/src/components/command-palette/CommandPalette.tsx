'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useLazyQuery } from '@apollo/client';
import {
  User,
  LayoutDashboard,
  Dumbbell,
  Plus,
  Clock,
  ArrowRight,
  Search,
  ChevronRight,
} from 'lucide-react';
import { Skeleton } from '@physio-ai/ui';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
  CommandLoading,
} from '@/components/ui/command';
import { useDebounce } from '@/hooks/useDebounce';
import { SEARCH_PATIENTS } from '@/lib/graphql-queries';
import {
  MAX_RECENT_PATIENTS,
  MIN_SEARCH_LENGTH,
  SEARCH_DEBOUNCE_MS,
  SEARCH_RESULTS_LIMIT,
  RECENT_PATIENTS_STORAGE_KEY,
  MIN_SKELETON_DISPLAY_MS,
} from './constants';

/** Available sub-pages in the command palette */
type CommandPage = 'search-patients';

/** Skeleton row that matches the exact layout of patient result items */
function PatientItemSkeleton() {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5">
      <Skeleton className="h-4 w-4 rounded" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-44" />
      </div>
      <Skeleton className="h-4 w-4 rounded" />
    </div>
  );
}

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  medicalRecordNumber?: string;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();

  // Page navigation stack (empty = root menu)
  const [pages, setPages] = React.useState<CommandPage[]>([]);
  const activePage = pages[pages.length - 1];
  const isRoot = pages.length === 0;

  // Search state (used in search-patients sub-menu)
  const [search, setSearch] = React.useState('');
  const debouncedSearch = useDebounce(search, SEARCH_DEBOUNCE_MS);

  // Recent patients from localStorage
  const [recentPatients, setRecentPatients] = React.useState<Patient[]>([]);

  // Search patients query (lazy - only when search term exists)
  const [searchPatients, { data: searchData, loading, error }] = useLazyQuery(SEARCH_PATIENTS);

  // Skeleton state with minimum display time
  const [showSkeleton, setShowSkeleton] = React.useState(false);
  const skeletonStartRef = React.useRef<number | null>(null);
  const hideTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const isSearchLoading = search.length >= MIN_SEARCH_LENGTH && loading;

  // Skeleton display logic with minimum time
  React.useEffect(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    if (isSearchLoading) {
      setShowSkeleton(true);
      skeletonStartRef.current = Date.now();
    } else if (showSkeleton) {
      const elapsed = Date.now() - (skeletonStartRef.current || Date.now());
      const remaining = Math.max(0, MIN_SKELETON_DISPLAY_MS - elapsed);

      if (remaining > 0) {
        hideTimerRef.current = setTimeout(() => {
          setShowSkeleton(false);
          skeletonStartRef.current = null;
        }, remaining);
      } else {
        setShowSkeleton(false);
        skeletonStartRef.current = null;
      }
    }
  }, [isSearchLoading, showSkeleton]);

  // Reset skeleton when search is cleared
  React.useEffect(() => {
    if (search.length < MIN_SEARCH_LENGTH) {
      setShowSkeleton(false);
      skeletonStartRef.current = null;
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }
  }, [search]);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  // Load recent patients when dialog opens
  React.useEffect(() => {
    if (open) {
      try {
        const stored = localStorage.getItem(RECENT_PATIENTS_STORAGE_KEY);
        if (stored) {
          setRecentPatients(JSON.parse(stored));
        }
      } catch {
        // Ignore localStorage errors
      }
    }
  }, [open]);

  // Reset state when dialog closes
  React.useEffect(() => {
    if (!open) {
      setSearch('');
      setPages([]);
    }
  }, [open]);

  // Search when debounced term changes (only in search-patients page)
  React.useEffect(() => {
    if (activePage === 'search-patients' && debouncedSearch.length >= MIN_SEARCH_LENGTH) {
      searchPatients({
        variables: { search: debouncedSearch, limit: SEARCH_RESULTS_LIMIT },
      });
    }
  }, [debouncedSearch, searchPatients, activePage]);

  // Navigation helpers
  const goToPage = (page: CommandPage) => {
    setPages((prev) => [...prev, page]);
    setSearch('');
  };

  const goBack = () => {
    setPages((prev) => prev.slice(0, -1));
    setSearch('');
  };

  // Handle keyboard navigation (Backspace to go back on empty input)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !search && !isRoot) {
      e.preventDefault();
      goBack();
    }
  };

  const handleSelect = (callback: () => void) => {
    callback();
    onOpenChange(false);
    setSearch('');
    setPages([]);
  };

  const addToRecentPatients = (patient: Patient) => {
    const updated = [
      patient,
      ...recentPatients.filter((p) => p.id !== patient.id),
    ].slice(0, MAX_RECENT_PATIENTS);

    try {
      localStorage.setItem(RECENT_PATIENTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore localStorage errors
    }
    setRecentPatients(updated);
  };

  const navigateToPatient = (patient: Patient) => {
    addToRecentPatients(patient);
    router.push(`/patients/${patient.id}`);
  };

  const formatDateOfBirth = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Search results display conditions (only for search-patients page)
  const searchResults = searchData?.searchPatients ?? [];
  const showRecentPatients = activePage === 'search-patients' && !search && recentPatients.length > 0;
  const showSearchResults =
    activePage === 'search-patients' && search.length >= MIN_SEARCH_LENGTH && !showSkeleton && searchResults.length > 0;
  const showNoResults =
    activePage === 'search-patients' && search.length >= MIN_SEARCH_LENGTH && !showSkeleton && searchResults.length === 0;

  // Get placeholder text based on current page
  const getPlaceholder = () => {
    switch (activePage) {
      case 'search-patients':
        return 'Search patients by name or MRN...';
      default:
        return 'What do you need?';
    }
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        value={search}
        onValueChange={setSearch}
        onKeyDown={handleKeyDown}
        placeholder={getPlaceholder()}
      />
      <CommandList className="min-h-[300px]">
        {/* ============ ROOT MENU ============ */}
        {isRoot && (
          <>
            <CommandEmpty>No results found.</CommandEmpty>

            {/* Navigation */}
            <CommandGroup heading="Navigation">
              <CommandItem
                value="dashboard"
                onSelect={() => handleSelect(() => router.push('/dashboard'))}
              >
                <LayoutDashboard className="mr-2 h-4 w-4" />
                <span>Dashboard</span>
              </CommandItem>
              <CommandItem
                value="patients"
                onSelect={() => handleSelect(() => router.push('/patients'))}
              >
                <User className="mr-2 h-4 w-4" />
                <span>Patients</span>
              </CommandItem>
              <CommandItem
                value="exercises"
                onSelect={() => handleSelect(() => router.push('/exercises'))}
              >
                <Dumbbell className="mr-2 h-4 w-4" />
                <span>Exercise Library</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            {/* Actions */}
            <CommandGroup heading="Actions">
              <CommandItem
                value="search-patients find patient lookup"
                onSelect={() => goToPage('search-patients')}
              >
                <Search className="mr-2 h-4 w-4" />
                <span>Search Patients</span>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CommandItem>
              <CommandItem
                value="new-patient create add"
                onSelect={() =>
                  handleSelect(() => {
                    router.push('/patients?action=create');
                  })
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                <span>New Patient</span>
                {/* commented out for now because we don't have a shortcut for this yet */}
                {/* <CommandShortcut>N</CommandShortcut> */}
              </CommandItem>
            </CommandGroup>
          </>
        )}

        {/* ============ SEARCH PATIENTS SUB-MENU ============ */}
        {activePage === 'search-patients' && (
          <>
            {/* Loading state */}
            {showSkeleton && (
              <CommandLoading>
                <div className="p-2">
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    Searching...
                  </div>
                  <PatientItemSkeleton />
                  <PatientItemSkeleton />
                  <PatientItemSkeleton />
                </div>
              </CommandLoading>
            )}

            {/* Error state */}
            {error && (
              <CommandEmpty>
                <div className="text-destructive">Search failed. Please try again.</div>
              </CommandEmpty>
            )}

            {/* Empty state */}
            {showNoResults && !error && <CommandEmpty>No patients found.</CommandEmpty>}

            {/* Prompt when no search yet */}
            {!search && !showRecentPatients && (
              <CommandEmpty>
                <div className="text-muted-foreground">
                  Start typing to search patients...
                </div>
              </CommandEmpty>
            )}

            {/* Recent Patients (shown when no search) */}
            {showRecentPatients && (
              <CommandGroup heading="Recent Patients">
                {recentPatients.map((patient) => (
                  <CommandItem
                    key={`recent-${patient.id}`}
                    value={`recent-${patient.id}-${patient.firstName}-${patient.lastName}`}
                    onSelect={() => handleSelect(() => navigateToPatient(patient))}
                  >
                    <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="font-medium">
                        {patient.firstName} {patient.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        MRN: {patient.medicalRecordNumber || 'N/A'}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Search Results */}
            {showSearchResults && (
              <CommandGroup heading="Results">
                {searchResults.map((patient: Patient) => (
                  <CommandItem
                    key={`search-${patient.id}`}
                    value={`patient-${patient.id}-${patient.firstName}-${patient.lastName}-${patient.medicalRecordNumber || ''}`}
                    onSelect={() => handleSelect(() => navigateToPatient(patient))}
                  >
                    <User className="mr-2 h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="font-medium">
                        {patient.firstName} {patient.lastName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        MRN: {patient.medicalRecordNumber || 'N/A'} &bull; DOB:{' '}
                        {formatDateOfBirth(patient.dateOfBirth)}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Back hint */}
            <div className="border-t px-3 py-2 text-xs text-muted-foreground">
              Press <kbd className="rounded bg-muted px-1 py-0.5">Backspace</kbd> to go back
            </div>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
