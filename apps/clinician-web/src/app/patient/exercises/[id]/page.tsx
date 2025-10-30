"use client";

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@apollo/client';
import { MainLayout } from '../../../../components/layout/MainLayout';
import { ProtectedRoute } from '../../../../components/auth/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Input } from '@physio-ai/ui';
import { Textarea } from '@physio-ai/ui';
import { Label } from '@physio-ai/ui';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@physio-ai/ui';
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Calendar,
  Clock,
  AlertCircle,
  Edit,
  Plus,
  Save
} from 'lucide-react';
import { GET_MY_EXERCISE_PRESCRIPTIONS, LOG_EXERCISE_SESSION_MUTATION, UPDATE_EXERCISE_SESSION_MUTATION } from '../../../../lib/graphql-queries';

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ExerciseLoggingPage() {
  const params = useParams();
  const router = useRouter();
  const prescribedExerciseId = params.id as string;
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  const { data, loading, error, refetch } = useQuery(GET_MY_EXERCISE_PRESCRIPTIONS);

  // Find the prescribed exercise across all prescriptions
  const prescribedExercise = data?.myExercisePrescriptions
    .find((p: any) => p.prescribedExercises.some((pe: any) => pe.id === prescribedExerciseId))
    ?.prescribedExercises.find((pe: any) => pe.id === prescribedExerciseId);

  const [logSession, { loading: logging }] = useMutation(LOG_EXERCISE_SESSION_MUTATION, {
    onCompleted: () => {
      setLogDialogOpen(false);
      resetForm();
      refetch();
    },
  });

  const [updateSession, { loading: updating }] = useMutation(UPDATE_EXERCISE_SESSION_MUTATION, {
    onCompleted: () => {
      setEditingSessionId(null);
      resetForm();
      refetch();
    },
  });

  const [formData, setFormData] = useState({
    sessionDate: new Date().toISOString().split('T')[0],
    completed: true,
    setsCompleted: '',
    repsCompleted: '',
    durationCompletedSeconds: '',
    painLevel: '',
    perceivedExertion: '',
    notes: '',
  });

  const resetForm = () => {
    setFormData({
      sessionDate: new Date().toISOString().split('T')[0],
      completed: true,
      setsCompleted: '',
      repsCompleted: '',
      durationCompletedSeconds: '',
      painLevel: '',
      perceivedExertion: '',
      notes: '',
    });
  };

  const handleLogSession = async () => {
    if (!prescribedExercise) return;

    const prescription = data?.myExercisePrescriptions.find((p: any) =>
      p.prescribedExercises.some((pe: any) => pe.id === prescribedExerciseId)
    );

    try {
      await logSession({
        variables: {
          input: {
            prescribedExerciseId: prescribedExerciseId,
            sessionDate: formData.sessionDate,
            completed: formData.completed,
            setsCompleted: formData.setsCompleted ? parseInt(formData.setsCompleted) : undefined,
            repsCompleted: formData.repsCompleted ? parseInt(formData.repsCompleted) : undefined,
            durationCompletedSeconds: formData.durationCompletedSeconds
              ? parseInt(formData.durationCompletedSeconds) * 60
              : undefined,
            painLevel: formData.painLevel ? parseInt(formData.painLevel) : undefined,
            perceivedExertion: formData.perceivedExertion ? parseInt(formData.perceivedExertion) : undefined,
            notes: formData.notes || undefined,
          },
        },
      });
    } catch (err) {
      console.error('Error logging session:', err);
    }
  };

  const handleEditSession = (session: any) => {
    setEditingSessionId(session.id);
    setFormData({
      sessionDate: new Date(session.sessionDate).toISOString().split('T')[0],
      completed: session.completed,
      setsCompleted: session.setsCompleted?.toString() || '',
      repsCompleted: session.repsCompleted?.toString() || '',
      durationCompletedSeconds: session.durationCompletedSeconds
        ? Math.round(session.durationCompletedSeconds / 60).toString()
        : '',
      painLevel: session.painLevel?.toString() || '',
      perceivedExertion: session.perceivedExertion?.toString() || '',
      notes: session.notes || '',
    });
    setLogDialogOpen(true);
  };

  const handleUpdateSession = async () => {
    if (!editingSessionId) return;

    try {
      await updateSession({
        variables: {
          id: editingSessionId,
          input: {
            completed: formData.completed,
            setsCompleted: formData.setsCompleted ? parseInt(formData.setsCompleted) : undefined,
            repsCompleted: formData.repsCompleted ? parseInt(formData.repsCompleted) : undefined,
            durationCompletedSeconds: formData.durationCompletedSeconds
              ? parseInt(formData.durationCompletedSeconds) * 60
              : undefined,
            painLevel: formData.painLevel ? parseInt(formData.painLevel) : undefined,
            perceivedExertion: formData.perceivedExertion ? parseInt(formData.perceivedExertion) : undefined,
            notes: formData.notes || undefined,
          },
        },
      });
    } catch (err) {
      console.error('Error updating session:', err);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute requiredRole="PATIENT">
        <MainLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error || !prescribedExercise) {
    return (
      <ProtectedRoute requiredRole="PATIENT">
        <MainLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  Exercise Not Found
                </CardTitle>
                <CardDescription>
                  {error?.message || 'The exercise you are looking for does not exist or you do not have access to it.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push('/patient/dashboard')}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </CardContent>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const exerciseName = prescribedExercise.exercise?.name || prescribedExercise.customExerciseName;
  const exerciseInstructions = prescribedExercise.exercise?.instructions || prescribedExercise.customExerciseInstructions || [];
  const sessions = prescribedExercise.sessions || [];
  const sortedSessions = [...sessions].sort((a: any, b: any) =>
    new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime()
  );

  return (
    <ProtectedRoute requiredRole="PATIENT">
      <MainLayout>
        <div className="space-y-6 p-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push('/patient/dashboard')}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{exerciseName}</h1>
              <p className="text-muted-foreground mt-1">
                Log your exercise sessions and track your progress
              </p>
            </div>
          </div>

          {/* Exercise Details */}
          <Card>
            <CardHeader>
              <CardTitle>Exercise Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Prescription:</span>
                  <span className="text-sm font-medium">
                    {prescribedExercise.reps
                      ? `${prescribedExercise.sets} sets × ${prescribedExercise.reps} reps`
                      : `${prescribedExercise.sets} sets × ${Math.round((prescribedExercise.durationSeconds || 0) / 60)} min`
                    }
                  </span>
                </div>
                {prescribedExercise.restSeconds && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Rest:</span>
                    <span className="text-sm font-medium">{prescribedExercise.restSeconds}s</span>
                  </div>
                )}
                {prescribedExercise.intensity && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Intensity:</span>
                    <span className="text-sm font-medium capitalize">{prescribedExercise.intensity}</span>
                  </div>
                )}
              </div>

              {prescribedExercise.clinicianNotes && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-sm font-medium text-blue-900 mb-1">Notes from your clinician:</p>
                  <p className="text-sm text-blue-800">{prescribedExercise.clinicianNotes}</p>
                </div>
              )}

              {exerciseInstructions.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">Instructions:</h3>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                    {exerciseInstructions.map((instruction: string, idx: number) => (
                      <li key={idx}>{instruction}</li>
                    ))}
                  </ol>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Log Session Button */}
          <div className="flex justify-end">
            <Button onClick={() => { resetForm(); setEditingSessionId(null); setLogDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Log Exercise Session
            </Button>
          </div>

          {/* Sessions History */}
          <Card>
            <CardHeader>
              <CardTitle>Session History</CardTitle>
              <CardDescription>Your logged exercise sessions for this exercise</CardDescription>
            </CardHeader>
            <CardContent>
              {sortedSessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No sessions logged yet. Click "Log Exercise Session" to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sortedSessions.map((session: any) => (
                    <div
                      key={session.id}
                      className="flex items-start justify-between p-4 border rounded-md hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{formatDate(session.sessionDate)}</span>
                          {session.completed && (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm ml-7">
                          {session.setsCompleted && (
                            <div>
                              <span className="text-muted-foreground">Sets: </span>
                              <span className="font-medium">{session.setsCompleted}</span>
                            </div>
                          )}
                          {session.repsCompleted && (
                            <div>
                              <span className="text-muted-foreground">Reps: </span>
                              <span className="font-medium">{session.repsCompleted}</span>
                            </div>
                          )}
                          {session.durationCompletedSeconds && (
                            <div>
                              <span className="text-muted-foreground">Duration: </span>
                              <span className="font-medium">{Math.round(session.durationCompletedSeconds / 60)} min</span>
                            </div>
                          )}
                          {session.painLevel && (
                            <div>
                              <span className="text-muted-foreground">Pain Level: </span>
                              <span className="font-medium">{session.painLevel}/10</span>
                            </div>
                          )}
                          {session.perceivedExertion && (
                            <div>
                              <span className="text-muted-foreground">Exertion: </span>
                              <span className="font-medium">{session.perceivedExertion} (Borg RPE)</span>
                            </div>
                          )}
                        </div>
                        {session.notes && (
                          <p className="text-sm text-muted-foreground ml-7">{session.notes}</p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditSession(session)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Log/Edit Dialog */}
          <Dialog open={logDialogOpen} onOpenChange={setLogDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingSessionId ? 'Edit Exercise Session' : 'Log Exercise Session'}
                </DialogTitle>
                <DialogDescription>
                  Record the details of your exercise session
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label htmlFor="sessionDate">Date</Label>
                  <Input
                    id="sessionDate"
                    type="date"
                    value={formData.sessionDate}
                    onChange={(e) => setFormData({ ...formData, sessionDate: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="completed"
                    checked={formData.completed}
                    onChange={(e) => setFormData({ ...formData, completed: e.target.checked })}
                    className="rounded"
                  />
                  <Label htmlFor="completed">I completed this exercise session</Label>
                </div>

                {prescribedExercise.reps ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="setsCompleted">Sets Completed</Label>
                      <Input
                        id="setsCompleted"
                        type="number"
                        min="0"
                        max={prescribedExercise.sets}
                        value={formData.setsCompleted}
                        onChange={(e) => setFormData({ ...formData, setsCompleted: e.target.value })}
                        placeholder={`Out of ${prescribedExercise.sets}`}
                      />
                    </div>
                    <div>
                      <Label htmlFor="repsCompleted">Reps Completed</Label>
                      <Input
                        id="repsCompleted"
                        type="number"
                        min="0"
                        value={formData.repsCompleted}
                        onChange={(e) => setFormData({ ...formData, repsCompleted: e.target.value })}
                        placeholder={`Per set`}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="durationCompletedSeconds">Duration (minutes)</Label>
                    <Input
                      id="durationCompletedSeconds"
                      type="number"
                      min="0"
                      value={formData.durationCompletedSeconds}
                      onChange={(e) => setFormData({ ...formData, durationCompletedSeconds: e.target.value })}
                      placeholder={`Prescribed: ${Math.round((prescribedExercise.durationSeconds || 0) / 60)} min`}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="painLevel">Pain Level (1-10, optional)</Label>
                    <Input
                      id="painLevel"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.painLevel}
                      onChange={(e) => setFormData({ ...formData, painLevel: e.target.value })}
                      placeholder="Optional"
                    />
                  </div>
                  <div>
                    <Label htmlFor="perceivedExertion">Perceived Exertion (6-20, optional)</Label>
                    <Input
                      id="perceivedExertion"
                      type="number"
                      min="6"
                      max="20"
                      value={formData.perceivedExertion}
                      onChange={(e) => setFormData({ ...formData, perceivedExertion: e.target.value })}
                      placeholder="Borg RPE scale"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="How did you feel? Any challenges or improvements?"
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => { setLogDialogOpen(false); resetForm(); setEditingSessionId(null); }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={editingSessionId ? handleUpdateSession : handleLogSession}
                    disabled={logging || updating}
                  >
                    {(logging || updating) ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    {editingSessionId ? 'Update Session' : 'Log Session'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}

