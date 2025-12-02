"use client";

import { useEffect } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  CreateCaseSchema,
  UpdateCaseSchema,
  type CreateCaseInput,
  type UpdateCaseInput,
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
import { Loader2, Briefcase, Edit, AlertCircle } from 'lucide-react';
import {
  CREATE_CASE_MUTATION,
  UPDATE_CASE_MUTATION,
  GET_PATIENT_DETAIL
} from '../../lib/graphql-queries';

// Case type definition
interface Case {
  id: string;
  diagnosis?: string;
  chiefComplaint?: string;
  caseName?: string;
  startDate?: string;
  status?: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
  endDate?: string;
  treatmentGoals?: string;
  primaryCoverageId?: string;
  authorizationNumber?: string;
  authorizationExpiryDate?: string;
  authorizedVisits?: number;
  visitsUsed?: number;
}

interface CaseFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  patientId: string;
  patientName?: string; // Used in create mode for display
  caseData?: Case; // Required in edit mode
}

/**
 * Consolidated Case Form Modal
 *
 * Handles both case creation and editing with a single component.
 * Reduces duplicate code from 837 lines to ~340 lines.
 *
 * @param mode - 'create' for new cases, 'edit' for existing
 * @param caseData - Required in edit mode, contains existing case data
 */
export function CaseFormModal({
  open,
  onOpenChange,
  mode,
  patientId,
  patientName = '',
  caseData
}: CaseFormModalProps) {
  const isEditMode = mode === 'edit';
  const schema = isEditMode ? UpdateCaseSchema : CreateCaseSchema;

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateCaseInput | UpdateCaseInput>({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: isEditMode ? undefined : {
      patientId,
      diagnosis: '',
      caseName: '',
      startDate: new Date().toISOString().split('T')[0],
      chiefComplaint: '',
      treatmentGoals: '',
      primaryCoverageId: '',
      authorizationNumber: '',
      authorizationExpiryDate: '',
      authorizedVisits: undefined,
    },
  });

  // Populate form in edit mode
  useEffect(() => {
    if (isEditMode && caseData) {
      reset({
        diagnosis: caseData.diagnosis || '',
        chiefComplaint: caseData.chiefComplaint || '',
        caseName: caseData.caseName || '',
        status: caseData.status || 'ACTIVE',
        endDate: caseData.endDate || '',
        treatmentGoals: caseData.treatmentGoals || '',
        primaryCoverageId: caseData.primaryCoverageId || '',
        authorizationNumber: caseData.authorizationNumber || '',
        authorizationExpiryDate: caseData.authorizationExpiryDate || '',
        authorizedVisits: caseData.authorizedVisits || undefined,
        visitsUsed: caseData.visitsUsed || 0,
      });
    }
  }, [isEditMode, caseData, reset, open]);

  // Mutations
  const [createCase, { error: createError }] = useMutation(CREATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: (data) => {
      const caseName = data?.createCase?.caseName || 'Case';
      toast.success('Case created successfully', {
        description: caseName,
      });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to create case', {
        description: error.message,
      });
    },
  });

  const [updateCase, { error: updateError }] = useMutation(UPDATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: () => {
      toast.success('Case updated successfully');
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to update case', {
        description: error.message,
      });
    },
  });

  const serverError = isEditMode ? updateError : createError;

  const onSubmit = async (data: CreateCaseInput | UpdateCaseInput) => {
    if (isEditMode) {
      if (!caseData?.id) return;
      await updateCase({
        variables: {
          id: caseData.id,
          input: data,
        },
      });
    } else {
      await createCase({
        variables: {
          input: {
            ...(data as CreateCaseInput),
            patientId,
          },
        },
      });
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isEditMode) {
      reset();
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? <Edit className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
            {isEditMode ? 'Edit Case' : `Create New Case${patientName ? ` for ${patientName}` : ''}`}
          </DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update case information and treatment details' : 'Create a new treatment case with diagnosis and goals'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error {isEditMode ? 'updating' : 'creating'} case</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Diagnosis */}
          <div className="space-y-2">
            <Label htmlFor="diagnosis">
              Diagnosis <span className="text-destructive">*</span>
            </Label>
            <Input
              id="diagnosis"
              placeholder="e.g., Right shoulder impingement"
              {...register('diagnosis')}
              disabled={isSubmitting}
              aria-invalid={errors.diagnosis ? 'true' : 'false'}
            />
            {errors.diagnosis && (
              <p className="text-sm text-destructive mt-1">{errors.diagnosis.message}</p>
            )}
          </div>

          {/* Case Name */}
          <div className="space-y-2">
            <Label htmlFor="caseName">
              Case Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="caseName"
              placeholder="e.g., Lower Back Pain Case"
              {...register('caseName')}
              disabled={isSubmitting}
              aria-invalid={errors.caseName ? 'true' : 'false'}
            />
            {errors.caseName && (
              <p className="text-sm text-destructive mt-1">{errors.caseName.message}</p>
            )}
          </div>

          {/* Chief Complaint */}
          <div className="space-y-2">
            <Label htmlFor="chiefComplaint">Chief Complaint</Label>
            <Textarea
              id="chiefComplaint"
              placeholder="Patient's primary complaint..."
              {...register('chiefComplaint')}
              disabled={isSubmitting}
              className="min-h-[80px]"
            />
            {errors.chiefComplaint && (
              <p className="text-sm text-destructive mt-1">{errors.chiefComplaint.message}</p>
            )}
          </div>

          {/* Dates */}
          {!isEditMode && (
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
                    disabled={isSubmitting}
                    aria-invalid={errors.startDate ? 'true' : 'false'}
                  />
                )}
              />
              {errors.startDate && (
                <p className="text-sm text-destructive mt-1">{errors.startDate.message}</p>
              )}
            </div>
          )}
          {isEditMode && (
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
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
                    disabled={isSubmitting}
                  />
                )}
              />
            </div>
          )}

          {/* Treatment Goals */}
          <div className="space-y-2">
            <Label htmlFor="treatmentGoals">Treatment Goals</Label>
            <Textarea
              id="treatmentGoals"
              placeholder="Enter treatment goals and expected outcomes..."
              {...register('treatmentGoals')}
              disabled={isSubmitting}
              className="min-h-[100px]"
            />
            {errors.treatmentGoals && (
              <p className="text-sm text-destructive mt-1">{errors.treatmentGoals.message}</p>
            )}
          </div>

          {/* Insurance Info */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-semibold">Insurance Information</h4>
            <div className="space-y-2">
              <Label htmlFor="primaryCoverageId">Primary Coverage ID</Label>
              <Input
                id="primaryCoverageId"
                placeholder="Coverage ID (optional)"
                {...register('primaryCoverageId')}
                disabled={isSubmitting}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="authorizationNumber">Authorization Number</Label>
                <Input
                  id="authorizationNumber"
                  placeholder="AUTH-12345"
                  {...register('authorizationNumber')}
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="authorizationExpiryDate">Authorization Expiry Date</Label>
                <Controller
                  name="authorizationExpiryDate"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      id="authorizationExpiryDate"
                      value={parseISODate(field.value)}
                      onChange={(date) => {
                        field.onChange(date ? formatDateToISO(date) : '');
                      }}
                      placeholder="Select expiry date"
                      disabled={isSubmitting}
                    />
                  )}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="authorizedVisits">Authorized Visits</Label>
              <Input
                id="authorizedVisits"
                type="number"
                placeholder="12"
                {...register('authorizedVisits', { valueAsNumber: true })}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Edit Mode Only Fields */}
          {isEditMode && (
            <>
              {/* Status */}
              <div className="space-y-2">
                <Label htmlFor="status">Case Status</Label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVE">Active</SelectItem>
                        <SelectItem value="ON_HOLD">On Hold</SelectItem>
                        <SelectItem value="COMPLETED">Completed</SelectItem>
                        <SelectItem value="CANCELLED">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* Visits Used */}
              <div className="space-y-2">
                <Label htmlFor="visitsUsed">Visits Used</Label>
                <Input
                  id="visitsUsed"
                  type="number"
                  {...register('visitsUsed', { valueAsNumber: true })}
                  disabled={isSubmitting}
                />
              </div>
            </>
          )}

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
              {isEditMode ? 'Save Changes' : 'Create Case'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
