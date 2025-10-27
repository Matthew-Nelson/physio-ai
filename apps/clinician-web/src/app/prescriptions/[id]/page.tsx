'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import {
  GET_EXERCISE_PRESCRIPTION,
  UPDATE_EXERCISE_PRESCRIPTION_MUTATION,
  CANCEL_EXERCISE_PRESCRIPTION_MUTATION,
  COMPLETE_EXERCISE_PRESCRIPTION_MUTATION,
  DELETE_EXERCISE_PRESCRIPTION_MUTATION,
  REMOVE_PRESCRIBED_EXERCISE_MUTATION,
} from '@/lib/graphql-queries';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
  Input,
  Label,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@physio-ai/ui';
import {
  ArrowLeft,
  Edit,
  Save,
  X,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Calendar,
  Activity,
  Clipboard,
  Plus,
  Pencil,
} from 'lucide-react';

interface PrescribedExercise {
  id: string;
  sets: number | null;
  reps: number | null;
  durationSeconds: number | null;
  restSeconds: number | null;
  intensity: string;
  clinicianNotes: string | null;
  progressionNotes: string | null;
  orderIndex: number;
  exercise: {
    id: string;
    name: string;
    description: string;
    category: string;
    bodyPart: string;
    instructions: string[];
    precautions: string[];
    equipmentNeeded: string | null;
    difficultyLevel: string;
  } | null;
  customExerciseName: string | null;
  customExerciseDescription: string | null;
  customExerciseInstructions: string[];
  sessions: Array<{
    id: string;
    sessionDate: string;
    completed: boolean;
    setsCompleted: number | null;
    repsCompleted: number | null;
    durationCompletedSeconds: number | null;
    painLevel: number | null;
    perceivedExertion: number | null;
    notes: string | null;
  }>;
}

