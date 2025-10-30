"use client";

import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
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
} from '@physio-ai/ui';
import { Loader2, X, Search, Activity, Sparkles, Plus } from 'lucide-react';
import {
  CREATE_EXERCISE_PRESCRIPTION_MUTATION,
  ADD_PRESCRIBED_EXERCISE_MUTATION,
  GET_EXERCISES,
  GET_PATIENT_DETAIL
} from '../../lib/graphql-queries';

interface PrescribedExercise {
  exerciseId?: string;
  customExerciseName?: string;
  sets: number;
  reps: number;
  durationSeconds: number;
  restSeconds: number;
  intensity: string;
  clinicianNotes: string;
  orderIndex: number;
}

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
  const [programName, setProgramName] = useState('');
  const [frequencyPerWeek, setFrequencyPerWeek] = useState('5');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [prescribedExercises, setPrescribedExercises] = useState<PrescribedExercise[]>([]);

  // Get patient data to show active cases
  const { data: patientData } = useQuery(GET_PATIENT_DETAIL, {
    variables: { id: patientId },
  });

  const patient = patientData?.patient;
  const activeCases = patient?.activeCases || [];

  // Query exercises from library
  const { data: exercisesData, loading: exercisesLoading } = useQuery(GET_EXERCISES, {
    variables: { includeShared: true },
  });

  const exercises = exercisesData?.exercises || [];
  const filteredExercises = exercises.filter((exercise: any) =>
    exercise.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [createPrescription] = useMutation(CREATE_EXERCISE_PRESCRIPTION_MUTATION);
  const [addPrescribedExercise] = useMutation(ADD_PRESCRIBED_EXERCISE_MUTATION);

  const [selectedCaseId, setSelectedCaseId] = useState<string>(caseId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-generate program name based on case or generate a descriptive one
  const generateProgramName = () => {
    const selectedCase = activeCases.find((c: any) => c.id === selectedCaseId);

    if (selectedCase) {
      const today = new Date();
      const start = new Date(startDate);
      const weekNumber = Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 7));
      return `${selectedCase.diagnosis} Rehab - Week ${weekNumber || 1}`;
    }

    // Generic name based on frequency and duration
    const freqText = frequencyPerWeek === '1' ? 'Daily' : `${frequencyPerWeek}x per week`;
    const duration = endDate
      ? `${Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))} days`
      : 'Ongoing';

    return `Exercise Program - ${freqText} for ${duration}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (prescribedExercises.length === 0) {
      alert('Please add at least one exercise to the prescription.');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create the prescription (program)
      const prescriptionInput = {
        patientId,
        caseId: selectedCaseId || null,
        prescriptionName: programName,
        frequencyPerWeek: parseInt(frequencyPerWeek),
        startDate,
        endDate: endDate || null,
        notes: notes || null,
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

      // Reset form and close modal
      setProgramName('');
      setFrequencyPerWeek('5');
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate('');
      setNotes('');
      setPrescribedExercises([]);
      setStep('program');
      setSelectedCaseId(caseId || '');
      onOpenChange(false);

      // Refetch patient data to show new prescription
      window.location.reload();
    } catch (err: any) {
      console.error('Error creating prescription:', err);
      setError(err.message || 'Failed to create prescription');
    } finally {
      setLoading(false);
    }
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
        intensity: 'moderate',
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
    setPrescribedExercises(prev => prev.filter((_, i) => i !== index));
  };

  const updateExercise = (index: number, updates: Partial<PrescribedExercise>) => {
    setPrescribedExercises(prev =>
      prev.map((item, i) => (i === index ? { ...item, ...updates } : item))
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Exercise Prescription</DialogTitle>
          <DialogDescription>
            Create a comprehensive exercise program for this patient
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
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

          {/* Program Details Step */}
          {step === 'program' && (
            <div className="space-y-4">
              {/* Case Selection - Moved to top */}
              {activeCases.length > 0 && (
                <div>
                  <Label htmlFor="case">Link to Case (Optional)</Label>
                  <Select
                    value={selectedCaseId}
                    onValueChange={(value) => setSelectedCaseId(value === 'none' ? '' : value)}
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
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="programName">Program Name *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setProgramName(generateProgramName())}
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Auto-Generate
                  </Button>
                </div>
                <Input
                  id="programName"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                  placeholder="e.g., Post-Surgery Knee Rehab - Week 1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="frequencyPerWeek">Frequency (per week) *</Label>
                  <Input
                    id="frequencyPerWeek"
                    type="number"
                    min="1"
                    max="21"
                    value={frequencyPerWeek}
                    onChange={(e) => setFrequencyPerWeek(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="notes">Program Instructions & Notes *</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="General instructions for the patient about this exercise program"
                  rows={3}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  This will be visible to the patient. Provide overall program guidance.
                </p>
              </div>

              <Button type="button" onClick={() => setStep('exercises')} className="w-full">
                Next: Add Exercises
              </Button>
            </div>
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
                            <Label className="text-xs">Exercise Name *</Label>
                            <Input
                              value={item.customExerciseName || ''}
                              onChange={(e) => updateExercise(index, { customExerciseName: e.target.value })}
                              placeholder="e.g., Wall Push-Ups"
                              required
                              className="h-9"
                            />
                          </div>
                        )}

                        {/* Sets */}
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label className="text-xs">Sets</Label>
                            <Input
                              type="number"
                              min="1"
                              value={item.sets}
                              onChange={(e) => updateExercise(index, { sets: parseInt(e.target.value) || 0 })}
                              className="h-9"
                              required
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
                              onValueChange={(value) => updateExercise(index, { intensity: value })}
                            >
                              <SelectTrigger className="h-9">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="moderate">Moderate</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="max">Max</SelectItem>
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

              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep('program')}>
                  Back
                </Button>
                <Button type="submit" disabled={loading || prescribedExercises.length === 0} className="flex-1">
                  {loading ? (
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

          {error && (
            <Alert variant="destructive">
              <p>Error: {error}</p>
            </Alert>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
