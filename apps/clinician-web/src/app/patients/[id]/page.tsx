"use client";

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@apollo/client';
import { MainLayout } from '../../../components/layout/MainLayout';
import { ProtectedRoute } from '../../../components/auth/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Separator } from '@physio-ai/ui';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Calendar,
  Activity,
  Stethoscope,
  Pill,
  ClipboardList,
  Loader2,
  AlertCircle,
  Edit,
  Plus,
  Briefcase,
  TrendingUp,
  Target,
  FileText,
  CheckCircle2,
  Clock,
  PenLine
} from 'lucide-react';
// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
import { GET_PATIENT_DETAIL, GET_ENCOUNTERS_BY_PATIENT /* , GET_ROM_KEYFRAMES */ } from '../../../lib/graphql-queries';
import { PatientFormModal } from '../../../components/patients/PatientFormModal';
// import { ROMCaptureModal } from '../../../components/rom/ROMCaptureModal';
// import { ROMReplayModal } from '../../../components/rom/ROMReplayModal';
import { CreateExercisePrescriptionModal } from '../../../components/exercises/CreateExercisePrescriptionModal';
import { CaseFormModal } from '../../../components/cases/CaseFormModal';
import { MedicationList } from '../../../components/medications/MedicationList';
import { ROMHistorySection } from '../../../components/rom';
import { StartEncounterModal } from '../../../components/encounters/StartEncounterModal';

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.id as string;
  const [editModalOpen, setEditModalOpen] = useState(false);
  // TEMP DISABLED (Migration 006): ROM temporarily disabled during refactor (Week 11)
  // const [romCaptureOpen, setRomCaptureOpen] = useState(false);
  // const [replayModalOpen, setReplayModalOpen] = useState(false);
  // const [selectedKeyframeData, setSelectedKeyframeData] = useState(null);
  const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
  const [createCaseModalOpen, setCreateCaseModalOpen] = useState(false);
  const [editCaseModalOpen, setEditCaseModalOpen] = useState(false);
  const [startEncounterModalOpen, setStartEncounterModalOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<{ id: string; diagnosis?: string; chiefComplaint?: string; caseName?: string; startDate?: string; status?: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED'; endDate?: string; treatmentGoals?: string; primaryCoverageId?: string; authorizationNumber?: string; authorizationExpiryDate?: string; authorizedVisits?: number; visitsUsed?: number; } | null>(null);

  const { data, loading, error } = useQuery(GET_PATIENT_DETAIL, {
    variables: { id: patientId },
  });

  // Fetch encounters/visit notes for this patient
  const { data: encountersData, error: encountersError } = useQuery(GET_ENCOUNTERS_BY_PATIENT, {
    variables: { patientId },
    skip: !patientId,
    fetchPolicy: 'network-only', // Always fetch fresh data
  });

  // Log any errors fetching encounters (for debugging)
  if (encountersError) {
    console.error('Failed to fetch encounters:', encountersError.message);
  }

  // Note type labels for display
  const NOTE_TYPE_LABELS: Record<string, string> = {
    initial_evaluation: 'Initial Eval',
    daily_note: 'Daily Note',
    progress_note: 'Progress Note',
    re_evaluation: 'Re-Eval',
    discharge_summary: 'Discharge',
  };

  // Get encounters sorted by date (most recent first)
  const encounters = encountersData?.encountersByPatient || [];
  const sortedEncounters = [...encounters].sort(
    (a: any, b: any) => new Date(b.periodStart).getTime() - new Date(a.periodStart).getTime()
  );

  // Find any open encounters (in_progress or needs_documentation)
  const openEncounter = sortedEncounters.find(
    (enc: any) => enc.status === 'in_progress' || enc.status === 'needs_documentation'
  );

  // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
  // Lazy query to fetch keyframe data when replay button is clicked
  // const [fetchKeyframes, { loading: keyframesLoading }] = useLazyQuery(GET_ROM_KEYFRAMES, {
  //   onCompleted: (data) => {
  //     if (data?.romKeyframes) {
  //       setSelectedKeyframeData(data.romKeyframes);
  //       setReplayModalOpen(true);
  //     } else {
  //       console.error('No keyframe data returned');
  //       // You might want to show an error toast here
  //     }
  //   },
  //   onError: (error) => {
  //     console.error('Failed to fetch keyframe data:', error);
  //     // You might want to show an error toast here
  //   },
  //   fetchPolicy: 'network-only', // Always fetch fresh data
  // });

  // TEMP DISABLED (Migration 006): ROM temporarily disabled during refactor (Week 11)
  // Handler to close modal and reset state
  // const handleReplayModalClose = () => {
  //   setReplayModalOpen(false);
  //   setSelectedKeyframeData(null);
  // };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const calculateAge = (dob: string) => {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading patient details...</p>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error || !data?.patient) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle className="text-destructive flex items-center">
                  <AlertCircle className="mr-2 h-5 w-5" />
                  Patient Not Found
                </CardTitle>
                <CardDescription>
                  {error?.message || 'The patient you are looking for does not exist or you do not have permission to view them.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push('/patients')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Patients
                </Button>
              </CardContent>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const patient = data.patient;
  const appointments = data.appointments || [];
  const prescriptions = data.exercisePrescriptions || [];

  // Parse medical history JSON
  const medicalHistory = typeof patient.medicalHistory === 'string'
    ? JSON.parse(patient.medicalHistory)
    : patient.medicalHistory || {};

  // Sort appointments by date
  const upcomingAppointments = appointments
    .filter((apt: any) => ['SCHEDULED', 'CONFIRMED', 'ARRIVED'].includes(apt.status))
    .sort((a: any, b: any) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime());

  const pastAppointments = appointments
    .filter((apt: any) => apt.status === 'COMPLETED')
    .sort((a: any, b: any) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime());

  // TEMP DISABLED: Calculate compliance for prescriptions
  // const calculateCompliance = (logs: any[]) => {
  //   if (!logs || logs.length === 0) return 0;
  //   // Simple calculation: completion rate based on expected frequency
  //   return Math.round((logs.length / 7) * 100); // Assume 7 days for demo
  // };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      SCHEDULED: { variant: 'outline', text: 'Scheduled' },
      CONFIRMED: { variant: 'default', text: 'Confirmed' },
      ARRIVED: { variant: 'default', text: 'Arrived' },
      COMPLETED: { variant: 'secondary', text: 'Completed' },
      CANCELLED: { variant: 'destructive', text: 'Cancelled' },
      NO_SHOW: { variant: 'destructive', text: 'No Show' },
    };
    const badge = variants[status] || { variant: 'outline', text: status };
    return <Badge variant={badge.variant}>{badge.text}</Badge>;
  };

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/patients">
        <div className="space-y-6">
          {/* Header with Back Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="icon" onClick={() => router.push('/patients')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold tracking-tight">
                  {patient.firstName} {patient.lastName}
                </h1>
                <p className="text-muted-foreground">
                  MRN: {patient.medicalRecordNumber || 'Not assigned'} • {patient.isActive ? 'Active' : 'Inactive'} Patient
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" onClick={() => setEditModalOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Patient
              </Button>
              {/* TEMP DISABLED (Migration 006): ROM capture unavailable until Week 11 refactor */}
              {/* <AIButton variant="ai-neural" onClick={() => setRomCaptureOpen(true)}>
                <Activity className="mr-2 h-4 w-4" />
                Capture ROM
              </AIButton> */}
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Appointment
              </Button>
            </div>
          </div>

          {/* Edit Patient Modal */}
          <PatientFormModal
            mode="edit"
            open={editModalOpen}
            onOpenChange={setEditModalOpen}
            patient={patient}
          />

          {/* ROM Capture Modal */}
          {/* <ROMCaptureModal
            open={romCaptureOpen}
            onClose={() => setRomCaptureOpen(false)}
            patientId={patient.id}
            patientName={`${patient.firstName} ${patient.lastName}`}
            organizationId={patient.organization?.id || patient.organizationId}
            movementType="shoulder-flexion"
          /> */}

          {/* ROM Replay Modal */}
          {/* {selectedKeyframeData && (
            <ROMReplayModal
              open={replayModalOpen}
              onClose={handleReplayModalClose}
              keyframeData={selectedKeyframeData}
              organizationId={patient.organization?.id || patient.organizationId}
              patientName={`${patient.firstName} ${patient.lastName}`}
            />
          )} */}

          {/* Quick Actions */}
          <div className="grid gap-3 md:grid-cols-4">
            <Button
              size="lg"
              className="w-full"
              onClick={() => setStartEncounterModalOpen(true)}
            >
              <FileText className="mr-2 h-5 w-5" />
              Start Visit Note
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full"
              onClick={() => router.push(`/patients/${patientId}/rom-assessment`)}
            >
              <Activity className="mr-2 h-5 w-5" />
              ROM Assessment
            </Button>
            <Button size="lg" variant="outline" className="w-full" onClick={() => setPrescriptionModalOpen(true)}>
              <Pill className="mr-2 h-5 w-5" />
              Prescribe Exercise
            </Button>
            <Button size="lg" variant="outline" className="w-full">
              <Calendar className="mr-2 h-5 w-5" />
              Schedule Appointment
            </Button>
          </div>

          {/* Demographics Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="mr-2 h-5 w-5" />
                Patient Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Full Name</p>
                    <p className="text-base">{patient.firstName} {patient.lastName}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Date of Birth</p>
                    <p className="text-base">
                      {formatDate(patient.dateOfBirth)} ({calculateAge(patient.dateOfBirth)} years old)
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Sex</p>
                    <p className="text-base">{patient.sex || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Medical Record Number</p>
                    <p className="text-base font-mono">{patient.medicalRecordNumber || 'Not assigned'}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground flex items-center">
                      <Mail className="mr-1 h-4 w-4" />
                      Email
                    </p>
                    <p className="text-base">{patient.email || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground flex items-center">
                      <Phone className="mr-1 h-4 w-4" />
                      Phone
                    </p>
                    <p className="text-base">{patient.phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground flex items-center">
                      <Stethoscope className="mr-1 h-4 w-4" />
                      Assigned Clinician
                    </p>
                    <p className="text-base">
                      {patient.assignedClinician ? `${patient.assignedClinician.firstName} ${patient.assignedClinician.lastName}` : 'Unassigned'}
                      {patient.assignedClinician?.licenseNumber && (
                        <span className="text-sm text-muted-foreground ml-2">
                          ({patient.assignedClinician.licenseNumber})
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Patient Since</p>
                    <p className="text-base">{formatDate(patient.createdAt)}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Cases (Episodes of Care) */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Briefcase className="mr-2 h-5 w-5" />
                  Active Cases
                </CardTitle>
                <Button size="sm" onClick={() => setCreateCaseModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Case
                </Button>
              </div>
              <CardDescription>
                Current episodes of care and treatment plans
              </CardDescription>
            </CardHeader>
            <CardContent>
              {patient.activeCases && patient.activeCases.length > 0 ? (
                <div className="space-y-4">
                  {patient.activeCases.map((caseItem: any) => {
                    const visitsPercent = caseItem.authorizedVisits
                      ? Math.round((caseItem.visitsUsed / caseItem.authorizedVisits) * 100)
                      : 0;

                    return (
                      <div key={caseItem.id} className="p-4 border rounded-lg space-y-3">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-lg">{caseItem.diagnosis}</h3>
                              {caseItem.caseName && (
                                <Badge variant="outline" className="font-mono text-xs">
                                  {caseItem.caseName}
                                </Badge>
                              )}
                            </div>
                            {caseItem.chiefComplaint && (
                              <p className="text-sm text-muted-foreground mt-1">
                                <span className="font-medium">Chief Complaint:</span> {caseItem.chiefComplaint}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                              {caseItem.status}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedCase(caseItem);
                                setEditCaseModalOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Progress Bars */}
                        {caseItem.authorizedVisits && (
                          <div className="space-y-2">
                            {/* Authorized Visits Progress */}
                            <div>
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-muted-foreground flex items-center">
                                  <TrendingUp className="mr-1 h-3 w-3" />
                                  Visits Used
                                </span>
                                <span className="font-medium">
                                  {caseItem.visitsUsed || 0} of {caseItem.authorizedVisits} visits
                                </span>
                              </div>
                              <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    visitsPercent > 90
                                      ? 'bg-red-500'
                                      : visitsPercent > 75
                                      ? 'bg-yellow-500'
                                      : 'bg-green-500'
                                  }`}
                                  style={{ width: `${visitsPercent}%` }}
                                />
                              </div>
                              {visitsPercent > 75 && (
                                <p className="text-xs text-yellow-600 dark:text-yellow-500 mt-1 flex items-center">
                                  <AlertCircle className="mr-1 h-3 w-3" />
                                  {visitsPercent > 90 ? 'Critical: ' : 'Warning: '}
                                  Approaching visit limit
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Treatment Goals */}
                        {caseItem.treatmentGoals && (
                          <div className="space-y-2 pt-2 border-t">
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center">
                                <Target className="mr-1 h-3 w-3" />
                                Treatment Goals
                              </p>
                              <p className="text-sm">{caseItem.treatmentGoals}</p>
                            </div>
                          </div>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-2 border-t text-xs text-muted-foreground">
                          <span>Started: {formatDate(caseItem.startDate)}</span>
                          {caseItem.endDate && (
                            <span>Ended: {formatDate(caseItem.endDate)}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Briefcase className="mx-auto h-12 w-12 opacity-20 mb-3" />
                  <p className="text-sm">No active cases</p>
                  <Button className="mt-4" size="sm" onClick={() => setCreateCaseModalOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create First Case
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Medical History Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ClipboardList className="mr-2 h-5 w-5" />
                Medical History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {medicalHistory.conditions && medicalHistory.conditions.length > 0 ? (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Conditions</p>
                    <div className="flex flex-wrap gap-2">
                      {medicalHistory.conditions.map((condition: string, idx: number) => (
                        <Badge key={idx} variant="outline">{condition}</Badge>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No medical conditions recorded</p>
                )}

                {medicalHistory.allergies && medicalHistory.allergies.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Allergies</p>
                    <div className="flex flex-wrap gap-2">
                      {medicalHistory.allergies.map((allergy: string, idx: number) => (
                        <Badge key={idx} variant="destructive">{allergy}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {medicalHistory.medications && medicalHistory.medications.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Current Medications</p>
                    <div className="space-y-1">
                      {medicalHistory.medications.map((med: string, idx: number) => (
                        <p key={idx} className="text-sm">• {med}</p>
                      ))}
                    </div>
                  </div>
                )}

                {medicalHistory.surgeryDate && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Recent Surgery</p>
                    <p className="text-sm">Surgery Date: {formatDate(medicalHistory.surgeryDate)}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Visit Notes Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <FileText className="mr-2 h-5 w-5" />
                  Visit Notes
                </CardTitle>
                <Button size="sm" onClick={() => setStartEncounterModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Start Visit Note
                </Button>
              </div>
              <CardDescription>
                Clinical documentation for patient visits
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Open Note Alert */}
              {openEncounter && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-950 dark:border-blue-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PenLine className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                        Open note from {formatDate(openEncounter.periodStart)}
                      </span>
                      <Badge variant="outline" className="text-xs border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300">
                        {NOTE_TYPE_LABELS[openEncounter.noteType] || openEncounter.noteType}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => router.push(`/notes/${openEncounter.id}`)}
                    >
                      Continue
                    </Button>
                  </div>
                </div>
              )}

              {sortedEncounters.length > 0 ? (
                <div className="space-y-2">
                  {sortedEncounters.slice(0, 10).map((encounter: any) => {
                    const isOpen = encounter.status === 'in_progress' || encounter.status === 'needs_documentation';
                    const isSigned = encounter.documentationStatus === 'signed';
                    const isDraft = !isSigned && !isOpen;

                    return (
                      <div
                        key={encounter.id}
                        className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
                          isOpen ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30' : ''
                        }`}
                        onClick={() => router.push(`/notes/${encounter.id}`)}
                      >
                        <div className="flex items-center gap-3">
                          {/* Status Icon */}
                          {isSigned ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          ) : isOpen ? (
                            <PenLine className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Clock className="h-4 w-4 text-muted-foreground" />
                          )}

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">
                                {formatDate(encounter.periodStart)}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {NOTE_TYPE_LABELS[encounter.noteType] || encounter.noteType}
                              </Badge>
                              {encounter.case?.diagnosis && (
                                <span className="text-xs text-muted-foreground">
                                  • {encounter.case.diagnosis}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              {/* Show signed info only for signed notes */}
                              {isSigned && encounter.signer && (
                                <span className="text-xs text-green-600 dark:text-green-400">
                                  Signed by {encounter.signer.firstName} {encounter.signer.lastName}
                                </span>
                              )}
                              {/* Show open status for in-progress notes (mutually exclusive with signed) */}
                              {isOpen && !isSigned && (
                                <Badge variant="outline" className="text-xs border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300">
                                  {encounter.status === 'in_progress' ? 'In Progress' : 'Needs Documentation'}
                                </Badge>
                              )}
                              {/* Show draft for notes that are neither signed nor open */}
                              {isDraft && (
                                <span className="text-xs text-muted-foreground">Draft</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Quick preview of SOAP completeness */}
                        <div className="flex items-center gap-1">
                          {['subjective', 'objective', 'assessment', 'plan'].map((field) => (
                            <div
                              key={field}
                              className={`w-1.5 h-4 rounded-sm ${
                                encounter[field] ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'
                              }`}
                              title={`${field.charAt(0).toUpperCase() + field.slice(1)}: ${encounter[field] ? 'Complete' : 'Empty'}`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {sortedEncounters.length > 10 && (
                    <Button variant="ghost" className="w-full text-sm" size="sm">
                      View all {sortedEncounters.length} notes
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="mx-auto h-12 w-12 opacity-20 mb-3" />
                  <p className="text-sm">No visit notes yet</p>
                  <Button
                    className="mt-4"
                    size="sm"
                    onClick={() => setStartEncounterModalOpen(true)}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Start First Visit Note
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Appointments Timeline (General Visits) */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <Calendar className="mr-2 h-5 w-5" />
                    Appointments
                  </CardTitle>
                  <Button size="sm" variant="ghost">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <CardDescription>
                  General treatment visits and check-ups
                </CardDescription>
              </CardHeader>
              <CardContent>
                {upcomingAppointments.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium mb-2">Upcoming</p>
                    <div className="space-y-2">
                      {upcomingAppointments.slice(0, 3).map((apt: any) => (
                        <div key={apt.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="text-sm font-medium">{apt.appointmentType}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDateTime(apt.appointmentDate)} ({apt.durationMinutes} min)
                            </p>
                          </div>
                          {getStatusBadge(apt.status)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {pastAppointments.length > 0 && (
                  <div>
                    <Separator className="my-4" />
                    <p className="text-sm font-medium mb-2">Recent Visits</p>
                    <div className="space-y-2">
                      {pastAppointments.slice(0, 3).map((apt: any) => (
                        <div key={apt.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div>
                            <p className="text-sm font-medium">{apt.appointmentType}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDateTime(apt.appointmentDate)} ({apt.durationMinutes} min)
                            </p>
                            {apt.notes && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                {apt.notes}
                              </p>
                            )}
                          </div>
                          <Badge variant="secondary">Completed</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {appointments.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No appointments scheduled</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ROM Assessments (Specific Measurements) */}
            <ROMHistorySection patientId={patientId} />
          </div>

          {/* Medications Section */}
          <MedicationList
            patientId={patientId}
            patientName={`${patient.firstName} ${patient.lastName}`}
          />

          {/* Active Exercise Prescriptions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Pill className="mr-2 h-5 w-5" />
                  Active Exercise Prescriptions
                </CardTitle>
                <Button size="sm" variant="outline" onClick={() => setPrescriptionModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Prescribe Exercise
                </Button>
              </div>
              <CardDescription>
                Current treatment plans and home exercise programs
              </CardDescription>
            </CardHeader>
            <CardContent>
              {prescriptions.length > 0 ? (
                <div className="space-y-4">
                  {prescriptions.map((rx: any) => (
                    <div key={rx.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-medium">{rx.prescriptionName}</h4>
                          <p className="text-sm text-muted-foreground">
                            {rx.prescribedExercises?.length || 0} exercise{rx.prescribedExercises?.length !== 1 ? 's' : ''} •
                            {rx.frequencyPerWeek}x per week
                          </p>
                        </div>
                        <Badge variant={rx.status === 'active' ? 'default' : 'secondary'}>
                          {rx.status}
                        </Badge>
                      </div>

                      {rx.prescribedExercises && rx.prescribedExercises.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {rx.prescribedExercises.map((exercise: any, idx: number) => (
                            <div key={exercise.id || idx} className="p-2 bg-gray-50 rounded text-sm">
                              <div className="flex items-center justify-between">
                                <span className="font-medium">
                                  {exercise.exercise?.name || exercise.customExerciseName}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {exercise.sets}x{exercise.reps} @ {exercise.intensity}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Prescribed by {rx.clinician ? `${rx.clinician.firstName} ${rx.clinician.lastName}` : 'Unknown'}</span>
                        <span>{formatDate(rx.startDate)} - {rx.endDate ? formatDate(rx.endDate) : 'Ongoing'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Pill className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No active exercise prescriptions</p>
                  <Button size="sm" variant="link" className="mt-2">
                    Prescribe First Exercise
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Clinical Notes Section - SOAP notes now stored in observations */}
          {/* TODO: Add SOAP notes display from observations in future iteration */}
        </div>
      </MainLayout>

      {/* Modals */}
      {patientId && (
        <>
          <PatientFormModal
            mode="edit"
            open={editModalOpen}
            onOpenChange={setEditModalOpen}
            patient={data?.patient}
          />
          {/* <ROMCaptureModal
            open={romCaptureOpen}
            onOpenChange={setRomCaptureOpen}
            patientId={patientId}
            patientName={data?.patient ? `${data.patient.firstName} ${data.patient.lastName}` : 'Patient'}
            organizationId={data?.patient?.organization?.id || data?.patient?.organizationId || ''}
          />
          <ROMReplayModal
            open={replayModalOpen}
            onOpenChange={(open) => {
              if (!open) {
                handleReplayModalClose();
              } else {
                setReplayModalOpen(true);
              }
            }}
            keyframeData={selectedKeyframeData}
            organizationId={data?.patient?.organization?.id || data?.patient?.organizationId || ''}
            patientName={data?.patient ? `${data.patient.firstName} ${data.patient.lastName}` : 'Patient'}
          /> */}
          <CreateExercisePrescriptionModal
            open={prescriptionModalOpen}
            onOpenChange={setPrescriptionModalOpen}
            patientId={patientId}
          />
          <CaseFormModal
            mode="create"
            open={createCaseModalOpen}
            onOpenChange={setCreateCaseModalOpen}
            patientId={patientId}
            patientName={data?.patient ? `${data.patient.firstName} ${data.patient.lastName}` : 'Patient'}
          />
          {selectedCase && (
            <CaseFormModal
              mode="edit"
              open={editCaseModalOpen}
              onOpenChange={setEditCaseModalOpen}
              caseData={selectedCase}
              patientId={patientId}
            />
          )}
          <StartEncounterModal
            open={startEncounterModalOpen}
            onOpenChange={setStartEncounterModalOpen}
            patientId={patientId}
            patientName={data?.patient ? `${data.patient.firstName} ${data.patient.lastName}` : 'Patient'}
            cases={data?.patient?.activeCases || []}
            onCreateCase={() => setCreateCaseModalOpen(true)}
          />
        </>
      )}
    </ProtectedRoute>
  );
}

