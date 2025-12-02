"use client";

/**
 * AddAllergyModal Component
 *
 * Modal form for adding new allergy/intolerance records with comprehensive validation.
 *
 * Features:
 * - Zod validation using CreateAllergySchema from @physio-ai/utils
 * - React Hook Form integration with zodResolver
 * - Visual indicator for high-criticality allergies
 * - Multi-select reaction manifestations
 * - Conditional validation (severity required if reactions specified)
 * - Field-level error display
 * - GraphQL mutation with refetch
 */

import React, { useState } from 'react';
import { useMutation } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  CreateAllergySchema,
  type CreateAllergyInput,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  DatePicker,
} from '@physio-ai/ui';
import { Loader2, AlertCircle, AlertTriangle } from 'lucide-react';
import { CREATE_ALLERGY, GET_ALLERGIES, GET_HIGH_CRITICALITY_ALLERGIES } from '@/lib/graphql/allergies';

interface AddAllergyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
}

export function AddAllergyModal({ open, onOpenChange, patientId }: AddAllergyModalProps) {
  const [reactionInput, setReactionInput] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateAllergyInput>({
    resolver: zodResolver(CreateAllergySchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      patientId,
      textDescription: '',
      rxnormCode: '',
      category: undefined,
      criticality: undefined,
      clinicalStatus: 'active',
      reactionManifestation: [],
      reactionSeverity: undefined,
      reactionDescription: '',
      onsetDate: '',
    },
  });

  const criticality = watch('criticality');
  const reactionManifestation = watch('reactionManifestation') || [];

  const [createAllergy, { error: serverError }] = useMutation(CREATE_ALLERGY, {
    refetchQueries: [
      { query: GET_ALLERGIES, variables: { patientId } },
      { query: GET_HIGH_CRITICALITY_ALLERGIES, variables: { patientId } },
    ],
    onCompleted: (data) => {
      const allergyName = data?.createAllergyIntolerance?.textDescription || 'Allergy';
      const recordedCriticality = data?.createAllergyIntolerance?.criticality;

      if (recordedCriticality === 'high') {
        toast.warning('High criticality allergy recorded', {
          description: `${allergyName} will display prominent warnings on all patient screens.`,
          duration: 5000,
        });
      } else {
        toast.success('Allergy recorded');
      }

      reset();
      setReactionInput('');
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to record allergy', {
        description: error.message,
      });
    },
  });

  const onSubmit = async (data: CreateAllergyInput) => {
    try {
      await createAllergy({
        variables: {
          input: {
            ...data,
            patientId,
            // Clean up optional fields
            rxnormCode: data.rxnormCode || undefined,
            onsetDate: data.onsetDate || undefined,
            reactionDescription: data.reactionDescription || undefined,
            reactionManifestation:
              data.reactionManifestation && data.reactionManifestation.length > 0
                ? data.reactionManifestation
                : undefined,
            reactionSeverity: data.reactionSeverity || undefined,
          },
        },
      });
    } catch (err) {
      console.error('Error creating allergy:', err);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      reset();
      setReactionInput('');
    }
    onOpenChange(newOpen);
  };

  const handleAddReaction = () => {
    if (reactionInput.trim()) {
      const currentReactions = reactionManifestation || [];
      setValue('reactionManifestation', [...currentReactions, reactionInput.trim()], {
        shouldValidate: true,
      });
      setReactionInput('');
    }
  };

  const handleRemoveReaction = (index: number) => {
    const currentReactions = reactionManifestation || [];
    setValue(
      'reactionManifestation',
      currentReactions.filter((_, i) => i !== index),
      { shouldValidate: true }
    );
  };

  const isHighCriticality = criticality === 'high';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            Add New Allergy/Intolerance
          </DialogTitle>
          <DialogDescription>
            Record a new allergy or intolerance. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error creating allergy</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* High Criticality Warning */}
          {isHighCriticality && (
            <div className="p-4 rounded-md bg-red-100 border-2 border-red-600 text-red-900 flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">HIGH CRITICALITY ALLERGY</p>
                <p>This will trigger a prominent patient safety warning.</p>
              </div>
            </div>
          )}

          {/* Substance Name */}
          <div className="space-y-2">
            <Label htmlFor="textDescription">
              Substance Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="textDescription"
              placeholder="e.g., Penicillin, Peanuts, Latex"
              {...register('textDescription')}
              disabled={isSubmitting}
              aria-invalid={errors.textDescription ? 'true' : 'false'}
            />
            {errors.textDescription && (
              <p className="text-sm text-destructive">{errors.textDescription.message}</p>
            )}
          </div>

          {/* RxNorm Code (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="rxnormCode">RxNorm Code (Optional)</Label>
            <Input
              id="rxnormCode"
              placeholder="e.g., 7984 (for Penicillin)"
              {...register('rxnormCode')}
              disabled={isSubmitting}
              aria-invalid={errors.rxnormCode ? 'true' : 'false'}
            />
            {errors.rxnormCode && (
              <p className="text-sm text-destructive">{errors.rxnormCode.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Numeric code for standardized substance identification
            </p>
          </div>

          {/* Category and Criticality */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">
                Category <span className="text-destructive">*</span>
              </Label>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                    <SelectTrigger aria-invalid={errors.category ? 'true' : 'false'}>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="food">Food</SelectItem>
                      <SelectItem value="medication">Medication</SelectItem>
                      <SelectItem value="environment">Environment</SelectItem>
                      <SelectItem value="biologic">Biologic</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.category && (
                <p className="text-sm text-destructive">{errors.category.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="criticality">
                Criticality <span className="text-destructive">*</span>
              </Label>
              <Controller
                name="criticality"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                    <SelectTrigger
                      aria-invalid={errors.criticality ? 'true' : 'false'}
                      className={isHighCriticality ? 'border-red-500 border-2' : ''}
                    >
                      <SelectValue placeholder="Select criticality" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="high" className="text-red-600 font-semibold">
                        High (triggers warning)
                      </SelectItem>
                      <SelectItem value="unable_to_assess">Unable to Assess</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.criticality && (
                <p className="text-sm text-destructive">{errors.criticality.message}</p>
              )}
            </div>
          </div>

          {/* Clinical Status */}
          <div className="space-y-2">
            <Label htmlFor="clinicalStatus">Clinical Status</Label>
            <Controller
              name="clinicalStatus"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                  <SelectTrigger aria-invalid={errors.clinicalStatus ? 'true' : 'false'}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.clinicalStatus && (
              <p className="text-sm text-destructive">{errors.clinicalStatus.message}</p>
            )}
          </div>

          {/* Reaction Manifestations */}
          <div className="space-y-2">
            <Label htmlFor="reactionInput">Reaction Manifestations</Label>
            <div className="flex gap-2">
              <Input
                id="reactionInput"
                placeholder="e.g., Hives, Swelling, Difficulty breathing"
                value={reactionInput}
                onChange={(e) => setReactionInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddReaction();
                  }
                }}
                disabled={isSubmitting}
              />
              <Button type="button" variant="outline" onClick={handleAddReaction} disabled={isSubmitting}>
                Add
              </Button>
            </div>
            {reactionManifestation && reactionManifestation.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {reactionManifestation.map((reaction, index) => (
                  <div
                    key={index}
                    className="px-3 py-1 bg-secondary rounded-full text-sm flex items-center gap-2"
                  >
                    {reaction}
                    <button
                      type="button"
                      onClick={() => handleRemoveReaction(index)}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={`Remove ${reaction}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {errors.reactionManifestation && (
              <p className="text-sm text-destructive">{errors.reactionManifestation.message}</p>
            )}
          </div>

          {/* Reaction Severity */}
          <div className="space-y-2">
            <Label htmlFor="reactionSeverity">
              Reaction Severity
              {reactionManifestation && reactionManifestation.length > 0 && (
                <span className="text-destructive"> *</span>
              )}
            </Label>
            <Controller
              name="reactionSeverity"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger aria-invalid={errors.reactionSeverity ? 'true' : 'false'}>
                    <SelectValue placeholder="Select severity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mild">Mild</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="severe">Severe</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.reactionSeverity && (
              <p className="text-sm text-destructive">{errors.reactionSeverity.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Required when reaction manifestations are specified
            </p>
          </div>

          {/* Onset Date */}
          <div className="space-y-2">
            <Label htmlFor="onsetDate">Onset Date</Label>
            <Controller
              name="onsetDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  id="onsetDate"
                  value={parseISODate(field.value)}
                  onChange={(date) => {
                    field.onChange(date ? formatDateToISO(date) : '');
                  }}
                  placeholder="Select onset date"
                  disableFuture
                  disabled={isSubmitting}
                  aria-invalid={errors.onsetDate ? 'true' : 'false'}
                />
              )}
            />
            {errors.onsetDate && (
              <p className="text-sm text-destructive">{errors.onsetDate.message}</p>
            )}
          </div>

          {/* Reaction Description */}
          <div className="space-y-2">
            <Label htmlFor="reactionDescription">Reaction Description</Label>
            <Textarea
              id="reactionDescription"
              placeholder="Additional details about the reaction..."
              {...register('reactionDescription')}
              disabled={isSubmitting}
              aria-invalid={errors.reactionDescription ? 'true' : 'false'}
              rows={3}
            />
            {errors.reactionDescription && <p className="text-sm text-destructive">{errors.reactionDescription.message}</p>}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Allergy
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