const ExerciseCard: React.FC<{
  exercise: PrescribedExercise;
  onEdit: () => void;
  onRemove: () => void;
}> = ({ exercise, onEdit, onRemove }) => {
  const exerciseName = exercise.exercise?.name || exercise.customExerciseName || 'Unknown Exercise';
  const sets = exercise.sets;
  const reps = exercise.reps;
  const duration = exercise.durationSeconds ? Math.floor(exercise.durationSeconds / 60) : null;
  const intensityColors = {
    low: 'bg-green-100 text-green-800',
    moderate: 'bg-yellow-100 text-yellow-800',
    high: 'bg-red-100 text-red-800',
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h4 className="font-semibold text-lg">{exerciseName}</h4>
            {exercise.orderIndex && (
              <Badge variant="outline" className="mt-1">
                Order: {exercise.orderIndex}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge className={intensityColors[exercise.intensity as keyof typeof intensityColors] || 'bg-gray-100 text-gray-800'}>
              {exercise.intensity}
            </Badge>
            <Button variant="ghost" size="icon" onClick={onEdit}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onRemove}>
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        </div>
        <div className="space-y-2 text-sm text-gray-600">
          {sets !== null && reps !== null && (
            <div>Sets: {sets} × Reps: {reps}</div>
          )}
          {duration !== null && (
            <div>Duration: {duration} minutes</div>
          )}
          {exercise.restSeconds !== null && (
            <div>Rest: {exercise.restSeconds} seconds</div>
          )}
          {exercise.clinicianNotes && (
            <div className="mt-2 pt-2 border-t">
              <p className="font-medium mb-1">Clinician Notes:</p>
              <p>{exercise.clinicianNotes}</p>
            </div>
          )}
          {exercise.sessions && exercise.sessions.length > 0 && (
            <div className="mt-2 pt-2 border-t">
              <p className="font-medium mb-1">Sessions Completed: {exercise.sessions.length}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const PrescriptionDetailPage: React.FC<{ params: Promise<{ id: string }> }> = ({ params }) => {
  const resolvedParams = use(params);
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddExerciseDialog, setShowAddExerciseDialog] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);

  const [updateMutation] = useMutation(UPDATE_EXERCISE_PRESCRIPTION_MUTATION);
  const [cancelMutation] = useMutation(CANCEL_EXERCISE_PRESCRIPTION_MUTATION);
  const [completeMutation] = useMutation(COMPLETE_EXERCISE_PRESCRIPTION_MUTATION);
  const [deleteMutation] = useMutation(DELETE_EXERCISE_PRESCRIPTION_MUTATION);
  const [updateExerciseMutation] = useMutation(UPDATE_PRESCRIBED_EXERCISE_MUTATION);
  const [removeExerciseMutation] = useMutation(REMOVE_PRESCRIBED_EXERCISE_MUTATION);
  const [addExerciseMutation] = useMutation(ADD_PRESCRIBED_EXERCISE_MUTATION);

  const { data, loading, error, refetch } = useQuery(GET_EXERCISE_PRESCRIPTION, {
    variables: { id: resolvedParams.id },
  });

  const prescription = data?.exercisePrescription;

  const [formData, setFormData] = useState({
    prescriptionName: '',
    endDate: '',
    frequencyPerWeek: 0,
    notes: '',
  });

  React.useEffect(() => {
    if (prescription) {
      setFormData({
        prescriptionName: prescription.prescriptionName || '',
        endDate: prescription.endDate || '',
        frequencyPerWeek: prescription.frequencyPerWeek || 0,
        notes: prescription.notes || '',
      });
    }
  }, [prescription]);

  const handleUpdate = async () => {
    try {
      await updateMutation({
        variables: {
          id: resolvedParams.id,
          input: {
            prescriptionName: formData.prescriptionName || undefined,
            endDate: formData.endDate || undefined,
            frequencyPerWeek: formData.frequencyPerWeek || undefined,
            notes: formData.notes || undefined,
          },
        },
      });
      setIsEditing(false);
      refetch();
    } catch (error) {
      console.error('Error updating prescription:', error);
    }
  };

  const handleCancel = async () => {
    try {
      await cancelMutation({
        variables: { id: resolvedParams.id },
      });
      setShowCancelDialog(false);
      router.push('/prescriptions');
    } catch (error) {
      console.error('Error cancelling prescription:', error);
    }
  };

  const handleComplete = async () => {
    try {
      await completeMutation({
        variables: { id: resolvedParams.id },
      });
      setShowCompleteDialog(false);
      router.push('/prescriptions');
    } catch (error) {
      console.error('Error completing prescription:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation({
        variables: { id: resolvedParams.id },
      });
      setShowDeleteDialog(false);
      router.push('/prescriptions');
    } catch (error) {
      console.error('Error deleting prescription:', error);
    }
  };

  const handleRemoveExercise = async (exerciseId: string) => {
    try {
      await removeExerciseMutation({
        variables: { id: exerciseId },
      });
      refetch();
    } catch (error) {
      console.error('Error removing exercise:', error);
    }
  };

  const handleEditExercise = (exerciseId: string) => {
    setEditingExerciseId(exerciseId);
    setShowAddExerciseDialog(true);
  };

  const handleAddExercise = () => {
    setEditingExerciseId(null);
    setShowAddExerciseDialog(true);
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Loading prescription details...</div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error || !prescription) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-red-500">Error loading prescription: {error?.message}</div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      active: { class: 'bg-green-100 text-green-800', icon: CheckCircle },
      completed: { class: 'bg-blue-100 text-blue-800', icon: Clock },
      cancelled: { class: 'bg-red-100 text-red-800', icon: XCircle },
      paused: { class: 'bg-yellow-100 text-yellow-800', icon: Clock },
    } as const;

    const config = variants[status as keyof typeof variants] || variants.active;
    const Icon = config.icon;

    return (
      <Badge className={config.class}>
        <Icon className="w-3 h-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container mx-auto px-4 py-8">
          <Button
            variant="ghost"
            onClick={() => router.push('/prescriptions')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Prescriptions
          </Button>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Header Card */}
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {isEditing ? (
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="prescriptionName">Prescription Name</Label>
                            <Input
                              id="prescriptionName"
                              value={formData.prescriptionName}
                              onChange={(e) =>
                                setFormData({ ...formData, prescriptionName: e.target.value })
                              }
                              className="mt-1"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="endDate">End Date</Label>
                              <Input
                                id="endDate"
                                type="date"
                                value={formData.endDate}
                                onChange={(e) =>
                                  setFormData({ ...formData, endDate: e.target.value })
                                }
                                className="mt-1"
                              />
                            </div>
                            <div>
                              <Label htmlFor="frequencyPerWeek">Frequency (per week)</Label>
                              <Input
                                id="frequencyPerWeek"
                                type="number"
                                value={formData.frequencyPerWeek}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    frequencyPerWeek: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="mt-1"
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                              id="notes"
                              value={formData.notes}
                              onChange={(e) =>
                                setFormData({ ...formData, notes: e.target.value })
                              }
                              className="mt-1"
                              rows={4}
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button onClick={handleUpdate}>
                              <Save className="mr-2 h-4 w-4" />
                              Save Changes
                            </Button>
                            <Button variant="outline" onClick={() => setIsEditing(false)}>
                              <X className="mr-2 h-4 w-4" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-3 mb-3">
                            <CardTitle className="text-2xl">{prescription.prescriptionName}</CardTitle>
                            {getStatusBadge(prescription.status)}
                          </div>
                          <div className="flex items-center gap-6 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              Start: {formatDate(prescription.startDate)}
                            </span>
                            {prescription.endDate && (
                              <span className="flex items-center gap-1">
                                End: {formatDate(prescription.endDate)}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Activity className="w-4 h-4" />
                              {prescription.frequencyPerWeek}x/week
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                    {!isEditing && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setIsEditing(true)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                {prescription.notes && !isEditing && (
                  <CardContent>
                    <p className="text-sm text-gray-600">{prescription.notes}</p>
                  </CardContent>
                )}
              </Card>

              {/* Exercises Card */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Clipboard className="w-5 h-5" />
                      Exercises ({prescription.prescribedExercises?.length || 0})
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAddExercise}
                      title="Add new exercises from patient detail page"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Exercise
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {prescription.prescribedExercises?.map((exercise) => (
                      <ExerciseCard
                        key={exercise.id}
                        exercise={exercise}
                        onEdit={() => handleEditExercise(exercise.id)}
                        onRemove={() => {
                          if (confirm('Are you sure you want to remove this exercise?')) {
                            handleRemoveExercise(exercise.id);
                          }
                        }}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Patient Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Patient Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">
                        {prescription.patient.firstName} {prescription.patient.lastName}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {prescription.status === 'active' && (
                    <>
                      <Button
                        variant="default"
                        className="w-full"
                        onClick={() => setShowCompleteDialog(true)}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Mark Complete
                      </Button>
                      <Button
                        variant="destructive"
                        className="w-full"
                        onClick={() => setShowCancelDialog(true)}
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Cancel Prescription
                      </Button>
                    </>
                  )}
                  <Button
                    variant="destructive"
                    className="w-full"
                    onClick={() => setShowDeleteDialog(true)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Delete Dialog */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Prescription</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this prescription? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Cancel Dialog */}
        <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel Prescription</DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel this prescription?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCancel}>Confirm</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Complete Dialog */}
        <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Complete Prescription</DialogTitle>
              <DialogDescription>
                Mark this prescription as completed? Patient data and logs will be preserved.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCompleteDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleComplete}>Confirm</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add/Edit Exercise Dialog - Simplified for MVP */}
        <Dialog open={showAddExerciseDialog} onOpenChange={setShowAddExerciseDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingExerciseId ? 'Edit Exercise' : 'Add Exercise'}
              </DialogTitle>
              <DialogDescription>
                Search for an exercise from the library or create a custom exercise.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-gray-600 mb-4">
                Note: In MVP, please go back to the "Prescribe Exercise" button on the patient detail page to add new exercises or edit exercise parameters.
                This functionality will be expanded in future versions.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddExerciseDialog(false);
                  router.push(`/patients/${prescription.patient.id}`);
                }}
              >
                Go to Patient Detail
              </Button>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddExerciseDialog(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </MainLayout>
    </ProtectedRoute>
  );
};

export default PrescriptionDetailPage;


