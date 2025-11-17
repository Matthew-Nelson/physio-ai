"use client";

import { useEffect } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateCaseSchema,
  UpdateCaseSchema,
  type CreateCaseInput,
  type UpdateCaseInput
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
} from '@physio-ai/ui';
import { Loader2, Briefcase, Edit, AlertCircle } from 'lucide-react';
import {
  CREATE_CASE_MUTATION,
  UPDATE_CASE_MUTATION,
  GET_PATIENT_DETAIL,
  GET_ME
} from '../../lib/graphql-queries';

// Case type definition
interface Case {
  id: string;
  diagnosis?: string;
  icd10Code?: string;
  chiefComplaint?: string;
  caseNumber?: string;
  injuryDate?: string;
  startDate?: string;
  status?: 'ACTIVE' | 'CLOSED' | 'ON_HOLD';
  endDate?: string;
  expectedDurationWeeks?: number;
  patientGoals?: string;
  functionalGoals?: string;
  dischargeSummary?: string;
  outcomeStatus?: 'GOALS_MET' | 'PARTIAL' | 'REFERRED' | 'DISCHARGED' | 'PATIENT_DISCONTINUED';
  insuranceAuthorization?: string;
  authorizedVisits?: number;
  visitsUsed?: number;
  insuranceCaseId?: string;
  assignedClinicianId?: string;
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

