"use client";

/**
 * CreateExercisePrescriptionModal Component
 *
 * Two-step modal for creating exercise prescriptions with Zod validation.
 * Step 1: Program details (Zod-validated)
 * Step 2: Add exercises from library or create custom exercises
 */

import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  CreateExercisePrescriptionSchema,
  formatDateToISO,
  parseISODate,
} from '@physio-ai/utils';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Alert,
  Textarea,
  DatePicker,
} from '@physio-ai/ui';
import { Loader2, X, Search, Activity, Sparkles, Plus, AlertCircle, ClipboardList } from 'lucide-react';
import {
  CREATE_EXERCISE_PRESCRIPTION_MUTATION,
  ADD_PRESCRIBED_EXERCISE_MUTATION,
  GET_EXERCISES,
  GET_PATIENT_DETAIL
} from '../../lib/graphql-queries';

// Local type for prescribed exercises (before submission)
interface LocalPrescribedExercise {
  exerciseId?: string;
  customExerciseName?: string;
  sets: number;
  reps: number;
  durationSeconds: number;
  restSeconds: number;
  intensity: 'LOW' | 'MODERATE' | 'HIGH';
  clinicianNotes: string;
  orderIndex: number;
}

// Schema for step 1 - Program details (without patientId which is passed separately)
const ProgramDetailsSchema = CreateExercisePrescriptionSchema.omit({ patientId: true });
type ProgramDetailsInput = z.infer<typeof ProgramDetailsSchema>;

interface CreateExercisePrescriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  caseId?: string;
}

