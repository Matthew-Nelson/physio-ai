"use client";

/**
 * AllergyList Component
 *
 * Comprehensive table display of patient allergies with filtering and sorting.
 *
 * Features:
 * - Table layout with key allergy information
 * - HIGH CRITICALITY allergies prominently styled (red background, warning icon, bold text)
 * - Filter by criticality (all/high/low), category, and status
 * - Sort by onset date, criticality, or substance name
 * - Click row to view details or edit
 * - Empty state handling
 * - Loading and error states
 */

import React, { useState, useMemo } from 'react';
import { useQuery } from '@apollo/client';
import { AlertTriangle, Filter, ArrowUpDown } from 'lucide-react';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Button,
  Badge,
} from '@physio-ai/ui';
import { GET_ALLERGIES } from '@/lib/graphql/allergies';

interface AllergyListProps {
  patientId: string;
  onAllergyClick?: (allergyId: string) => void;
}

interface Allergy {
  id: string;
  category: string;
  criticality: string;
  textDescription: string;
  reactionManifestation: string[];
  reactionSeverity?: string;
  clinicalStatus: string;
  onsetDate?: string;
  createdAt: string;
}

type FilterCriticality = 'all' | 'high' | 'low' | 'unable-to-assess';
type FilterCategory = 'all' | 'food' | 'medication' | 'environment' | 'biologic';
type FilterStatus = 'all' | 'active' | 'inactive' | 'resolved';
type SortField = 'onset' | 'criticality' | 'substance';

export function AllergyList({ patientId, onAllergyClick }: AllergyListProps) {
  const [filterCriticality, setFilterCriticality] = useState<FilterCriticality>('all');
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('all');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortField, setSortField] = useState<SortField>('onset');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const { data, loading, error } = useQuery<{ getAllergies: Allergy[] }>(GET_ALLERGIES, {
    variables: { patientId },
    skip: !patientId,
  });

  // Filter and sort allergies
  const filteredAndSortedAllergies = useMemo(() => {
    if (!data?.getAllergies) return [];

    let filtered = [...data.getAllergies];

    // Apply filters
    if (filterCriticality !== 'all') {
      filtered = filtered.filter((a) => a.criticality === filterCriticality);
    }
    if (filterCategory !== 'all') {
      filtered = filtered.filter((a) => a.category === filterCategory);
    }
    if (filterStatus !== 'all') {
      filtered = filtered.filter((a) => a.clinicalStatus === filterStatus);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'onset': {
          const dateA = a.onsetDate ? new Date(a.onsetDate).getTime() : 0;
          const dateB = b.onsetDate ? new Date(b.onsetDate).getTime() : 0;
          comparison = dateA - dateB;
          break;
        }
        case 'criticality': {
          const criticalityOrder = { high: 3, 'unable-to-assess': 2, low: 1 };
          comparison =
            criticalityOrder[a.criticality as keyof typeof criticalityOrder] -
            criticalityOrder[b.criticality as keyof typeof criticalityOrder];
          break;
        }
        case 'substance': {
          comparison = a.textDescription.localeCompare(b.textDescription);
          break;
        }
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [data, filterCriticality, filterCategory, filterStatus, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 bg-muted animate-pulse rounded" />
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-md bg-destructive/10 text-destructive">
        <p className="font-medium">Error loading allergies</p>
        <p className="text-sm">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 p-4 bg-muted/50 rounded-lg">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Criticality:</label>
          <Select
            value={filterCriticality}
            onValueChange={(value) => setFilterCriticality(value as FilterCriticality)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="unable-to-assess">Unable to Assess</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Category:</label>
          <Select
            value={filterCategory}
            onValueChange={(value) => setFilterCategory(value as FilterCategory)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="food">Food</SelectItem>
              <SelectItem value="medication">Medication</SelectItem>
              <SelectItem value="environment">Environment</SelectItem>
              <SelectItem value="biologic">Biologic</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Status:</label>
          <Select
            value={filterStatus}
            onValueChange={(value) => setFilterStatus(value as FilterStatus)}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto text-sm text-muted-foreground">
          {filteredAndSortedAllergies.length} allerg{filteredAndSortedAllergies.length === 1 ? 'y' : 'ies'}
        </div>
      </div>

      {/* Table */}
      {filteredAndSortedAllergies.length === 0 ? (
        <div className="text-center py-12 bg-muted/30 rounded-lg">
          <p className="text-muted-foreground">No allergies recorded</p>
          {(filterCriticality !== 'all' || filterCategory !== 'all' || filterStatus !== 'all') && (
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters</p>
          )}
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 font-semibold hover:bg-transparent"
                    onClick={() => handleSort('substance')}
                  >
                    Substance
                    <ArrowUpDown className="ml-2 h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead>Category</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 font-semibold hover:bg-transparent"
                    onClick={() => handleSort('criticality')}
                  >
                    Criticality
                    <ArrowUpDown className="ml-2 h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead>Reaction</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 font-semibold hover:bg-transparent"
                    onClick={() => handleSort('onset')}
                  >
                    Onset Date
                    <ArrowUpDown className="ml-2 h-3 w-3" />
                  </Button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedAllergies.map((allergy) => {
                const isHighCriticality = allergy.criticality === 'high';

                return (
                  <TableRow
                    key={allergy.id}
                    className={`cursor-pointer transition-colors ${
                      isHighCriticality ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => onAllergyClick?.(allergy.id)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {isHighCriticality && (
                          <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />
                        )}
                        <span className={isHighCriticality ? 'font-bold' : 'font-medium'}>
                          {allergy.textDescription}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {allergy.category.charAt(0).toUpperCase() + allergy.category.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={isHighCriticality ? 'destructive' : 'secondary'}
                        className={isHighCriticality ? 'font-semibold' : ''}
                      >
                        {allergy.criticality === 'unable-to-assess'
                          ? 'Unable to Assess'
                          : allergy.criticality.charAt(0).toUpperCase() + allergy.criticality.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {allergy.reactionManifestation && allergy.reactionManifestation.length > 0 ? (
                        <div className="max-w-xs truncate text-sm">
                          {allergy.reactionManifestation.join(', ')}
                          {allergy.reactionSeverity && (
                            <span className="text-muted-foreground">
                              {' '}
                              ({allergy.reactionSeverity})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={allergy.clinicalStatus === 'active' ? 'default' : 'outline'}
                        className="capitalize"
                      >
                        {allergy.clinicalStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {allergy.onsetDate ? (
                        new Date(allergy.onsetDate).toLocaleDateString()
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