  // Get clinicians for assignment (create mode only)
  const { data: userData } = useQuery(GET_ME, { skip: isEditMode });
  const clinicians = userData?.me?.organization?.users?.filter((u: { role: string }) =>
    u.role === 'CLINICIAN' || u.role === 'CLINIC_ADMIN'
  ) || [];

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
      startDate: new Date().toISOString().split('T')[0],
      caseNumber: '',
      icd10Code: '',
      chiefComplaint: '',
      injuryDate: '',
      expectedDurationWeeks: undefined,
      patientGoals: '',
      functionalGoals: '',
      insuranceAuthorization: '',
      authorizedVisits: undefined,
      insuranceCaseId: '',
    },
  });

  // Populate form in edit mode
  useEffect(() => {
    if (isEditMode && caseData) {
      reset({
        diagnosis: caseData.diagnosis || '',
        icd10Code: caseData.icd10Code || '',
        chiefComplaint: caseData.chiefComplaint || '',
        caseNumber: caseData.caseNumber || '',
        injuryDate: caseData.injuryDate || '',
        status: caseData.status || 'ACTIVE',
        endDate: caseData.endDate || '',
        expectedDurationWeeks: caseData.expectedDurationWeeks || undefined,
        patientGoals: caseData.patientGoals || '',
        functionalGoals: caseData.functionalGoals || '',
        dischargeSummary: caseData.dischargeSummary || '',
        outcomeStatus: caseData.outcomeStatus || undefined,
        insuranceAuthorization: caseData.insuranceAuthorization || '',
        authorizedVisits: caseData.authorizedVisits || undefined,
        visitsUsed: caseData.visitsUsed || 0,
        insuranceCaseId: caseData.insuranceCaseId || '',
      });
    }
  }, [isEditMode, caseData, reset, open]);

  // Mutations
  const [createCase, { error: createError }] = useMutation(CREATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: () => {
      reset();
      onOpenChange(false);
    },
  });

  const [updateCase, { error: updateError }] = useMutation(UPDATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: () => {
      reset();
      onOpenChange(false);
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

          {/* Diagnosis & ICD-10 */}
          <div className="grid grid-cols-2 gap-4">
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
            <div className="space-y-2">
              <Label htmlFor="icd10Code">ICD-10 Code</Label>
              <Input
                id="icd10Code"
                placeholder="e.g., M25.511"
                {...register('icd10Code')}
                disabled={isSubmitting}
                aria-invalid={errors.icd10Code ? 'true' : 'false'}
              />
              {errors.icd10Code && (
                <p className="text-sm text-destructive mt-1">{errors.icd10Code.message}</p>
              )}
            </div>
          </div>

          {/* Case Number */}
          <div className="space-y-2">
            <Label htmlFor="caseNumber">Case Number</Label>
            <Input
              id="caseNumber"
              placeholder="Auto-generated if left blank"
              {...register('caseNumber')}
              disabled={isSubmitting}
              aria-invalid={errors.caseNumber ? 'true' : 'false'}
            />
            {errors.caseNumber && (
              <p className="text-sm text-destructive mt-1">{errors.caseNumber.message}</p>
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
          <div className="grid grid-cols-2 gap-4">
            {!isEditMode && (
              <div className="space-y-2">
                <Label htmlFor="startDate">
                  Start Date <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="startDate"
                  type="date"
                  {...register('startDate')}
                  disabled={isSubmitting}
                  aria-invalid={errors.startDate ? 'true' : 'false'}
                />
                {errors.startDate && (
                  <p className="text-sm text-destructive mt-1">{errors.startDate.message}</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="injuryDate">Injury Date</Label>
              <Input
                id="injuryDate"
                type="date"
                {...register('injuryDate')}
                disabled={isSubmitting}
              />
            </div>
            {isEditMode && (
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  {...register('endDate')}
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>

          {/* Expected Duration & Clinician */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expectedDurationWeeks">Expected Duration (weeks)</Label>
              <Input
                id="expectedDurationWeeks"
                type="number"
                placeholder="8"
                {...register('expectedDurationWeeks', { valueAsNumber: true })}
                disabled={isSubmitting}
              />
            </div>
            {!isEditMode && (
              <div className="space-y-2">
                <Label htmlFor="assignedClinicianId">Assigned Clinician</Label>
                <Controller
                  name="assignedClinicianId"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select clinician" />
                      </SelectTrigger>
                      <SelectContent>
                        {clinicians.map((c: any) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.firstName} {c.lastName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}
          </div>

          {/* Goals */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-semibold">Goals</h4>
            <div className="space-y-2">
              <Label htmlFor="patientGoals">Patient Goals</Label>
              <Textarea
                id="patientGoals"
                placeholder="What does the patient want to achieve?"
                {...register('patientGoals')}
                disabled={isSubmitting}
                className="min-h-[60px]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="functionalGoals">Functional Goals</Label>
              <Textarea
                id="functionalGoals"
                placeholder="Measurable functional outcomes..."
                {...register('functionalGoals')}
                disabled={isSubmitting}
                className="min-h-[60px]"
              />
            </div>
          </div>

          {/* Insurance Info */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-semibold">Insurance Information</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="insuranceAuthorization">Authorization Number</Label>
                <Input
                  id="insuranceAuthorization"
                  placeholder="AUTH-12345"
                  {...register('insuranceAuthorization')}
                  disabled={isSubmitting}
                />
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
            <div className="space-y-2">
              <Label htmlFor="insuranceCaseId">Insurance Case ID</Label>
              <Input
                id="insuranceCaseId"
                placeholder="IC-98765"
                {...register('insuranceCaseId')}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Edit Mode Only Fields */}
          {isEditMode && (
            <>
              {/* Status & Outcome */}
              <div className="grid grid-cols-2 gap-4">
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
                          <SelectItem value="CLOSED">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="outcomeStatus">Outcome Status</Label>
                  <Controller
                    name="outcomeStatus"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select outcome" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="GOALS_MET">Goals Met</SelectItem>
                          <SelectItem value="PARTIAL">Partial Progress</SelectItem>
                          <SelectItem value="REFERRED">Referred</SelectItem>
                          <SelectItem value="DISCHARGED">Discharged</SelectItem>
                          <SelectItem value="PATIENT_DISCONTINUED">Patient Discontinued</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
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

              {/* Discharge Summary */}
              <div className="space-y-2">
                <Label htmlFor="dischargeSummary">Discharge Summary</Label>
                <Textarea
                  id="dischargeSummary"
                  placeholder="Summary of treatment outcomes and recommendations..."
                  {...register('dischargeSummary')}
                  disabled={isSubmitting}
                  className="min-h-[100px]"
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