export function CreateExercisePrescriptionModal({
  open,
  onOpenChange,
  patientId,
  caseId
}: CreateExercisePrescriptionModalProps) {
  const [step, setStep] = useState<'program' | 'exercises'>('program');
  const [searchTerm, setSearchTerm] = useState('');
  const [prescribedExercises, setPrescribedExercises] = useState<LocalPrescribedExercise[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // React Hook Form for program details
  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    getValues,
    formState: { errors },
  } = useForm<ProgramDetailsInput>({
    resolver: zodResolver(ProgramDetailsSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      prescriptionName: '',
      caseId: caseId || undefined,
      startDate: new Date().toISOString().split('T')[0],
      endDate: undefined,
      frequencyPerWeek: 5,
      notes: '',
    },
  });

  // Watch for required fields
  const prescriptionName = watch('prescriptionName');
  const startDate = watch('startDate');
  const selectedCaseId = watch('caseId');

  // Get patient data to show active cases
  const { data: patientData } = useQuery(GET_PATIENT_DETAIL, {
    variables: { id: patientId },
  });

  const patient = patientData?.patient;
  const activeCases = patient?.activeCases || [];

  // Query exercises from library
  const { data: exercisesData, loading: exercisesLoading } = useQuery(GET_EXERCISES);

  const exercises = exercisesData?.exercises || [];
  const filteredExercises = exercises.filter((exercise: any) =>
    exercise.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [createPrescription] = useMutation(CREATE_EXERCISE_PRESCRIPTION_MUTATION);
  const [addPrescribedExercise] = useMutation(ADD_PRESCRIBED_EXERCISE_MUTATION);

  // Auto-generate program name based on case or generate a descriptive one
  const generateProgramName = () => {
    const selectedCase = activeCases.find((c: any) => c.id === selectedCaseId);
    const currentStartDate = getValues('startDate');
    const frequencyPerWeek = getValues('frequencyPerWeek');

    if (selectedCase) {
      const today = new Date();
      const start = new Date(currentStartDate);
      const weekNumber = Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 7)) || 1;
      return `${selectedCase.diagnosis} Rehab - Week ${weekNumber}`;
    }

    // Generic name based on frequency
    const freqText = frequencyPerWeek === 1 ? 'Daily' : `${frequencyPerWeek}x per week`;
    return `Exercise Program - ${freqText}`;
  };

  const handleProgramSubmit = () => {
    // Move to exercises step
    setStep('exercises');
  };

  const handleFinalSubmit = async () => {
    if (prescribedExercises.length === 0) {
      toast.error('Please add at least one exercise to the prescription.');
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const formData = getValues();

      // Step 1: Create the prescription (program)
      const prescriptionInput = {
        patientId,
        caseId: formData.caseId || null,
        prescriptionName: formData.prescriptionName,
        frequencyPerWeek: formData.frequencyPerWeek,
        startDate: formData.startDate,
        endDate: formData.endDate || null,
        notes: formData.notes || null,
      };

      const prescriptionResult = await createPrescription({
        variables: { input: prescriptionInput }
      });
      const prescriptionId = prescriptionResult.data?.createExercisePrescription?.id;

      if (!prescriptionId) {
        throw new Error('Failed to create prescription');
      }

      // Step 2: Add all prescribed exercises
      for (const exercise of prescribedExercises) {
        const exerciseInput = {
          prescriptionId,
          exerciseId: exercise.exerciseId || null,
          customExerciseName: exercise.customExerciseName || null,
          customExerciseDescription: null,
          customExerciseInstructions: null,
          sets: exercise.sets,
          reps: exercise.reps,
          durationSeconds: exercise.durationSeconds,
          restSeconds: exercise.restSeconds,
          intensity: exercise.intensity,
          clinicianNotes: exercise.clinicianNotes || null,
          progressionNotes: null,
          orderIndex: exercise.orderIndex,
        };

        await addPrescribedExercise({
          variables: { input: exerciseInput }
        });
      }

      toast.success('Exercise prescription created', {
        description: `${formData.prescriptionName} with ${prescribedExercises.length} exercise${prescribedExercises.length > 1 ? 's' : ''}`,
      });

      // Reset form and close modal
      handleClose();

      // Refetch patient data to show new prescription
      window.location.reload();
    } catch (err: any) {
      console.error('Error creating prescription:', err);
      setServerError(err.message || 'Failed to create prescription');
      toast.error('Failed to create prescription', {
        description: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    setPrescribedExercises([]);
    setStep('program');
    setSearchTerm('');
    setServerError(null);
    onOpenChange(false);
  };

  const addExerciseFromLibrary = (exercise: any) => {
    const orderIndex = prescribedExercises.length;
    setPrescribedExercises(prev => [
      ...prev,
      {
        exerciseId: exercise.id,
        sets: 3,
        reps: 10,
        durationSeconds: 0,
        restSeconds: 60,
        intensity: 'MODERATE',
        clinicianNotes: '',
        orderIndex,
      },
    ]);
    setSearchTerm('');
  };

  const addCustomExercise = () => {
    const orderIndex = prescribedExercises.length;
    setPrescribedExercises(prev => [
      ...prev,
      {
        customExerciseName: '',
        sets: 3,
        reps: 10,
        durationSeconds: 30,
        restSeconds: 60,
        intensity: 'MODERATE',
        clinicianNotes: '',
        orderIndex,
      },
    ]);
  };

  const removeExercise = (index: number) => {
    setPrescribedExercises(prev =>
      prev.filter((_, i) => i !== index).map((ex, i) => ({ ...ex, orderIndex: i }))
    );
  };

  const updateExercise = (index: number, updates: Partial<LocalPrescribedExercise>) => {
    setPrescribedExercises(prev =>
      prev.map((item, i) => (i === index ? { ...item, ...updates } : item))
    );
  };

  const requiredFieldsFilled = Boolean(prescriptionName?.trim() && startDate?.trim());

  return (
    <Dialog open={open} onOpenChange={(newOpen) => !newOpen && handleClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Create Exercise Prescription
          </DialogTitle>
          <DialogDescription>
            Create a comprehensive exercise program for this patient. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-2 px-3 py-1 rounded ${step === 'program' ? 'bg-blue-100' : 'bg-gray-100'}`}>
            <div className={`w-2 h-2 rounded-full ${step === 'program' ? 'bg-blue-600' : 'bg-gray-400'}`} />
            <span className="text-sm font-medium">Program Details</span>
          </div>
          <div className="w-8 h-px bg-gray-300" />
          <div className={`flex items-center gap-2 px-3 py-1 rounded ${step === 'exercises' ? 'bg-blue-100' : 'bg-gray-100'}`}>
            <div className={`w-2 h-2 rounded-full ${step === 'exercises' ? 'bg-blue-600' : 'bg-gray-400'}`} />
            <span className="text-sm font-medium">Exercises</span>
          </div>
        </div>

        {/* Server Error */}
        {serverError && (
          <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium">Error creating prescription</p>
              <p>{serverError}</p>
            </div>
          </div>
        )}

        {/* Program Details Step */}
        {step === 'program' && (
          <form onSubmit={handleSubmit(handleProgramSubmit)} className="space-y-4">
            {/* Case Selection */}
            {activeCases.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="caseId">Link to Case (Optional)</Label>
                <Controller
                  name="caseId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || 'none'}
                      onValueChange={(value) => field.onChange(value === 'none' ? undefined : value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a case or leave blank" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None (No case linked)</SelectItem>
                        {activeCases.map((caseItem: any) => (
                          <SelectItem key={caseItem.id} value={caseItem.id}>
                            {caseItem.diagnosis} ({caseItem.caseNumber || 'No number'})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="prescriptionName">
                  Program Name <span className="text-destructive">*</span>
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const name = generateProgramName();
                    reset({ ...getValues(), prescriptionName: name });
                  }}
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  Auto-Generate
                </Button>
              </div>
              <Input
                id="prescriptionName"
                placeholder="e.g., Post-Surgery Knee Rehab - Week 1"
                {...register('prescriptionName')}
                aria-invalid={errors.prescriptionName ? 'true' : 'false'}
              />
              {errors.prescriptionName && (
                <p className="text-sm text-destructive">{errors.prescriptionName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="frequencyPerWeek">
                  Frequency (per week) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="frequencyPerWeek"
                  type="number"
                  min="1"
                  max="21"
                  {...register('frequencyPerWeek', { valueAsNumber: true })}
                  aria-invalid={errors.frequencyPerWeek ? 'true' : 'false'}
                />
                {errors.frequencyPerWeek && (
                  <p className="text-sm text-destructive">{errors.frequencyPerWeek.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">
                  Start Date <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="startDate"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      id="startDate"
                      value={parseISODate(field.value)}
                      onChange={(date) => {
                        field.onChange(date ? formatDateToISO(date) : '');
                      }}
                      placeholder="Select start date"
                      aria-invalid={errors.startDate ? 'true' : 'false'}
                    />
                  )}
                />
                {errors.startDate && (
                  <p className="text-sm text-destructive">{errors.startDate.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">End Date (Optional)</Label>
              <Controller
                name="endDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    id="endDate"
                    value={parseISODate(field.value)}
                    onChange={(date) => {
                      field.onChange(date ? formatDateToISO(date) : '');
                    }}
                    placeholder="Select end date"
                    aria-invalid={errors.endDate ? 'true' : 'false'}
                  />
                )}
              />
              {errors.endDate && (
                <p className="text-sm text-destructive">{errors.endDate.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">
                Program Instructions & Notes <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="notes"
                placeholder="General instructions for the patient about this exercise program"
                {...register('notes')}
                rows={3}
                aria-invalid={errors.notes ? 'true' : 'false'}
              />
              <p className="text-xs text-muted-foreground">
                This will be visible to the patient. Provide overall program guidance.
              </p>
              {errors.notes && (
                <p className="text-sm text-destructive">{errors.notes.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={!requiredFieldsFilled}>
              Next: Add Exercises
            </Button>
          </form>
        )}

        {/* Exercises Step */}
        {step === 'exercises' && (
          <div className="space-y-4">
            {/* Exercise Selection */}
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold">Add Exercises from Library</h4>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={addCustomExercise}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Custom Exercise
                </Button>
              </div>

              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search exercises..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {exercisesLoading ? (
                  <p className="text-center py-4 text-gray-500">Loading exercises...</p>
                ) : filteredExercises.length === 0 ? (
                  <p className="text-center py-4 text-gray-500">No exercises found</p>
                ) : (
                  filteredExercises.map((exercise: any) => (
                    <Card
                      key={exercise.id}
                      className="cursor-pointer hover:bg-blue-50"
                      onClick={() => addExerciseFromLibrary(exercise)}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h5 className="font-medium">{exercise.name}</h5>
                            <p className="text-sm text-gray-500">{exercise.bodyPart}</p>
                          </div>
                          <Badge>{exercise.difficultyLevel}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>

            {/* Prescribed Exercises List */}
            <div className="space-y-4">
              <h4 className="font-semibold">Prescribed Exercises ({prescribedExercises.length})</h4>

              {prescribedExercises.length === 0 && (
                <Alert>
                  <p className="text-sm text-gray-500">
                    Add exercises from the library above or create custom exercises
                  </p>
                </Alert>
              )}

              {prescribedExercises.map((item, index) => {
                const exercise = item.exerciseId ? exercises.find((e: any) => e.id === item.exerciseId) : null;
                return (
                  <Card key={index}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">
                          #{index + 1} {exercise?.name || item.customExerciseName || 'Custom Exercise'}
                        </CardTitle>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeExercise(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Custom Exercise Name */}
                      {!item.exerciseId && (
                        <div>
                          <Label className="text-xs">
                            Exercise Name <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            value={item.customExerciseName || ''}
                            onChange={(e) => updateExercise(index, { customExerciseName: e.target.value })}
                            placeholder="e.g., Wall Push-Ups"
                            className="h-9"
                          />
                        </div>
                      )}

                      {/* Sets, Reps, Duration */}
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label className="text-xs">Sets</Label>
                          <Input
                            type="number"
                            min="1"
                            value={item.sets}
                            onChange={(e) => updateExercise(index, { sets: parseInt(e.target.value) || 1 })}
                            className="h-9"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Reps (Optional)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={item.reps}
                            onChange={(e) => updateExercise(index, { reps: parseInt(e.target.value) || 0 })}
                            className="h-9"
                            placeholder="0 if using duration"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Duration (sec)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={item.durationSeconds}
                            onChange={(e) => updateExercise(index, { durationSeconds: parseInt(e.target.value) || 0 })}
                            className="h-9"
                            placeholder="0 if using reps"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">Rest (seconds)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={item.restSeconds}
                            onChange={(e) => updateExercise(index, { restSeconds: parseInt(e.target.value) || 0 })}
                            className="h-9"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Intensity</Label>
                          <Select
                            value={item.intensity}
                            onValueChange={(value) => updateExercise(index, { intensity: value as 'LOW' | 'MODERATE' | 'HIGH' })}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="LOW">Low</SelectItem>
                              <SelectItem value="MODERATE">Moderate</SelectItem>
                              <SelectItem value="HIGH">High</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs">Clinician Notes</Label>
                        <Input
                          value={item.clinicianNotes}
                          onChange={(e) => updateExercise(index, { clinicianNotes: e.target.value })}
                          placeholder="Special instructions for this exercise"
                          className="h-9"
                        />
                        <p className="text-xs text-gray-400 mt-0.5">
                          These notes will be visible to the patient
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setStep('program')}>
                Back
              </Button>
              <Button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting || prescribedExercises.length === 0}
                className="flex-1"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Activity className="mr-2 h-4 w-4" />
                    Create Prescription
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
