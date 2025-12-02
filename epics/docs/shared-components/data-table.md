# DataTable Component

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** High - Unifies all list views
**Estimated Effort:** 2-3 days
**Dependencies:** useDebounce hooks
**Status:** Planned

---

## Overview

Create a reusable, feature-rich data table component that will replace the various custom table implementations across the app. This single component will serve:
- Patient list
- Medication list
- Allergy list
- Encounter list
- Appointment list
- Exercise library
- Any future list views

### Current State
Each list view has its own implementation with inconsistent:
- Sorting behavior
- Filtering patterns
- Pagination (most don't have it)
- Empty states
- Loading states

### Goal
One `DataTable` component with:
- Column sorting (client or server-side)
- Filtering (global search + column filters)
- Pagination
- Row selection
- Column visibility toggle
- Export (CSV, JSON)
- Consistent loading/empty states

---

## Technical Approach

Build on top of **TanStack Table v8** (formerly React Table) - the industry standard for React tables.

```bash
npm install @tanstack/react-table
```

TanStack Table provides:
- Headless UI (we control the rendering)
- Sorting, filtering, pagination out of the box
- TypeScript support
- Small bundle size (~15kb)

---

## Component API

```typescript
interface DataTableProps<TData> {
  // Data
  data: TData[];
  columns: ColumnDef<TData>[];

  // Features
  enableSorting?: boolean;          // Default: true
  enableFiltering?: boolean;        // Default: true
  enablePagination?: boolean;       // Default: true
  enableRowSelection?: boolean;     // Default: false
  enableColumnVisibility?: boolean; // Default: false
  enableExport?: boolean;           // Default: false

  // Pagination
  pageSize?: number;                // Default: 10
  pageSizeOptions?: number[];       // Default: [10, 25, 50, 100]

  // Server-side mode
  serverSide?: boolean;             // Default: false
  totalRows?: number;               // Required if serverSide
  onStateChange?: (state: TableState) => void;

  // Callbacks
  onRowClick?: (row: TData) => void;
  onRowSelect?: (rows: TData[]) => void;

  // Customization
  emptyMessage?: string;
  loadingMessage?: string;
  isLoading?: boolean;
  className?: string;
}
```

---

## Implementation

### Step 1: Core DataTable Component

**File:** `apps/clinician-web/src/components/ui/DataTable/DataTable.tsx`

```typescript
'use client';

import * as React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
  RowSelectionState,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Input } from '@physio-ai/ui';
import { Checkbox } from '@physio-ai/ui';
import { Skeleton } from '@physio-ai/ui';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@physio-ai/ui';
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Search,
  SlidersHorizontal,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@physio-ai/ui';
import { ClinicalEmptyState } from '@/components/clinical/ClinicalEmptyState';

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  enableSorting?: boolean;
  enableFiltering?: boolean;
  enablePagination?: boolean;
  enableRowSelection?: boolean;
  enableColumnVisibility?: boolean;
  enableExport?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  serverSide?: boolean;
  totalRows?: number;
  onStateChange?: (state: any) => void;
  onRowClick?: (row: TData) => void;
  onRowSelect?: (rows: TData[]) => void;
  emptyMessage?: string;
  loadingMessage?: string;
  isLoading?: boolean;
  className?: string;
  searchPlaceholder?: string;
}

export function DataTable<TData>({
  data,
  columns,
  enableSorting = true,
  enableFiltering = true,
  enablePagination = true,
  enableRowSelection = false,
  enableColumnVisibility = false,
  enableExport = false,
  pageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  serverSide = false,
  totalRows,
  onStateChange,
  onRowClick,
  onRowSelect,
  emptyMessage = 'No data found',
  loadingMessage = 'Loading...',
  isLoading = false,
  className,
  searchPlaceholder = 'Search...',
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});

  // Add selection column if enabled
  const tableColumns = React.useMemo(() => {
    if (!enableRowSelection) return columns;

    const selectionColumn: ColumnDef<TData, any> = {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    };

    return [selectionColumn, ...columns];
  }, [columns, enableRowSelection]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      rowSelection,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: enableSorting ? getSortedRowModel() : undefined,
    getFilteredRowModel: enableFiltering ? getFilteredRowModel() : undefined,
    getPaginationRowModel: enablePagination ? getPaginationRowModel() : undefined,
    initialState: {
      pagination: { pageSize },
    },
    manualPagination: serverSide,
    manualSorting: serverSide,
    manualFiltering: serverSide,
    pageCount: serverSide && totalRows ? Math.ceil(totalRows / pageSize) : undefined,
  });

  // Notify parent of state changes (for server-side mode)
  React.useEffect(() => {
    if (serverSide && onStateChange) {
      onStateChange({
        sorting,
        columnFilters,
        globalFilter,
        pagination: table.getState().pagination,
      });
    }
  }, [sorting, columnFilters, globalFilter, table.getState().pagination, serverSide, onStateChange]);

  // Notify parent of row selection changes
  React.useEffect(() => {
    if (enableRowSelection && onRowSelect) {
      const selectedRows = table.getSelectedRowModel().rows.map(row => row.original);
      onRowSelect(selectedRows);
    }
  }, [rowSelection, enableRowSelection, onRowSelect, table]);

  // Export functions
  const exportToCSV = () => {
    const headers = table.getAllColumns()
      .filter(col => col.getIsVisible() && col.id !== 'select')
      .map(col => col.id);

    const rows = table.getFilteredRowModel().rows.map(row =>
      headers.map(header => {
        const value = row.getValue(header);
        return typeof value === 'string' ? `"${value}"` : value;
      }).join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile(csv, 'export.csv', 'text/csv');
  };

  const exportToJSON = () => {
    const rows = table.getFilteredRowModel().rows.map(row => row.original);
    downloadFile(JSON.stringify(rows, null, 2), 'export.json', 'application/json');
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        {/* Global Search */}
        {enableFiltering && (
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="pl-9"
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* Column Visibility */}
          {enableColumnVisibility && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <SlidersHorizontal className="mr-2 h-4 w-4" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {table.getAllColumns()
                  .filter(col => col.getCanHide())
                  .map(col => (
                    <DropdownMenuCheckboxItem
                      key={col.id}
                      checked={col.getIsVisible()}
                      onCheckedChange={(value) => col.toggleVisibility(!!value)}
                    >
                      {col.id}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Export */}
          {enableExport && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuCheckboxItem onClick={exportToCSV}>
                  Export as CSV
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem onClick={exportToJSON}>
                  Export as JSON
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      header.column.getCanSort() && 'cursor-pointer select-none'
                    )}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-2">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}

                      {/* Sort indicator */}
                      {header.column.getCanSort() && (
                        <span className="text-muted-foreground">
                          {header.column.getIsSorted() === 'asc' ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : header.column.getIsSorted() === 'desc' ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronsUpDown className="h-4 w-4 opacity-50" />
                          )}
                        </span>
                      )}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              // Loading skeleton
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {tableColumns.map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              // Empty state
              <TableRow>
                <TableCell colSpan={tableColumns.length} className="h-24">
                  <ClinicalEmptyState
                    message={emptyMessage}
                    compact
                    bordered={false}
                  />
                </TableCell>
              </TableRow>
            ) : (
              // Data rows
              table.getRowModel().rows.map(row => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={cn(onRowClick && 'cursor-pointer hover:bg-muted/50')}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {enablePagination && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {enableRowSelection && (
              <span className="mr-4">
                {table.getFilteredSelectedRowModel().rows.length} of{' '}
                {table.getFilteredRowModel().rows.length} selected
              </span>
            )}
            Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              serverSide && totalRows ? totalRows : table.getFilteredRowModel().rows.length
            )}{' '}
            of {serverSide && totalRows ? totalRows : table.getFilteredRowModel().rows.length} results
          </div>

          <div className="flex items-center gap-2">
            {/* Page size selector */}
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="h-8 rounded-md border px-2 text-sm"
            >
              {pageSizeOptions.map(size => (
                <option key={size} value={size}>
                  {size} per page
                </option>
              ))}
            </select>

            {/* Page navigation */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
```

### Step 2: Column Helper Utilities

**File:** `apps/clinician-web/src/components/ui/DataTable/columns.tsx`

```typescript
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@physio-ai/ui';
import { format } from 'date-fns';

/**
 * Helper to create a text column with optional formatting
 */
export function textColumn<T>(
  accessor: keyof T,
  header: string,
  options?: {
    format?: (value: any) => string;
    className?: string;
  }
): ColumnDef<T, any> {
  return {
    accessorKey: accessor as string,
    header,
    cell: ({ getValue }) => {
      const value = getValue();
      const formatted = options?.format ? options.format(value) : value;
      return <span className={options?.className}>{formatted}</span>;
    },
  };
}

/**
 * Helper to create a date column
 */
export function dateColumn<T>(
  accessor: keyof T,
  header: string,
  dateFormat: string = 'MMM d, yyyy'
): ColumnDef<T, any> {
  return {
    accessorKey: accessor as string,
    header,
    cell: ({ getValue }) => {
      const value = getValue();
      if (!value) return '—';
      return format(new Date(value), dateFormat);
    },
    sortingFn: 'datetime',
  };
}

/**
 * Helper to create a badge/status column
 */
export function badgeColumn<T>(
  accessor: keyof T,
  header: string,
  variantMap: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'>
): ColumnDef<T, any> {
  return {
    accessorKey: accessor as string,
    header,
    cell: ({ getValue }) => {
      const value = getValue() as string;
      const variant = variantMap[value] || 'default';
      return <Badge variant={variant}>{value}</Badge>;
    },
  };
}

/**
 * Helper to create an actions column
 */
export function actionsColumn<T>(
  actions: (row: T) => React.ReactNode
): ColumnDef<T, any> {
  return {
    id: 'actions',
    header: '',
    cell: ({ row }) => actions(row.original),
    enableSorting: false,
    enableHiding: false,
  };
}
```

---

## Usage Examples

### Basic Table
```typescript
import { DataTable } from '@/components/ui/DataTable';
import { textColumn, dateColumn, badgeColumn } from '@/components/ui/DataTable/columns';

const columns = [
  textColumn<Patient>('firstName', 'First Name'),
  textColumn<Patient>('lastName', 'Last Name'),
  dateColumn<Patient>('dateOfBirth', 'DOB'),
  badgeColumn<Patient>('status', 'Status', {
    active: 'default',
    inactive: 'secondary',
  }),
];

<DataTable
  data={patients}
  columns={columns}
  onRowClick={(patient) => router.push(`/patients/${patient.id}`)}
/>
```

### With Row Selection and Export
```typescript
<DataTable
  data={medications}
  columns={medicationColumns}
  enableRowSelection
  enableExport
  onRowSelect={(selected) => setSelectedMedications(selected)}
/>
```

### Server-Side Pagination
```typescript
const [tableState, setTableState] = useState({});
const { data, loading } = useQuery(GET_PATIENTS, {
  variables: {
    page: tableState.pagination?.pageIndex || 0,
    pageSize: tableState.pagination?.pageSize || 10,
    sortBy: tableState.sorting?.[0]?.id,
    sortOrder: tableState.sorting?.[0]?.desc ? 'desc' : 'asc',
    search: tableState.globalFilter,
  },
});

<DataTable
  data={data?.patients.items || []}
  columns={columns}
  isLoading={loading}
  serverSide
  totalRows={data?.patients.totalCount}
  onStateChange={setTableState}
/>
```

---

## Testing Checklist

- [ ] Table renders with data
- [ ] Sorting works (click header)
- [ ] Sort indicators show correctly
- [ ] Global search filters rows
- [ ] Pagination controls work
- [ ] Page size selector works
- [ ] Row selection works (checkbox)
- [ ] "Select all" selects visible page
- [ ] Column visibility toggle works
- [ ] Export to CSV works
- [ ] Export to JSON works
- [ ] Empty state shows when no data
- [ ] Loading skeleton shows when loading
- [ ] Row click callback fires
- [ ] Server-side mode works

---

## Acceptance Criteria

1. **Sorting** - Click column header to sort
2. **Filtering** - Global search filters all columns
3. **Pagination** - Navigate pages, change page size
4. **Selection** - Select individual or all rows
5. **Export** - Export filtered data to CSV/JSON
6. **Responsive** - Works on mobile (horizontal scroll)
7. **Accessible** - Keyboard navigation, screen reader support

---

## Files to Create

1. `apps/clinician-web/src/components/ui/DataTable/DataTable.tsx`
2. `apps/clinician-web/src/components/ui/DataTable/columns.tsx`
3. `apps/clinician-web/src/components/ui/DataTable/index.ts`

## Dependencies

```bash
npm install @tanstack/react-table date-fns
```
