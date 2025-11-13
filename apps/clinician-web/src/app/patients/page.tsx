"use client";

import { useState, useMemo } from 'react';
import { MainLayout } from '../../components/layout/MainLayout';
import { ProtectedRoute } from '../../components/auth/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Input } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Avatar, AvatarFallback, AvatarImage } from '@physio-ai/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@physio-ai/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@physio-ai/ui';
import {
  Search,
  Plus,
  Filter,
  MoreHorizontal,
  Calendar,
  Activity,
  Loader2,
  Briefcase,
  X
} from 'lucide-react';
import { useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { GET_PATIENTS } from '../../lib/graphql-queries';
import { CreatePatientModal } from '../../components/patients/CreatePatientModal';

export default function PatientsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [clinicianFilter, setClinicianFilter] = useState<string>('all');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Fetch real patient data from GraphQL API
  const { data, loading, error } = useQuery(GET_PATIENTS);

  // Map backend data to UI structure
  const allPatients = useMemo(() => {
    return data?.patients.map((p: any) => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      name: `${p.firstName} ${p.lastName}`,
      email: p.email,
      phone: p.phone,
      dateOfBirth: p.dateOfBirth,
      medicalRecordNumber: p.medicalRecordNumber,
      status: p.isActive ? 'active' : 'inactive',
      assignedClinician: p.assignedClinician ? `${p.assignedClinician.firstName} ${p.assignedClinician.lastName}` : null,
      assignedClinicianId: p.assignedClinicianId,
      activeCases: p.activeCases || [],
      activeCasesCount: p.activeCases?.length || 0,
      primaryDiagnosis: p.activeCases?.[0]?.diagnosis || null,
    })) || [];
  }, [data]);

  // Get unique clinicians for filter
  const uniqueClinicians = useMemo(() => {
    const clinicians = allPatients
      .map(p => ({ id: p.assignedClinicianId, name: p.assignedClinician }))
      .filter(c => c.id && c.name);

    // Remove duplicates
    const unique = Array.from(new Map(clinicians.map(c => [c.id, c])).values());
    return unique;
  }, [allPatients]);

  // Filter and search patients
  const filteredPatients = useMemo(() => {
    return allPatients.filter(patient => {
      // Search filter (name, email, MRN)
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm ||
        patient.name.toLowerCase().includes(searchLower) ||
        patient.email?.toLowerCase().includes(searchLower) ||
        patient.medicalRecordNumber?.toLowerCase().includes(searchLower) ||
        patient.primaryDiagnosis?.toLowerCase().includes(searchLower);

      // Status filter
      const matchesStatus = statusFilter === 'all' || patient.status === statusFilter;

      // Clinician filter
      const matchesClinician = clinicianFilter === 'all' ||
        patient.assignedClinicianId === clinicianFilter;

      return matchesSearch && matchesStatus && matchesClinician;
    });
  }, [allPatients, searchTerm, statusFilter, clinicianFilter]);

  const activeFiltersCount = [
    statusFilter !== 'all',
    clinicianFilter !== 'all',
    searchTerm.length > 0
  ].filter(Boolean).length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default">Active</Badge>;
      case "inactive":
        return <Badge variant="secondary">Inactive</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Show loading state
  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading patients...</p>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  // Show error state
  if (error) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle className="text-destructive">Error Loading Patients</CardTitle>
                <CardDescription>
                  {error.message || 'Failed to load patient data'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => window.location.reload()}>
                  Try Again
                </Button>
              </CardContent>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/patients">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Patients</h1>
            <p className="text-muted-foreground">
              Manage your patient records and treatment history
            </p>
          </div>
          <Button onClick={() => setCreateModalOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add New Patient
          </Button>
        </div>

        {/* Create Patient Modal */}
        <CreatePatientModal open={createModalOpen} onOpenChange={setCreateModalOpen} />

        {/* Search and Filters */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Search & Filter</CardTitle>
                <CardDescription>
                  Find patients by name, email, MRN, or diagnosis
                </CardDescription>
              </div>
              {activeFiltersCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setClinicianFilter('all');
                  }}
                >
                  <X className="mr-2 h-4 w-4" />
                  Clear ({activeFiltersCount})
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {/* Search Input */}
              <div className="md:col-span-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search patients..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>

              {/* Clinician Filter */}
              <Select value={clinicianFilter} onValueChange={setClinicianFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by clinician" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Clinicians</SelectItem>
                  {uniqueClinicians.map(clinician => (
                    <SelectItem key={clinician.id} value={clinician.id}>
                      {clinician.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Patients Table */}
        <Card>
          <CardHeader>
            <CardTitle>Patient List</CardTitle>
            <CardDescription>
              Showing {filteredPatients.length} of {allPatients.length} patients
              {activeFiltersCount > 0 && ` (${activeFiltersCount} filter${activeFiltersCount > 1 ? 's' : ''} active)`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>MRN</TableHead>
                  <TableHead>Active Cases</TableHead>
                  <TableHead>Date of Birth</TableHead>
                  <TableHead>Assigned Clinician</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                      <p className="text-muted-foreground">Loading patients...</p>
                    </TableCell>
                  </TableRow>
                )}
                {!loading && filteredPatients.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <p className="text-muted-foreground">
                        {allPatients.length === 0
                          ? 'No patients found. Add your first patient to get started!'
                          : 'No patients match your search criteria. Try adjusting your filters.'}
                      </p>
                    </TableCell>
                  </TableRow>
                )}
                {!loading && filteredPatients.map((patient) => (
                  <TableRow
                    key={patient.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => router.push(`/patients/${patient.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={`/avatars/${patient.id}.jpg`} />
                          <AvatarFallback>
                            {patient.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{patient.name}</div>
                          <div className="text-sm text-muted-foreground">{patient.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-sm">{patient.medicalRecordNumber || 'N/A'}</div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {patient.activeCasesCount > 0 ? (
                          <>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="font-mono text-xs">
                                {patient.activeCasesCount} {patient.activeCasesCount === 1 ? 'case' : 'cases'}
                              </Badge>
                            </div>
                            {patient.primaryDiagnosis && (
                              <div className="text-xs text-muted-foreground flex items-center">
                                <Briefcase className="mr-1 h-3 w-3" />
                                {patient.primaryDiagnosis}
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground">No active cases</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                        {formatDate(patient.dateOfBirth)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {patient.assignedClinician || (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(patient.status)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allPatients.length}</div>
              <p className="text-xs text-muted-foreground">
                {allPatients.filter(p => p.status === 'active').length} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Cases</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {allPatients.reduce((sum, p) => sum + p.activeCasesCount, 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                Across all patients
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Patients in Treatment</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {allPatients.filter(p => p.activeCasesCount > 0).length}
              </div>
              <p className="text-xs text-muted-foreground">
                With active cases
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
