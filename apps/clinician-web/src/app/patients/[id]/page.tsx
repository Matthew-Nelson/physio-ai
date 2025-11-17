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
  FileText,
  Loader2,
  AlertCircle,
  Edit,
  Plus,
  Briefcase,
  TrendingUp,
  Target
} from 'lucide-react';
// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11)
import { GET_PATIENT_DETAIL /* , GET_ROM_KEYFRAMES */ } from '../../../lib/graphql-queries';
import { PatientFormModal } from '../../../components/patients/PatientFormModal';
// import { ROMCaptureModal } from '../../../components/rom/ROMCaptureModal';
// import { ROMReplayModal } from '../../../components/rom/ROMReplayModal';
import { CreateExercisePrescriptionModal } from '../../../components/exercises/CreateExercisePrescriptionModal';
import { CaseFormModal } from '../../../components/cases/CaseFormModal';
import { MedicationList } from '../../../components/medications/MedicationList';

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
  const [selectedCase, setSelectedCase] = useState<{ id: string; diagnosis?: string; icd10Code?: string; chiefComplaint?: string; caseNumber?: string; injuryDate?: string; startDate?: string; status?: 'ACTIVE' | 'CLOSED' | 'ON_HOLD'; endDate?: string; expectedDurationWeeks?: number; patientGoals?: string; functionalGoals?: string; dischargeSummary?: string; outcomeStatus?: 'GOALS_MET' | 'PARTIAL' | 'REFERRED' | 'DISCHARGED' | 'PATIENT_DISCONTINUED'; insuranceAuthorization?: string; authorizedVisits?: number; visitsUsed?: number; insuranceCaseId?: string; assignedClinicianId?: string; } | null>(null);

  const { data, loading, error } = useQuery(GET_PATIENT_DETAIL, {
    variables: { id: patientId },
  });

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
  // TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments
  // const romSessions = data.romSessions || [];
  const romSessions: any[] = []; // TEMP: Empty array until Week 11 ROM refactor
  const prescriptions = data.exercisePrescriptions || [];

  // Parse medical history JSON
  const medicalHistory = typeof patient.medicalHistory === 'string'
    ? JSON.parse(patient.medicalHistory)
    : patient.medicalHistory || {};

  // Sort appointments by date
  const upcomingAppointments = appointments
    .filter((apt: any) => ['SCHEDULED', 'CONFIRMED'].includes(apt.status))
    .sort((a: any, b: any) => new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime());

  const pastAppointments = appointments
    .filter((apt: any) => apt.status === 'COMPLETED')
    .sort((a: any, b: any) => new Date(b.scheduledStart).getTime() - new Date(a.scheduledStart).getTime());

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
          <div className="grid gap-3 md:grid-cols-3">
            <Button size="lg" className="w-full">
              <Activity className="mr-2 h-5 w-5" />
              Start ROM Assessment
            </Button>
            <Button size="lg" variant="outline" className="w-full">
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
                    const weeksElapsed = caseItem.startDate
                      ? Math.floor((new Date().getTime() - new Date(caseItem.startDate).getTime()) / (1000 * 60 * 60 * 24 * 7))
                      : 0;
                    const progressPercent = caseItem.expectedDurationWeeks
                      ? Math.min(100, Math.round((weeksElapsed / caseItem.expectedDurationWeeks) * 100))
                      : 0;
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
                              {caseItem.caseNumber && (
                                <Badge variant="outline" className="font-mono text-xs">
                                  {caseItem.caseNumber}
                                </Badge>
                              )}
                            </div>
                            {caseItem.icd10Code && (
                              <p className="text-sm text-muted-foreground">
                                ICD-10: {caseItem.icd10Code}
                              </p>
                            )}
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
                        <div className="space-y-2">
                          {/* Treatment Duration Progress */}
                          {caseItem.expectedDurationWeeks && (
                            <div>
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-muted-foreground flex items-center">
                                  <Calendar className="mr-1 h-3 w-3" />
                                  Treatment Progress
                                </span>
                                <span className="font-medium">
                                  Week {weeksElapsed} of {caseItem.expectedDurationWeeks}
                                </span>
                              </div>
                              <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 transition-all"
                                  style={{ width: `${progressPercent}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {/* Authorized Visits Progress */}
                          {caseItem.authorizedVisits && (
                            <div>
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-muted-foreground flex items-center">
                                  <TrendingUp className="mr-1 h-3 w-3" />
                                  Visits Used
                                </span>
                                <span className="font-medium">
                                  {caseItem.visitsUsed} of {caseItem.authorizedVisits} visits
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
                          )}
                        </div>

                        {/* Goals */}
                        {(caseItem.patientGoals || caseItem.functionalGoals) && (
                          <div className="space-y-2 pt-2 border-t">
                            {caseItem.patientGoals && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center">
                                  <Target className="mr-1 h-3 w-3" />
                                  Patient Goals
                                </p>
                                <p className="text-sm">{caseItem.patientGoals}</p>
                              </div>
                            )}
                            {caseItem.functionalGoals && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center">
                                  <Activity className="mr-1 h-3 w-3" />
                                  Functional Goals
                                </p>
                                <p className="text-sm">{caseItem.functionalGoals}</p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-2 border-t text-xs text-muted-foreground">
                          <div className="flex items-center gap-4">
                            <span>Started: {formatDate(caseItem.startDate)}</span>
                            {caseItem.injuryDate && (
                              <span>Injury: {formatDate(caseItem.injuryDate)}</span>
                            )}
                          </div>
                          {caseItem.assignedClinician && (
                            <span>Clinician: {caseItem.assignedClinician.firstName} {caseItem.assignedClinician.lastName}</span>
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
                              {formatDateTime(apt.scheduledStart)}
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
                              {formatDateTime(apt.actualStart || apt.scheduledStart)}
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
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <Activity className="mr-2 h-5 w-5" />
                    ROM Assessments
                  </CardTitle>
                  <Button size="sm" variant="ghost">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <CardDescription>
                  Range of motion measurements and evaluations
                </CardDescription>
              </CardHeader>
              <CardContent>
                {romSessions.length > 0 ? (
                  <div className="space-y-3">
                    {romSessions.slice(0, 5).map((session: any) => (
                      <div key={session.id} className="p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium capitalize">{session.jointType} ROM</p>
                              {session.hasKeyframes && (
                                <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                                  🎥 AI Capture
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(session.sessionDate)} • {session.clinician.firstName} {session.clinician.lastName}
                            </p>
                          </div>
                        </div>

                        {/* Keyframe Metadata (if available) */}
                        {/* TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments (Week 11) */}
                        {session.hasKeyframes && (
                          <div className="mb-2 p-2 bg-purple-50 rounded border border-purple-100">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                  {session.keyframeCount || 0} frames available
                                </span>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 text-xs"
                                disabled={true}
                                title="ROM replay temporarily disabled during refactor (Week 11)"
                              >
                                View Replay (Coming Soon)
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2 text-xs">
                          {session.flexionDegrees && (
                            <div>
                              <span className="text-muted-foreground">Flexion:</span>
                              <span className="ml-1 font-medium">{session.flexionDegrees}°</span>
                            </div>
                          )}
                          {session.extensionDegrees && (
                            <div>
                              <span className="text-muted-foreground">Extension:</span>
                              <span className="ml-1 font-medium">{session.extensionDegrees}°</span>
                            </div>
                          )}
                          {session.abductionDegrees && (
                            <div>
                              <span className="text-muted-foreground">Abduction:</span>
                              <span className="ml-1 font-medium">{session.abductionDegrees}°</span>
                            </div>
                          )}
                        </div>
                        {session.assessment && (
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                            Assessment: {session.assessment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
                    <h3 className="font-semibold text-yellow-900">ROM Analysis Temporarily Unavailable</h3>
                    <p className="text-sm text-yellow-700 mt-2">
                      ROM capture and analysis are being upgraded to align with FHIR standards.
                      This feature will be available again in Week 11 of the implementation plan.
                    </p>
                    <p className="text-xs text-yellow-600 mt-3">
                      <strong>Technical Note:</strong> Migration 006 refactored ROM data structures
                      from rom_sessions → observations (FHIR-aligned). Frontend integration coming soon.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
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

          {/* Clinical Notes Section */}
          {romSessions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="mr-2 h-5 w-5" />
                  Recent SOAP Notes
                </CardTitle>
                <CardDescription>
                  From ROM assessment sessions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {romSessions.slice(0, 3).map((session: any) => (
                    session.subjective || session.objective || session.assessment || session.plan ? (
                      <div key={session.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-medium">
                            {formatDate(session.sessionDate)} - {session.jointType}
                          </p>
                          <p className="text-xs text-muted-foreground">{session.clinician.firstName} {session.clinician.lastName}</p>
                        </div>
                        <div className="space-y-2 text-sm">
                          {session.subjective && (
                            <div>
                              <span className="font-medium text-muted-foreground">S:</span>
                              <span className="ml-2">{session.subjective}</span>
                            </div>
                          )}
                          {session.objective && (
                            <div>
                              <span className="font-medium text-muted-foreground">O:</span>
                              <span className="ml-2">{session.objective}</span>
                            </div>
                          )}
                          {session.assessment && (
                            <div>
                              <span className="font-medium text-muted-foreground">A:</span>
                              <span className="ml-2">{session.assessment}</span>
                            </div>
                          )}
                          {session.plan && (
                            <div>
                              <span className="font-medium text-muted-foreground">P:</span>
                              <span className="ml-2">{session.plan}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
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
        </>
      )}
    </ProtectedRoute>
  );
}

