"use client";

import { useState } from 'react';
import { useMutation } from '@apollo/client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Badge,
  Separator,
} from '@physio-ai/ui';
import { Pill, Edit, StopCircle, X, Loader2 } from 'lucide-react';
import { STOP_MEDICATION, GET_MEDICATIONS } from '../../lib/graphql/medications';
import { AddMedicationModal } from './AddMedicationModal';

interface Medication {
  id: string;
  patientId?: string;
  textDescription: string;
  rxnormCode?: string;
  rxnormDisplay?: string;
  dosageText?: string;
  doseValue?: number;
  doseUnit?: string;
  frequencyValue?: number;
  frequencyPeriod?: number;
  frequencyPeriodUnit?: string;
  route?: string;
  status: 'active' | 'stopped' | 'on_hold' | 'completed';
  effectiveStartDate?: string;
  effectiveEndDate?: string;
  recordedBy?: string;
  recordedDate?: string;
  createdAt?: string;
  updatedAt?: string;
  recordedByUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

interface MedicationDetailViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  medication: Medication;
  patientId: string;
}

export function MedicationDetailView({
  open,
  onOpenChange,
  medication,
  patientId,
}: MedicationDetailViewProps) {
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [stopMedication, { loading: stoppingMedication }] = useMutation(STOP_MEDICATION, {
    refetchQueries: [
      { query: GET_MEDICATIONS, variables: { patientId } },
    ],
  });

  const handleStopMedication = async () => {
    const today = new Date().toISOString().split('T')[0];
    try {
      await stopMedication({
        variables: {
          id: medication.id,
          input: {
            effectiveEndDate: today,
          },
        },
      });
      toast.success('Medication stopped', {
        description: `${medication.textDescription} has been marked as stopped.`,
      });
    } catch (err) {
      console.error('Error stopping medication:', err);
      toast.error('Failed to stop medication', {
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const getStatusBadge = (status: Medication['status']) => {
    const variants = {
      active: { className: 'bg-green-100 text-green-800', label: 'Active' },
      stopped: { className: 'bg-gray-100 text-gray-800', label: 'Stopped' },
      'on_hold': { className: 'bg-yellow-100 text-yellow-800', label: 'On Hold' },
      completed: { className: 'bg-blue-100 text-blue-800', label: 'Completed' },
    };

    const variant = variants[status];
    return (
      <Badge variant="outline" className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  const formatDate = (dateString?: string): string => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString?: string): string => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pill className="h-5 w-5" />
              Medication Details
            </DialogTitle>
            <DialogDescription>
              View complete medication information and management options.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Header with Status */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">{medication.textDescription}</h3>
                {medication.rxnormDisplay && (
                  <p className="text-sm text-muted-foreground">{medication.rxnormDisplay}</p>
                )}
              </div>
              {getStatusBadge(medication.status)}
            </div>

            <Separator />

            {/* Medication Coding */}
            {medication.rxnormCode && (
              <>
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Standardized Coding</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">RxNorm Code</p>
                      <p className="font-mono">{medication.rxnormCode}</p>
                    </div>
                    {medication.rxnormDisplay && (
                      <div>
                        <p className="text-muted-foreground">RxNorm Display</p>
                        <p>{medication.rxnormDisplay}</p>
                      </div>
                    )}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Dosage Information */}
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Dosage Information</h4>

              {medication.dosageText && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <p className="text-sm">{medication.dosageText}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                {medication.doseValue && medication.doseUnit && (
                  <div>
                    <p className="text-muted-foreground">Dose</p>
                    <p>
                      {medication.doseValue} {medication.doseUnit}
                    </p>
                  </div>
                )}

                {medication.frequencyValue &&
                  medication.frequencyPeriod &&
                  medication.frequencyPeriodUnit && (
                    <div>
                      <p className="text-muted-foreground">Frequency</p>
                      <p>
                        {medication.frequencyValue}x every {medication.frequencyPeriod}{' '}
                        {medication.frequencyPeriodUnit}
                      </p>
                    </div>
                  )}

                {medication.route && (
                  <div>
                    <p className="text-muted-foreground">Route</p>
                    <p className="capitalize">{medication.route}</p>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Effective Dates */}
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Effective Dates</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Start Date</p>
                  <p>{formatDate(medication.effectiveStartDate)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">End Date</p>
                  <p>
                    {medication.effectiveEndDate ? formatDate(medication.effectiveEndDate) : 'Ongoing'}
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Metadata */}
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Record Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Recorded By</p>
                  <p>{medication.recordedByUser ? `${medication.recordedByUser.firstName} ${medication.recordedByUser.lastName}` : 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Recorded Date</p>
                  <p>{formatDateTime(medication.recordedDate)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Created</p>
                  <p>{formatDateTime(medication.createdAt)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Last Updated</p>
                  <p>{formatDateTime(medication.updatedAt)}</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between gap-3 pt-4 border-t">
              <div className="flex gap-2">
                {medication.status === 'active' && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleStopMedication}
                    disabled={stoppingMedication}
                  >
                    {stoppingMedication ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <StopCircle className="h-4 w-4 mr-2" />
                    )}
                    Stop Medication
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                  <X className="h-4 w-4 mr-2" />
                  Close
                </Button>
                {/* Note: Edit functionality not fully implemented in this version */}
                {/* <Button size="sm" onClick={() => setEditModalOpen(true)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button> */}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Modal - For future implementation */}
      {/* {editModalOpen && medication && (
        <AddMedicationModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          patientId={medication.patientId}
          patientName={medication.patient ? `${medication.patient.firstName} ${medication.patient.lastName}` : ''}
          medicationToEdit={medication}
        />
      )} */}
    </>
  );
}
