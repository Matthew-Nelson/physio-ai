"use client";

import { useQuery } from '@apollo/client';
import { MainLayout } from '../../../components/layout/MainLayout';
import { ProtectedRoute } from '../../../components/auth/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Target,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { GET_MY_EXERCISE_PRESCRIPTIONS } from '../../../lib/graphql-queries';
import { useRouter } from 'next/navigation';

export default function PatientDashboard() {
  const router = useRouter();
  const { data, loading, error } = useQuery(GET_MY_EXERCISE_PRESCRIPTIONS);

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

  if (error) {
    return (
      <ProtectedRoute requiredRole="PATIENT">
        <MainLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  Error Loading Exercises
                </CardTitle>
                <CardDescription>{error.message}</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const prescriptions = data?.myExercisePrescriptions || [];
  const activePrescriptions = prescriptions.filter((p: any) => p.status === 'active');

  // Calculate total exercises across all active prescriptions
  const totalExercises = activePrescriptions.reduce((acc: number, p: any) => {
    return acc + (p.prescribedExercises?.length || 0);
  }, 0);

  // Calculate total sessions logged this week
  const today = new Date();
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const sessionsThisWeek = activePrescriptions.reduce((acc: number, p: any) => {
    const sessions = p.prescribedExercises?.flatMap((pe: any) => pe.sessions || []) || [];
    return acc + sessions.filter((s: any) => {
      const sessionDate = new Date(s.sessionDate);
      return sessionDate >= weekAgo && sessionDate <= today;
    }).length;
  }, 0);

  return (
    <ProtectedRoute requiredRole="PATIENT">
      <MainLayout>
        <div className="space-y-6 p-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Exercise Program</h1>
            <p className="text-muted-foreground mt-2">
              View your active exercise prescriptions and track your progress
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Programs</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activePrescriptions.length}</div>
                <p className="text-xs text-muted-foreground">
                  {totalExercises} total exercises
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Sessions This Week</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{sessionsThisWeek}</div>
                <p className="text-xs text-muted-foreground">
                  Logged in the past 7 days
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {activePrescriptions.length > 0
                    ? Math.round((sessionsThisWeek / (activePrescriptions.length * 3)) * 100)
                    : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Based on recommended frequency
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Active Prescriptions */}
          {activePrescriptions.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Active Programs</CardTitle>
                <CardDescription>
                  You don't have any active exercise prescriptions at this time.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold tracking-tight">Active Programs</h2>
              {activePrescriptions.map((prescription: any) => (
                <Card key={prescription.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-xl">{prescription.prescriptionName}</CardTitle>
                        <CardDescription>
                          Prescribed by {prescription.clinician?.name || 'Your clinician'}
                          {prescription.case && (
                            <> • Case: {prescription.case.caseNumber}</>
                          )}
                        </CardDescription>
                      </div>
                      <Badge variant="default">Active</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Program Details */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Started:</span>
                        <span>{new Date(prescription.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                      {prescription.endDate && (
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Ends:</span>
                          <span>{new Date(prescription.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Frequency:</span>
                        <span>{prescription.frequencyPerWeek}x per week</span>
                      </div>
                    </div>

                    {prescription.notes && (
                      <div className="p-3 bg-muted rounded-md">
                        <p className="text-sm">{prescription.notes}</p>
                      </div>
                    )}

                    {/* Exercises List */}
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">Exercises ({prescription.prescribedExercises?.length || 0})</h3>
                      <div className="space-y-2">
                        {prescription.prescribedExercises?.map((exercise: any, index: number) => {
                          const exerciseName = exercise.exercise?.name || exercise.customExerciseName;
                          const sessions = exercise.sessions || [];
                          const completedToday = sessions.some((s: any) => {
                            const sessionDate = new Date(s.sessionDate);
                            return sessionDate.toDateString() === today.toDateString() && s.completed;
                          });

                          return (
                            <div
                              key={exercise.id}
                              className="flex items-center justify-between p-3 border rounded-md hover:bg-muted/50 cursor-pointer transition-colors"
                              onClick={() => router.push(`/patient/exercises/${exercise.id}`)}
                            >
                              <div className="flex items-center gap-3">
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                                  {index + 1}
                                </div>
                                <div>
                                  <div className="font-medium">{exerciseName}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {exercise.reps
                                      ? `${exercise.sets} sets × ${exercise.reps} reps`
                                      : `${exercise.sets} sets × ${Math.round((exercise.durationSeconds || 0) / 60)} min`
                                    }
                                    {exercise.intensity && ` • ${exercise.intensity}`}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {completedToday && (
                                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                                )}
                                <Button variant="ghost" size="sm">
                                  Log Session
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}

