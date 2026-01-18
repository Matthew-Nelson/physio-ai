"use client";

/**
 * SOAP Note Editor Page (/notes/[id])
 *
 * Simplified clinical documentation interface.
 * All SOAP fields visible at once (no tabs).
 * Patient info in compact header bar.
 * Billing section at bottom.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import { Textarea, Button, Card, Badge, Skeleton, Label, Input } from '@physio-ai/ui';
import {
  GET_ENCOUNTER,
  UPDATE_ENCOUNTER_MUTATION,
  SIGN_ENCOUNTER_MUTATION,
  GENERATE_SOAP_NOTE_MUTATION,
} from '@/lib/graphql-queries';
import {
  ArrowLeft,
  FileCheck,
  Save,
  CheckCircle2,
  FileText,
  User,
  Calendar,
  Loader2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';

type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';
type NoteType = 'initial_evaluation' | 'daily_note' | 'progress_note' | 're_evaluation' | 'discharge_summary';

const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  initial_evaluation: 'Initial Evaluation',
  daily_note: 'Daily Note',
  progress_note: 'Progress Note',
  re_evaluation: 'Re-Evaluation',
  discharge_summary: 'Discharge Summary',
};

export default function NoteEditorPage() {
  const params = useParams();
  const router = useRouter();
  const encounterId = params.id as string;

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [soapData, setSoapData] = useState({
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
  });
  const [billingNotes, setBillingNotes] = useState('');

  // AI Generation state
  const [quickNotes, setQuickNotes] = useState('');
  const [quickNotesExpanded, setQuickNotesExpanded] = useState(true);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [generationMetadata, setGenerationMetadata] = useState<{
    model?: string;
    tokensUsed?: number;
    generationTimeMs?: number;
  } | null>(null);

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

  // AI SOAP generation mutation
  const [generateSoapNote, { loading: generating }] = useMutation(GENERATE_SOAP_NOTE_MUTATION, {
    onCompleted: (data) => {
      const result = data.generateSoapNote;

      // Populate SOAP sections with AI-generated content
      setSoapData({
        subjective: result.subjective || '',
        objective: result.objective || '',
        assessment: result.assessment || '',
        plan: result.plan || '',
      });

      // Store metadata for display
      setGenerationMetadata(result.metadata);
      setHasGenerated(true);

      // Mark as unsaved (so user can review and save)
      setSaveStatus('unsaved');

      // Collapse quick notes section
      setQuickNotesExpanded(false);

      // Show success message
      const timeStr = result.metadata?.generationTimeMs
        ? `in ${(result.metadata.generationTimeMs / 1000).toFixed(1)}s`
        : '';
      toast.success(`SOAP note generated ${timeStr}. Review and edit as needed.`);
    },
    onError: (err) => {
      toast.error(`AI generation failed: ${err.message}`);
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
  const handleSoapChange = useCallback((field: keyof typeof soapData, value: string) => {
    setSoapData((prev) => {
      const newData = { ...prev, [field]: value };
      setSaveStatus('unsaved');

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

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

  // Manual save (just saves draft)
  const handleManualSave = async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    await saveNote(soapData);
  };

  // Handle AI generation
  const handleGenerateSoapNote = async () => {
    if (!quickNotes.trim()) {
      toast.error('Please enter quick notes before generating');
      return;
    }

    await generateSoapNote({
      variables: {
        encounterId,
        quickNotes: quickNotes.trim(),
      },
    });
  };

  // Handle sign note - saves with 'complete' status, then signs
  const handleSign = async () => {
    // Clear any pending auto-save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    setSaveStatus('saving');

    try {
      // First save with documentationStatus: 'complete'
      const updateResult = await updateEncounter({
        variables: {
          id: encounterId,
          input: {
            subjective: soapData.subjective,
            objective: soapData.objective,
            assessment: soapData.assessment,
            plan: soapData.plan,
            documentationStatus: 'complete',
          },
        },
      });

      // Check that update succeeded
      if (updateResult.errors) {
        toast.error('Failed to save note');
        setSaveStatus('error');
        return;
      }

      // Verify the status was updated
      const newStatus = updateResult.data?.updateEncounter?.documentationStatus;

      if (newStatus !== 'complete') {
        toast.error(`Failed to mark note as complete (status: ${newStatus})`);
        setSaveStatus('error');
        return;
      }

      setSaveStatus('saved');
      setLastSaved(new Date());

      // Now sign the encounter
      await signEncounter({ variables: { id: encounterId } });
    } catch (err) {
      setSaveStatus('error');
      toast.error('Failed to sign note');
    }
  };

  // Calculate age from DOB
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

  // Loading state
  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/notes">
          <div className="max-w-4xl mx-auto space-y-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  // Error state
  if (error || !data?.encounter) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/notes">
          <div className="max-w-4xl mx-auto">
            <Card className="p-6 text-center">
              <p className="text-destructive mb-4">{error?.message || 'Note not found'}</p>
              <Button onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Back
              </Button>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const encounter = data.encounter;
  const patient = encounter.patient;
  const noteTypeLabel = NOTE_TYPE_LABELS[encounter.noteType as NoteType] || 'Note';
  const isSigned = !!encounter.signedAt;
  const visitDate = new Date(encounter.periodStart);

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/notes">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Compact Patient Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/patients/${patient.id}`)}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>

              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{patient.firstName} {patient.lastName}</span>
                  <span className="text-muted-foreground">({calculateAge(patient.dateOfBirth)} y/o)</span>
                </div>
                <span className="text-muted-foreground">|</span>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{visitDate.toLocaleDateString()}</span>
                </div>
                <Badge variant="secondary">
                  <FileText className="h-3 w-3 mr-1" />
                  {noteTypeLabel}
                </Badge>
                {isSigned && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Signed
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Save status indicator */}
              <span className="text-xs text-muted-foreground">
                {saveStatus === 'saving' && <><Loader2 className="h-3 w-3 inline animate-spin mr-1" />Saving...</>}
                {saveStatus === 'saved' && lastSaved && `Saved ${lastSaved.toLocaleTimeString()}`}
                {saveStatus === 'unsaved' && 'Unsaved changes'}
                {saveStatus === 'error' && <span className="text-destructive">Save failed</span>}
              </span>

              {!isSigned && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleManualSave}
                    disabled={saveStatus === 'saving'}
                  >
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSign}
                    disabled={signing}
                  >
                    <FileCheck className="h-4 w-4 mr-1" />
                    {signing ? 'Signing...' : 'Sign Note'}
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Signed notice */}
          {isSigned && (
            <Card className="p-3 bg-green-50 border-green-200">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-sm">
                  Signed by {encounter.signer?.firstName} {encounter.signer?.lastName} on{' '}
                  {new Date(encounter.signedAt).toLocaleDateString()} at{' '}
                  {new Date(encounter.signedAt).toLocaleTimeString()}
                </span>
              </div>
            </Card>
          )}

          {/* AI Quick Notes Section (enc3-007) */}
          {!isSigned && (
            <Card className="border-primary/20">
              <button
                type="button"
                className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                onClick={() => setQuickNotesExpanded(!quickNotesExpanded)}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <span className="font-semibold">AI Documentation Assistant</span>
                  {hasGenerated && (
                    <Badge variant="secondary" className="text-xs">
                      Generated
                    </Badge>
                  )}
                </div>
                {quickNotesExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>

              {quickNotesExpanded && (
                <div className="px-4 pb-4 space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Enter your quick notes below and let AI generate a professional SOAP note.
                    You can always edit the generated content.
                  </p>

                  <div className="space-y-2">
                    <Label htmlFor="quickNotes">Quick Notes</Label>
                    <Textarea
                      id="quickNotes"
                      value={quickNotes}
                      onChange={(e) => setQuickNotes(e.target.value)}
                      placeholder="e.g., Pt reports 50% improvement in shoulder pain. ROM improved. Good tolerance to HEP. Progressing well toward goals..."
                      className="min-h-[100px]"
                    />
                    <p className="text-xs text-muted-foreground">
                      Include key observations, patient feedback, and treatment notes.
                      AI will expand into a professional SOAP note format.
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="text-xs text-muted-foreground">
                      {generationMetadata && (
                        <span>
                          Last generated: {generationMetadata.model} •{' '}
                          {generationMetadata.tokensUsed} tokens •{' '}
                          {((generationMetadata.generationTimeMs || 0) / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>

                    <Button
                      onClick={handleGenerateSoapNote}
                      disabled={generating || !quickNotes.trim()}
                      className="gap-2"
                    >
                      {generating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : hasGenerated ? (
                        <>
                          <RefreshCw className="h-4 w-4" />
                          Regenerate
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Generate SOAP Note
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* SOAP Sections - All visible */}
          <div className="space-y-6">
            {/* Subjective */}
            <div className="space-y-2">
              <Label htmlFor="subjective" className="text-base font-semibold">
                Subjective
              </Label>
              <p className="text-xs text-muted-foreground">
                Patient-reported symptoms, history, and functional status
              </p>
              <Textarea
                id="subjective"
                value={soapData.subjective}
                onChange={(e) => handleSoapChange('subjective', e.target.value)}
                placeholder="Patient reports..."
                className="min-h-[120px]"
                disabled={isSigned}
              />
            </div>

            {/* Objective */}
            <div className="space-y-2">
              <Label htmlFor="objective" className="text-base font-semibold">
                Objective
              </Label>
              <p className="text-xs text-muted-foreground">
                Clinical findings, measurements, ROM, strength tests
              </p>
              <Textarea
                id="objective"
                value={soapData.objective}
                onChange={(e) => handleSoapChange('objective', e.target.value)}
                placeholder="Objective findings..."
                className="min-h-[120px]"
                disabled={isSigned}
              />
            </div>

            {/* Assessment */}
            <div className="space-y-2">
              <Label htmlFor="assessment" className="text-base font-semibold">
                Assessment
              </Label>
              <p className="text-xs text-muted-foreground">
                Clinical interpretation, progress, and prognosis
              </p>
              <Textarea
                id="assessment"
                value={soapData.assessment}
                onChange={(e) => handleSoapChange('assessment', e.target.value)}
                placeholder="Clinical assessment..."
                className="min-h-[120px]"
                disabled={isSigned}
              />
            </div>

            {/* Plan */}
            <div className="space-y-2">
              <Label htmlFor="plan" className="text-base font-semibold">
                Plan
              </Label>
              <p className="text-xs text-muted-foreground">
                Treatment performed, home program, follow-up
              </p>
              <Textarea
                id="plan"
                value={soapData.plan}
                onChange={(e) => handleSoapChange('plan', e.target.value)}
                placeholder="Treatment plan..."
                className="min-h-[120px]"
                disabled={isSigned}
              />
            </div>
          </div>

          {/* Billing Section */}
          <Card className="p-4">
            <div className="space-y-3">
              <Label className="text-base font-semibold">Billing</Label>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cptCodes" className="text-sm">CPT Codes</Label>
                  <Input
                    id="cptCodes"
                    placeholder="e.g., 97110, 97140"
                    disabled={isSigned}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="units" className="text-sm">Units</Label>
                  <Input
                    id="units"
                    placeholder="e.g., 4"
                    disabled={isSigned}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="billingNotes" className="text-sm">Billing Notes</Label>
                <Textarea
                  id="billingNotes"
                  value={billingNotes}
                  onChange={(e) => setBillingNotes(e.target.value)}
                  placeholder="Additional billing notes..."
                  className="min-h-[60px]"
                  disabled={isSigned}
                />
              </div>
            </div>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
