"use client";

/**
 * SOAP Note Editor Page (/notes/[id])
 *
 * Main clinical documentation interface for editing encounter notes.
 * This page uses the clinical design system and real GraphQL data.
 *
 * Features:
 * - Fetches real encounter data
 * - Auto-save with debounce (2 seconds)
 * - SOAP section tabs with completion indicators
 * - Sign note functionality
 * - Note type badge display
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import { Textarea, Button, Card, Badge, Skeleton } from '@physio-ai/ui';
import {
  PatientHeader,
  SOAPTabGroup,
  AutoSaveIndicator,
  ErrorEmptyState,
} from '@/components/clinical';
import {
  GET_ENCOUNTER,
  UPDATE_ENCOUNTER_MUTATION,
  SIGN_ENCOUNTER_MUTATION,
  END_ENCOUNTER_SESSION_MUTATION,
} from '@/lib/graphql-queries';
import {
  ArrowLeft,
  FileCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  FileText,
} from 'lucide-react';

type SOAPSection = 'subjective' | 'objective' | 'assessment' | 'plan';
type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';
type NoteType = 'initial_evaluation' | 'daily_note' | 'progress_note' | 're_evaluation' | 'discharge_summary';

// Note type display config
const NOTE_TYPE_CONFIG: Record<NoteType, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  initial_evaluation: { label: 'Initial Evaluation', variant: 'default' },
  daily_note: { label: 'Daily Note', variant: 'secondary' },
  progress_note: { label: 'Progress Note', variant: 'secondary' },
  re_evaluation: { label: 'Re-Evaluation', variant: 'outline' },
  discharge_summary: { label: 'Discharge Summary', variant: 'outline' },
};

export default function NoteEditorPage() {
  const params = useParams();
  const router = useRouter();
  const encounterId = params.id as string;

  // SOAP state
  const [activeSection, setActiveSection] = useState<SOAPSection>('subjective');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSaved, setLastSaved] = useState<Date>(new Date());
  const [soapData, setSoapData] = useState({
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
  });

  // Track if data has been loaded to prevent overwriting
  const dataLoaded = useRef(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch encounter data
  const { data, loading, error, refetch } = useQuery(GET_ENCOUNTER, {
    variables: { id: encounterId },
    fetchPolicy: 'network-only',
    skip: !encounterId,
  });

  // Update encounter mutation
  const [updateEncounter] = useMutation(UPDATE_ENCOUNTER_MUTATION, {
    onCompleted: () => {
      setSaveStatus('saved');
      setLastSaved(new Date());
    },
    onError: (err) => {
      setSaveStatus('error');
      toast.error(`Failed to save: ${err.message}`);
    },
  });

  // Sign encounter mutation
  const [signEncounter, { loading: signing }] = useMutation(SIGN_ENCOUNTER_MUTATION, {
    onCompleted: () => {
      toast.success('Note signed successfully');
      refetch();
    },
    onError: (err) => {
      toast.error(`Failed to sign: ${err.message}`);
    },
  });

  // End session mutation
  const [endSession, { loading: ending }] = useMutation(END_ENCOUNTER_SESSION_MUTATION, {
    onCompleted: () => {
      toast.success('Session ended');
      refetch();
    },
    onError: (err) => {
      toast.error(`Failed to end session: ${err.message}`);
    },
  });

  // Load data from server into local state
  useEffect(() => {
    if (data?.encounter && !dataLoaded.current) {
      setSoapData({
        subjective: data.encounter.subjective || '',
        objective: data.encounter.objective || '',
        assessment: data.encounter.assessment || '',
        plan: data.encounter.plan || '',
      });
      dataLoaded.current = true;
    }
  }, [data]);

  // Auto-save with debounce
  const saveNote = useCallback(async (newData: typeof soapData) => {
    setSaveStatus('saving');
    await updateEncounter({
      variables: {
        id: encounterId,
        input: {
          subjective: newData.subjective,
          objective: newData.objective,
          assessment: newData.assessment,
          plan: newData.plan,
        },
      },
    });
  }, [encounterId, updateEncounter]);

  // Handle SOAP changes with debounced save
  const handleSoapChange = useCallback((section: SOAPSection, value: string) => {
    setSoapData((prev) => {
      const newData = { ...prev, [section]: value };

      // Mark as unsaved
      setSaveStatus('unsaved');

      // Clear existing timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Set new timeout for auto-save
      saveTimeoutRef.current = setTimeout(() => {
        saveNote(newData);
      }, 2000);

      return newData;
    });
  }, [saveNote]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Handle sign note
  const handleSign = async () => {
    // Save any pending changes first
    if (saveStatus === 'unsaved') {
      await saveNote(soapData);
    }

    await signEncounter({
      variables: { id: encounterId },
    });
  };

  // Handle end session
  const handleEndSession = async () => {
    await endSession({
      variables: { id: encounterId },
    });
  };

  // Build section states for SOAPTabGroup
  const sectionStates = {
    subjective: {
      complete: soapData.subjective.length > 50,
      saveStatus: activeSection === 'subjective' ? saveStatus : undefined,
      lastSaved: activeSection === 'subjective' ? lastSaved : undefined,
    },
    objective: {
      complete: soapData.objective.length > 50,
      saveStatus: activeSection === 'objective' ? saveStatus : undefined,
      lastSaved: activeSection === 'objective' ? lastSaved : undefined,
    },
    assessment: {
      complete: soapData.assessment.length > 50,
      saveStatus: activeSection === 'assessment' ? saveStatus : undefined,
      lastSaved: activeSection === 'assessment' ? lastSaved : undefined,
    },
    plan: {
      complete: soapData.plan.length > 50,
      saveStatus: activeSection === 'plan' ? saveStatus : undefined,
      lastSaved: activeSection === 'plan' ? lastSaved : undefined,
    },
  };

  // Loading state
  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/notes">
          <div className="space-y-6">
            <Skeleton className="h-8 w-48" />
            <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6 h-[calc(100vh-8rem)]">
              <Skeleton className="h-full rounded-lg" />
              <Skeleton className="h-full rounded-lg" />
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  // Error state
  if (error) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/notes">
          <ErrorEmptyState
            title="Failed to load note"
            description={error.message}
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        </MainLayout>
      </ProtectedRoute>
    );
  }

  // No data state
  if (!data?.encounter) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/notes">
          <ErrorEmptyState
            title="Note not found"
            description="The requested note could not be found."
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const encounter = data.encounter;
  const patient = encounter.patient;
  const noteTypeConfig = NOTE_TYPE_CONFIG[encounter.noteType as NoteType] || NOTE_TYPE_CONFIG.daily_note;
  const isSigned = !!encounter.signedAt;
  const isEnded = !!encounter.periodEnd;

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/notes">
        <div className="space-y-4">
          {/* Header Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/patients/${patient.id}`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Patient
              </Button>

              <Badge variant={noteTypeConfig.variant}>
                <FileText className="h-3 w-3 mr-1" />
                {noteTypeConfig.label}
              </Badge>

              {isSigned && (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Signed
                </Badge>
              )}

              {encounter.status === 'in_progress' && !isEnded && (
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  <Clock className="h-3 w-3 mr-1" />
                  In Progress
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isEnded && encounter.status === 'in_progress' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEndSession}
                  disabled={ending}
                >
                  {ending ? 'Ending...' : 'End Session'}
                </Button>
              )}

              {!isSigned && (
                <Button
                  size="sm"
                  onClick={handleSign}
                  disabled={signing || saveStatus === 'saving'}
                >
                  <FileCheck className="h-4 w-4 mr-2" />
                  {signing ? 'Signing...' : 'Sign Note'}
                </Button>
              )}
            </div>
          </div>

          {/* Signed notice */}
          {isSigned && (
            <Card className="p-3 bg-green-50 border-green-200">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-sm">
                  This note was signed by {encounter.signedBy?.firstName} {encounter.signedBy?.lastName} on{' '}
                  {new Date(encounter.signedAt).toLocaleDateString()} at{' '}
                  {new Date(encounter.signedAt).toLocaleTimeString()}
                </span>
              </div>
            </Card>
          )}

          {/* Main Content */}
          <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] gap-6 h-[calc(100vh-12rem)]">
            {/* LEFT SIDEBAR - Patient Context */}
            <aside className="border-r bg-card rounded-lg p-4 space-y-4 overflow-y-auto">
              {/* Patient Header */}
              <PatientHeader
                patient={{
                  id: patient.id,
                  firstName: patient.firstName,
                  lastName: patient.lastName,
                  preferredName: '',
                  dateOfBirth: patient.dateOfBirth,
                  medicalRecordNumber: '',
                  sex: 'unknown',
                }}
              />

              {/* Visit Info */}
              <div className="space-y-3 pt-4 border-t">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Visit Details
                </h4>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span>{new Date(encounter.periodStart).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time</span>
                    <span>{new Date(encounter.periodStart).toLocaleTimeString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type</span>
                    <span className="capitalize">{encounter.encounterClass?.replace('_', ' ')}</span>
                  </div>
                  {encounter.case && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Case</span>
                      <span className="text-right max-w-[150px] truncate">{encounter.case.caseName}</span>
                    </div>
                  )}
                  {encounter.location && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location</span>
                      <span>{encounter.location.name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Case/Diagnosis Info */}
              {encounter.case && (
                <div className="space-y-3 pt-4 border-t">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Case Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Diagnosis</span>
                      <p className="font-medium">{encounter.case.diagnosis || 'Not specified'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Documentation Status */}
              <div className="space-y-3 pt-4 border-t">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Documentation
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Status</span>
                    <Badge
                      variant="outline"
                      className={
                        encounter.documentationStatus === 'signed'
                          ? 'bg-green-50 text-green-700'
                          : encounter.documentationStatus === 'in_progress'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-gray-50 text-gray-700'
                      }
                    >
                      {encounter.documentationStatus?.replace('_', ' ') || 'Draft'}
                    </Badge>
                  </div>
                </div>
              </div>
            </aside>

            {/* MAIN AREA - SOAP Note */}
            <main className="relative bg-card rounded-lg p-4 overflow-hidden flex">
              {/* SOAP Tabs - Vertical Left */}
              <div className="w-full sm:w-48 flex-shrink-0 pr-4 border-r">
                <SOAPTabGroup
                  activeSection={activeSection}
                  onSectionChange={setActiveSection}
                  sectionStates={sectionStates}
                />
              </div>

              {/* SOAP Content Area */}
              <div className="flex-1 pl-6 overflow-y-auto">
                {activeSection === 'subjective' && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Subjective</h2>
                      <p className="text-sm text-muted-foreground">
                        Patient-reported symptoms, functional status, and history
                      </p>
                    </div>
                    <Textarea
                      value={soapData.subjective}
                      onChange={(e) => handleSoapChange('subjective', e.target.value)}
                      placeholder="Patient reports..."
                      className="min-h-[300px]"
                      disabled={isSigned}
                    />
                  </div>
                )}

                {activeSection === 'objective' && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Objective</h2>
                      <p className="text-sm text-muted-foreground">
                        Clinical measurements, ROM, palpation, strength tests
                      </p>
                    </div>
                    <Textarea
                      value={soapData.objective}
                      onChange={(e) => handleSoapChange('objective', e.target.value)}
                      placeholder="Objective findings..."
                      className="min-h-[300px]"
                      disabled={isSigned}
                    />
                  </div>
                )}

                {activeSection === 'assessment' && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Assessment</h2>
                      <p className="text-sm text-muted-foreground">
                        Clinical interpretation, progress, prognosis
                      </p>
                    </div>
                    <Textarea
                      value={soapData.assessment}
                      onChange={(e) => handleSoapChange('assessment', e.target.value)}
                      placeholder="Clinical assessment..."
                      className="min-h-[300px]"
                      disabled={isSigned}
                    />
                  </div>
                )}

                {activeSection === 'plan' && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Plan</h2>
                      <p className="text-sm text-muted-foreground">
                        Treatment for today, home exercise program, next steps
                      </p>
                    </div>
                    <Textarea
                      value={soapData.plan}
                      onChange={(e) => handleSoapChange('plan', e.target.value)}
                      placeholder="Treatment plan..."
                      className="min-h-[300px]"
                      disabled={isSigned}
                    />
                  </div>
                )}
              </div>

              {/* Auto-save Indicator - Bottom Right */}
              <AutoSaveIndicator status={saveStatus} lastSaved={lastSaved} position="absolute" />
            </main>
          </div>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
