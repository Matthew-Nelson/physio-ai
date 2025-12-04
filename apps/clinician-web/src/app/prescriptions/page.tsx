'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import {
  GET_EXERCISE_PRESCRIPTIONS,
  CANCEL_EXERCISE_PRESCRIPTION_MUTATION,
  COMPLETE_EXERCISE_PRESCRIPTION_MUTATION,
  DELETE_EXERCISE_PRESCRIPTION_MUTATION,
} from '@/lib/graphql-queries';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Badge,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@physio-ai/ui';
import { FileText, Calendar, Activity, User, Clipboard, X, Trash2, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';

type PrescriptionStatus = 'active' | 'completed' | 'cancelled' | 'paused';

interface Prescription {
  id: string;
  prescriptionName: string;
  startDate: string;
  endDate: string | null;
  status: PrescriptionStatus;
  frequencyPerWeek: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
  };
  clinician: {
    id: string;
    name: string;
  };
  case: {
    id: string;
    caseNumber: string | null;
    diagnosis: string;
  } | null;
  prescribedExercises: Array<{
    id: string;
    sets: number | null;
    reps: number | null;
    durationSeconds: number | null;
    restSeconds: number | null;
    intensity: string;
    orderIndex: number;
    exercise: {
      id: string;
      name: string;
      bodyPart: string;
      instructions: string[];
    } | null;
    customExerciseName: string | null;
    customExerciseDescription: string | null;
  }>;
}

const PrescriptionCard: React.FC<{ prescription: Prescription; onStatusChange: () => void }> = ({ prescription, onStatusChange }) => {
  const router = useRouter();
  const [confirmAction, setConfirmAction] = useState<'delete' | 'cancel' | 'complete' | null>(null);

  const [cancelMutation] = useMutation(CANCEL_EXERCISE_PRESCRIPTION_MUTATION);
  const [completeMutation] = useMutation(COMPLETE_EXERCISE_PRESCRIPTION_MUTATION);
  const [deleteMutation] = useMutation(DELETE_EXERCISE_PRESCRIPTION_MUTATION);

  const handleCancel = async () => {
    try {
      await cancelMutation({
        variables: { id: prescription.id },
        refetchQueries: ['GetExercisePrescriptions'],
      });
      setConfirmAction(null);
      onStatusChange();
    } catch (error) {
      console.error('Error cancelling prescription:', error);
    }
  };

  const handleComplete = async () => {
    try {
      await completeMutation({
        variables: { id: prescription.id },
        refetchQueries: ['GetExercisePrescriptions'],
      });
      setConfirmAction(null);
      onStatusChange();
    } catch (error) {
      console.error('Error completing prescription:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation({
        variables: { id: prescription.id },
        refetchQueries: ['GetExercisePrescriptions'],
      });
      setConfirmAction(null);
      onStatusChange();
    } catch (error) {
      console.error('Error deleting prescription:', error);
    }
  };

  const getStatusBadge = (status: PrescriptionStatus) => {
    const variants = {
      active: 'default',
      completed: 'secondary',
      cancelled: 'destructive',
      paused: 'outline',
    } as const;

    const colors = {
      active: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
      paused: 'bg-yellow-100 text-yellow-800',
    };

    return (
      <Badge variant={variants[status]} className={colors[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <>
      <Card className="hover:shadow-md transition-shadow relative">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <CardTitle className="text-lg">{prescription.prescriptionName}</CardTitle>
                {getStatusBadge(prescription.status)}
              </div>
              <CardDescription className="flex items-center gap-4 mt-2">
                <span className="flex items-center gap-1">
                  <User className="w-4 h-4" />
                  {prescription.patient.firstName} {prescription.patient.lastName}
                </span>
                {prescription.case && (
                  <span className="flex items-center gap-1">
                    <FileText className="w-4 h-4" />
                    {prescription.case.diagnosis}
                  </span>
                )}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/prescriptions/${prescription.id}`)}
            >
              <Eye className="mr-2 h-4 w-4" />
              View & Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4 md:gap-6 text-sm text-gray-600">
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
            {prescription.prescribedExercises.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium mb-2 flex items-center gap-1">
                  <Clipboard className="w-4 h-4" />
                  Exercises ({prescription.prescribedExercises.length})
                </p>
                <div className="space-y-1">
                  {prescription.prescribedExercises.map((exercise, idx) => (
                    <div key={exercise.id} className="text-sm text-gray-600 pl-5">
                      {idx + 1}. {exercise.exercise?.name || exercise.customExerciseName}
                      {exercise.reps && ` • ${exercise.sets} sets × ${exercise.reps} reps`}
                      {exercise.durationSeconds && ` • ${Math.floor(exercise.durationSeconds / 60)} min`}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
        <div className="px-6 pb-4 flex gap-2">
          {prescription.status === 'active' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction('complete')}
              >
                <Clipboard className="mr-2 h-4 w-4" />
                Complete
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction('cancel')}
              >
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            </>
          )}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmAction('delete')}
            className="ml-auto"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        </div>
      </Card>

      {/* Confirmation Dialogs */}
      <Dialog open={confirmAction === 'delete'} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Prescription</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this prescription? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmAction === 'cancel'} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Prescription</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this prescription?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button onClick={handleCancel}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmAction === 'complete'} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Prescription</DialogTitle>
            <DialogDescription>
              Mark this prescription as completed? Patient data and logs will be preserved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button onClick={handleComplete}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const PrescriptionsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<'all' | PrescriptionStatus>('all');

  const { data, loading, error, refetch } = useQuery<{ exercisePrescriptions: Prescription[] }>(
    GET_EXERCISE_PRESCRIPTIONS,
    {
      variables: {
        status: statusFilter === 'all' ? undefined : statusFilter,
      },
    }
  );

  const handleStatusChange = () => {
    refetch();
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Loading prescriptions...</div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-red-500">Error loading prescriptions: {error.message}</div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const prescriptions = data?.exercisePrescriptions || [];

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Exercise Prescriptions</h1>
              <p className="text-gray-600 mt-1">Manage patient exercise programs</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('all')}
              >
                All
              </Button>
              <Button
                variant={statusFilter === 'active' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('active')}
              >
                Active
              </Button>
              <Button
                variant={statusFilter === 'completed' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('completed')}
              >
                Completed
              </Button>
              <Button
                variant={statusFilter === 'cancelled' ? 'default' : 'outline'}
                onClick={() => setStatusFilter('cancelled')}
              >
                Cancelled
              </Button>
            </div>
          </div>

          {prescriptions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No prescriptions found</h3>
                <p className="text-gray-600">
                  {statusFilter === 'all'
                    ? 'No exercise prescriptions have been created yet.'
                    : `No ${statusFilter} prescriptions found.`}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {prescriptions.map((prescription) => (
                <PrescriptionCard
                  key={prescription.id}
                  prescription={prescription}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          )}
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
};

export default PrescriptionsPage;


