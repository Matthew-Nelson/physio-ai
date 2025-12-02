"use client";

import { useMutation } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  CreateMedicationSchema,
  type CreateMedicationInput,
  formatDateToISO,
  parseISODate,
} from '@physio-ai/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Input,
  Label,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  DatePicker,
} from '@physio-ai/ui';
import { Loader2, Pill, AlertCircle } from 'lucide-react';
import { CREATE_MEDICATION, GET_MEDICATIONS } from '../../lib/graphql/medications';

interface AddMedicationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  patientName: string;
  medicationToEdit?: {
    id: string;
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
    status?: string;
    effectiveStartDate?: string;
  };
}

export function AddMedicationModal({
  open,
  onOpenChange,
  patientId,
  patientName,
  medicationToEdit,
}: AddMedicationModalProps) {
  const isEditMode = !!medicationToEdit;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateMedicationInput>({
    resolver: zodResolver(CreateMedicationSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      patientId,
      textDescription: medicationToEdit?.textDescription || '',
      rxnormCode: medicationToEdit?.rxnormCode || undefined,
      rxnormDisplay: medicationToEdit?.rxnormDisplay || undefined,
      dosageText: medicationToEdit?.dosageText || undefined,
      doseValue: medicationToEdit?.doseValue || undefined,
      doseUnit: medicationToEdit?.doseUnit || undefined,
      frequencyValue: medicationToEdit?.frequencyValue || undefined,
      frequencyPeriod: medicationToEdit?.frequencyPeriod || undefined,
      frequencyPeriodUnit: medicationToEdit?.frequencyPeriodUnit || undefined,
      route: medicationToEdit?.route || undefined,
      status: (medicationToEdit?.status as 'active' | 'completed' | 'stopped' | 'on_hold') || 'active',
      effectiveStartDate: medicationToEdit?.effectiveStartDate || new Date().toISOString().split('T')[0],
    },
  });

  const [createMedication, { error: serverError }] = useMutation(CREATE_MEDICATION, {
    refetchQueries: [{ query: GET_MEDICATIONS, variables: { patientId } }],
    onCompleted: (data) => {
      const medicationName = data?.createMedication?.textDescription || 'Medication';
      toast.success('Medication added', {
        description: medicationName,
      });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to add medication', {
        description: error.message,
      });
    },
  });

  const onSubmit = async (data: CreateMedicationInput) => {
    try {
      await createMedication({
        variables: {
          input: {
            ...data,
            patientId, // Ensure patientId is included
            // Clean up empty strings to undefined for optional fields
            rxnormCode: data.rxnormCode || undefined,
            rxnormDisplay: data.rxnormDisplay || undefined,
            dosageText: data.dosageText || undefined,
            doseValue: data.doseValue || undefined,
            doseUnit: data.doseUnit || undefined,
            frequencyValue: data.frequencyValue || undefined,
            frequencyPeriod: data.frequencyPeriod || undefined,
            frequencyPeriodUnit: data.frequencyPeriodUnit || undefined,
            route: data.route || undefined,
            effectiveStartDate: data.effectiveStartDate || undefined,
          },
        },
      });
    } catch (err) {
      console.error('Error creating medication:', err);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      reset();
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5" />
            {isEditMode ? 'Edit Medication' : `Add Medication for ${patientName}`}
          </DialogTitle>
          <DialogDescription>
            Record a medication for medication reconciliation and treatment planning. Fields
            marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error saving medication</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Medication Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Medication Information</h3>

            <div className="space-y-2">
              <Label htmlFor="textDescription">
                Medication Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="textDescription"
                placeholder="e.g., Lisinopril 10mg tablet"
                {...register('textDescription')}
                disabled={isSubmitting}
                aria-invalid={errors.textDescription ? 'true' : 'false'}
              />
              {errors.textDescription && (
                <p className="text-sm text-destructive">{errors.textDescription.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rxnormCode">RxNorm Code</Label>
                <Input
                  id="rxnormCode"
                  placeholder="e.g., 314076"
                  {...register('rxnormCode')}
                  disabled={isSubmitting}
                  aria-invalid={errors.rxnormCode ? 'true' : 'false'}
                />
                {errors.rxnormCode && (
                  <p className="text-sm text-destructive">{errors.rxnormCode.message}</p>
                )}
                <p className="text-xs text-muted-foreground">Optional standardized code</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rxnormDisplay">RxNorm Display</Label>
                <Input
                  id="rxnormDisplay"
                  placeholder="e.g., Lisinopril 10 MG"
                  {...register('rxnormDisplay')}
                  disabled={isSubmitting}
                  aria-invalid={errors.rxnormDisplay ? 'true' : 'false'}
                />
                {errors.rxnormDisplay && (
                  <p className="text-sm text-destructive">{errors.rxnormDisplay.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Dosage Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Dosage Information</h3>

            <div className="space-y-2">
              <Label htmlFor="dosageText">Dosage Instructions</Label>
              <Textarea
                id="dosageText"
                placeholder="e.g., Take 1 tablet by mouth every 6 hours as needed for pain"
                {...register('dosageText')}
                disabled={isSubmitting}
                aria-invalid={errors.dosageText ? 'true' : 'false'}
                rows={2}
              />
              {errors.dosageText && (
                <p className="text-sm text-destructive">{errors.dosageText.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Human-readable dosage instructions
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="doseValue">Dose Value</Label>
                <Input
                  id="doseValue"
                  type="number"
                  step="0.01"
                  placeholder="e.g., 10"
                  {...register('doseValue', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.doseValue ? 'true' : 'false'}
                />
                {errors.doseValue && (
                  <p className="text-sm text-destructive">{errors.doseValue.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="doseUnit">Dose Unit</Label>
                <Input
                  id="doseUnit"
                  placeholder="e.g., mg, tablet, mL"
                  {...register('doseUnit')}
                  disabled={isSubmitting}
                  aria-invalid={errors.doseUnit ? 'true' : 'false'}
                />
                {errors.doseUnit && (
                  <p className="text-sm text-destructive">{errors.doseUnit.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="frequencyValue">Frequency</Label>
                <Input
                  id="frequencyValue"
                  type="number"
                  placeholder="e.g., 1"
                  {...register('frequencyValue', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.frequencyValue ? 'true' : 'false'}
                />
                {errors.frequencyValue && (
                  <p className="text-sm text-destructive">{errors.frequencyValue.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="frequencyPeriod">Every</Label>
                <Input
                  id="frequencyPeriod"
                  type="number"
                  placeholder="e.g., 6"
                  {...register('frequencyPeriod', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.frequencyPeriod ? 'true' : 'false'}
                />
                {errors.frequencyPeriod && (
                  <p className="text-sm text-destructive">{errors.frequencyPeriod.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="frequencyPeriodUnit">Unit</Label>
                <Controller
                  name="frequencyPeriodUnit"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value || undefined} onValueChange={field.onChange} disabled={isSubmitting}>
                      <SelectTrigger aria-invalid={errors.frequencyPeriodUnit ? 'true' : 'false'}>
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hours">Hours</SelectItem>
                        <SelectItem value="days">Days</SelectItem>
                        <SelectItem value="weeks">Weeks</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.frequencyPeriodUnit && (
                  <p className="text-sm text-destructive">{errors.frequencyPeriodUnit.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="route">Route of Administration</Label>
              <Controller
                name="route"
                control={control}
                render={({ field }) => (
                  <Select value={field.value || undefined} onValueChange={field.onChange} disabled={isSubmitting}>
                    <SelectTrigger aria-invalid={errors.route ? 'true' : 'false'}>
                      <SelectValue placeholder="Select route" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="oral">Oral</SelectItem>
                      <SelectItem value="topical">Topical</SelectItem>
                      <SelectItem value="transdermal">Transdermal</SelectItem>
                      <SelectItem value="injection">Injection</SelectItem>
                      <SelectItem value="inhalation">Inhalation</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.route && <p className="text-sm text-destructive">{errors.route.message}</p>}
            </div>
          </div>

          {/* Status & Dates */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Status & Dates</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="status">
                  Status <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                      <SelectTrigger aria-invalid={errors.status ? 'true' : 'false'}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="stopped">Stopped</SelectItem>
                        <SelectItem value="on_hold">On Hold</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.status && <p className="text-sm text-destructive">{errors.status.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="effectiveStartDate">Start Date</Label>
                <Controller
                  name="effectiveStartDate"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      id="effectiveStartDate"
                      value={parseISODate(field.value)}
                      onChange={(date) => {
                        field.onChange(date ? formatDateToISO(date) : '');
                      }}
                      placeholder="Select start date"
                      disabled={isSubmitting}
                      aria-invalid={errors.effectiveStartDate ? 'true' : 'false'}
                    />
                  )}
                />
                {errors.effectiveStartDate && (
                  <p className="text-sm text-destructive">{errors.effectiveStartDate.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? 'Save Changes' : 'Add Medication'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
