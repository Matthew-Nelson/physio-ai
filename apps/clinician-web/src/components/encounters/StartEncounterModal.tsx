"use client";

import { useState, useEffect } from 'react';
import { useMutation } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Alert,
  AlertDescription,
  Badge,
} from '@physio-ai/ui';
import { START_ENCOUNTER_MUTATION, GET_ENCOUNTERS_BY_PATIENT } from '../../lib/graphql-queries';
import { FolderPlus, FileText } from 'lucide-react';

type EncounterClass = 'outpatient' | 'telehealth' | 'homeHealth';
type NoteType = 'initial_evaluation' | 'daily_note' | 'progress_note' | 're_evaluation' | 'discharge_summary';

interface Encounter {
  id: string;
  status: string;
  periodStart: string;
  periodEnd?: string;
}

interface Case {
  id: string;
  caseName: string;
  diagnosis?: string;
  status?: string;
}

interface StartEncounterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  patientName: string;
  existingEncounter?: Encounter;
  cases?: Case[];
  onCreateCase?: () => void;
}

export function StartEncounterModal({
  open,
  onOpenChange,
  patientId,
  patientName,
  existingEncounter,
  cases = [],
  onCreateCase,
}: StartEncounterModalProps) {
  const router = useRouter();
  const [encounterClass, setEncounterClass] = useState<EncounterClass>('outpatient');
  const [noteType, setNoteType] = useState<NoteType>('daily_note');
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');

  const [startEncounter, { loading: isLoading }] = useMutation(START_ENCOUNTER_MUTATION, {
    refetchQueries: [{ query: GET_ENCOUNTERS_BY_PATIENT, variables: { patientId } }],
    onCompleted: (data) => {
      if (data?.startEncounter) {
        toast.success(`Visit note started for ${patientName}`);
        onOpenChange(false);
        // Reset form
        setEncounterClass('outpatient');
        setNoteType('daily_note');
        setSelectedCaseId('');
        // Navigate to the encounter page
        router.push(`/encounters/${data.startEncounter.id}`);
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to start visit');
    },
  });

  // Filter to only active cases
  const activeCases = cases.filter(c => !c.status || c.status === 'ACTIVE');

  // Smart defaults based on number of cases
  const hasNoCases = activeCases.length === 0;
  const hasSingleCase = activeCases.length === 1;
  const hasMultipleCases = activeCases.length > 1;

  // Auto-select single case when modal opens
  useEffect(() => {
    if (hasSingleCase && activeCases[0]) {
      setSelectedCaseId(activeCases[0].id);
    } else if (hasMultipleCases) {
      setSelectedCaseId(''); // Force selection
    } else {
      setSelectedCaseId('evaluation'); // No case = evaluation
    }
  }, [activeCases.length, hasSingleCase, hasMultipleCases, open]);

  // Helper to calculate encounter duration
  const getEncounterDuration = (encounter: Encounter): string => {
    if (!encounter?.periodStart) return '';
    const start = new Date(encounter.periodStart);
    const end = encounter.periodEnd ? new Date(encounter.periodEnd) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m`;
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const handleStart = async () => {
    // Validate case selection for multiple cases
    if (hasMultipleCases && !selectedCaseId) {
      return;
    }

    const caseId = selectedCaseId === 'evaluation' ? undefined : selectedCaseId;

    await startEncounter({
      variables: {
        input: {
          patientId,
          encounterClass,
          noteType,
          periodStart: new Date().toISOString(),
          caseId,
        },
      },
    });
  };

  const handleContinueExisting = () => {
    if (existingEncounter) {
      onOpenChange(false);
      router.push(`/encounters/${existingEncounter.id}`);
    }
  };

  const handleCreateCase = () => {
    onOpenChange(false);
    onCreateCase?.();
  };

  const getCaseDisplayName = (c: Case) => {
    if (c.diagnosis) {
      return `${c.caseName} - ${c.diagnosis}`;
    }
    return c.caseName;
  };

  // Determine if start button should be disabled
  const isStartDisabled = isLoading || (hasMultipleCases && !selectedCaseId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Start Visit Note</DialogTitle>
          <DialogDescription>
            Start a new visit note for {patientName}
          </DialogDescription>
        </DialogHeader>

        {/* Warning if patient has existing open encounter */}
        {existingEncounter && (
          <Alert>
            <AlertDescription>
              <strong>{patientName}</strong> already has an open visit started{' '}
              {getEncounterDuration(existingEncounter)} ago.
              <div className="mt-2 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleContinueExisting}
                >
                  Continue Existing
                </Button>
                <span className="text-xs text-muted-foreground self-center">
                  or start a new one below
                </span>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 py-4">
          {/* NO CASES: Prompt to create case or start evaluation */}
          {hasNoCases && (
            <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
              <AlertDescription>
                <p className="font-medium text-amber-800 dark:text-amber-200 mb-2">
                  No active case for this patient
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 mb-3">
                  Most visits should be linked to a case for insurance tracking. You can:
                </p>
                <div className="flex flex-col gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="justify-start"
                    onClick={handleCreateCase}
                    disabled={!onCreateCase}
                  >
                    <FolderPlus className="mr-2 h-4 w-4" />
                    Create a Case First
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="justify-start text-muted-foreground"
                    onClick={() => setSelectedCaseId('evaluation')}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Start as Evaluation (no case)
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* SINGLE CASE: Show auto-selected case (read-only) */}
          {hasSingleCase && activeCases[0] && (
            <div className="grid gap-2">
              <Label>Case</Label>
              <div className="flex items-center gap-2 p-3 border rounded-md bg-muted/50">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  Active
                </Badge>
                <span className="text-sm font-medium">
                  {getCaseDisplayName(activeCases[0])}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                This visit will be linked to the patient's active case
              </p>
            </div>
          )}

          {/* MULTIPLE CASES: Require selection */}
          {hasMultipleCases && (
            <div className="grid gap-2">
              <Label htmlFor="case">
                Select Case <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedCaseId}
                onValueChange={setSelectedCaseId}
              >
                <SelectTrigger id="case">
                  <SelectValue placeholder="Select a case..." />
                </SelectTrigger>
                <SelectContent>
                  {activeCases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {getCaseDisplayName(c)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Patient has {activeCases.length} active cases. Select which one this visit is for.
              </p>
            </div>
          )}

          {/* Visit Type - always shown unless no cases and not "evaluation" mode */}
          {(!hasNoCases || selectedCaseId === 'evaluation') && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="noteType">Note Type</Label>
                <Select
                  value={noteType}
                  onValueChange={(value) => setNoteType(value as NoteType)}
                >
                  <SelectTrigger id="noteType">
                    <SelectValue placeholder="Select note type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="initial_evaluation">Initial Evaluation</SelectItem>
                    <SelectItem value="daily_note">Daily Note</SelectItem>
                    <SelectItem value="progress_note">Progress Note</SelectItem>
                    <SelectItem value="re_evaluation">Re-Evaluation</SelectItem>
                    <SelectItem value="discharge_summary">Discharge Summary</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {noteType === 'initial_evaluation' && 'Comprehensive first-visit evaluation'}
                  {noteType === 'daily_note' && 'Standard treatment session documentation'}
                  {noteType === 'progress_note' && 'Periodic re-evaluation (e.g., every 10 visits)'}
                  {noteType === 're_evaluation' && 'Formal functional re-assessment'}
                  {noteType === 'discharge_summary' && 'Final note when closing a case'}
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="encounterClass">Visit Type</Label>
                <Select
                  value={encounterClass}
                  onValueChange={(value) => setEncounterClass(value as EncounterClass)}
                >
                  <SelectTrigger id="encounterClass">
                    <SelectValue placeholder="Select visit type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="outpatient">In-Person Visit</SelectItem>
                    <SelectItem value="telehealth">Telehealth</SelectItem>
                    <SelectItem value="homeHealth">Home Health</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {(!hasNoCases || selectedCaseId === 'evaluation') && (
            <Button onClick={handleStart} disabled={isStartDisabled}>
              {isLoading ? 'Starting...' : 'Start Visit'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
