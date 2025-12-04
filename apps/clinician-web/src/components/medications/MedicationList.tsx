"use client";

import { useState, useMemo } from 'react';
import { useQuery } from '@apollo/client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@physio-ai/ui';
import { Loader2, Pill, AlertCircle, Plus } from 'lucide-react';
import { GET_MEDICATIONS } from '../../lib/graphql/medications';
import { AddMedicationModal } from './AddMedicationModal';
import { MedicationDetailView } from './MedicationDetailView';

interface MedicationListProps {
  patientId: string;
  patientName: string;
}

interface Medication {
  id: string;
  textDescription: string;
  dosageText?: string;
  doseValue?: number;
  doseUnit?: string;
  frequencyValue?: number;
  frequencyPeriod?: number;
  frequencyPeriodUnit?: string;
  route?: string;
  status: 'active' | 'stopped' | 'on_hold' | 'completed';
  effectiveStartDate?: string;
  effectiveEndDate?: string;
  recordedDate: string;
  recordedByUser?: {
    name: string;
  };
}

type StatusFilter = 'all' | 'active' | 'stopped' | 'on_hold' | 'completed';
type SortOption = 'date-desc' | 'date-asc' | 'name-asc';

export function MedicationList({ patientId, patientName }: MedicationListProps) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedMedication, setSelectedMedication] = useState<Medication | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('date-desc');

  const { data, loading, error } = useQuery(GET_MEDICATIONS, {
    variables: { patientId },
    fetchPolicy: 'network-only',
  });

  const medications: Medication[] = data?.medications || [];

  // Filter and sort medications
  const filteredAndSortedMedications = useMemo(() => {
    let filtered = medications;

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((med) => med.status === statusFilter);
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortOption) {
        case 'date-desc':
          return new Date(b.effectiveStartDate || b.recordedDate).getTime() -
                 new Date(a.effectiveStartDate || a.recordedDate).getTime();
        case 'date-asc':
          return new Date(a.effectiveStartDate || a.recordedDate).getTime() -
                 new Date(b.effectiveStartDate || b.recordedDate).getTime();
        case 'name-asc':
          return a.textDescription.localeCompare(b.textDescription);
        default:
          return 0;
      }
    });

    return sorted;
  }, [medications, statusFilter, sortOption]);

  const handleRowClick = (medication: Medication) => {
    setSelectedMedication(medication);
    setDetailModalOpen(true);
  };

  const formatDosage = (med: Medication): string => {
    if (med.dosageText) {
      return med.dosageText;
    }

    const parts: string[] = [];
    if (med.doseValue && med.doseUnit) {
      parts.push(`${med.doseValue} ${med.doseUnit}`);
    }

    return parts.length > 0 ? parts.join(' ') : 'Not specified';
  };

  const formatFrequency = (med: Medication): string => {
    if (med.frequencyValue && med.frequencyPeriod && med.frequencyPeriodUnit) {
      return `${med.frequencyValue}x every ${med.frequencyPeriod} ${med.frequencyPeriodUnit}`;
    }
    return 'As needed';
  };

  const getStatusBadge = (status: Medication['status']) => {
    const variants = {
      active: { className: 'bg-green-100 text-green-800', label: 'Active' },
      stopped: { className: 'bg-gray-100 text-gray-800', label: 'Stopped' },
      'on_hold': { className: 'bg-yellow-100 text-yellow-800', label: 'On Hold' },
      completed: { className: 'bg-blue-100 text-blue-800', label: 'Completed' },
    };

    const variant = variants[status];
    return (
      <Badge variant="outline" className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  const formatDate = (dateString?: string): string => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-md bg-destructive/10 text-destructive flex items-start gap-2">
        <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-medium">Error loading medications</p>
          <p className="text-sm">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Filters */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Pill className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Medications</h2>
          <span className="text-sm text-muted-foreground">
            ({filteredAndSortedMedications.length} {filteredAndSortedMedications.length === 1 ? 'medication' : 'medications'})
          </span>
        </div>

        <Button onClick={() => setAddModalOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Medication
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-sm font-medium">
            Status:
          </label>
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
            <SelectTrigger id="status-filter" className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="stopped">Stopped</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-option" className="text-sm font-medium">
            Sort by:
          </label>
          <Select value={sortOption} onValueChange={(value) => setSortOption(value as SortOption)}>
            <SelectTrigger id="sort-option" className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-desc">Newest First</SelectItem>
              <SelectItem value="date-asc">Oldest First</SelectItem>
              <SelectItem value="name-asc">Name A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      {filteredAndSortedMedications.length === 0 ? (
        <div className="text-center py-12 border rounded-md bg-muted/10">
          <Pill className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            {statusFilter === 'all'
              ? 'No medications recorded'
              : `No ${statusFilter} medications`}
          </p>
        </div>
      ) : (
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medication</TableHead>
                <TableHead>Dosage</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Start Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedMedications.map((medication) => (
                <TableRow
                  key={medication.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleRowClick(medication)}
                >
                  <TableCell className="font-medium">
                    {medication.textDescription}
                  </TableCell>
                  <TableCell>{formatDosage(medication)}</TableCell>
                  <TableCell>{formatFrequency(medication)}</TableCell>
                  <TableCell className="capitalize">
                    {medication.route || '-'}
                  </TableCell>
                  <TableCell>{getStatusBadge(medication.status)}</TableCell>
                  <TableCell>{formatDate(medication.effectiveStartDate)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Modals */}
      <AddMedicationModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        patientId={patientId}
        patientName={patientName}
      />

      {selectedMedication && (
        <MedicationDetailView
          open={detailModalOpen}
          onOpenChange={setDetailModalOpen}
          medication={selectedMedication}
          patientId={patientId}
        />
      )}
    </div>
  );
}
