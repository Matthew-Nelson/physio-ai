"use client";

import { useMutation } from '@apollo/client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UpdateCaseSchema, type UpdateCaseInput } from '@physio-ai/utils';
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
import { Loader2, Briefcase, AlertCircle } from 'lucide-react';
import { UPDATE_CASE_MUTATION, GET_PATIENT_DETAIL } from '../../lib/graphql-queries';

// Case type definition based on GraphQL schema
interface Case {
  id: string;
  diagnosis?: string;
  icd10Code?: string;
  chiefComplaint?: string;
  caseNumber?: string;
  injuryDate?: string;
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
}

interface EditCaseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseData: Case;
  patientId: string;
}

export function EditCaseModal({
  open,
  onOpenChange,
  caseData,
  patientId,
}: EditCaseModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdateCaseInput>({
    resolver: zodResolver(UpdateCaseSchema),
    mode: 'onSubmit',           // Only validate on submit
    reValidateMode: 'onChange',  // After first submit, real-time validation
    defaultValues: {
      diagnosis: caseData?.diagnosis || '',
      icd10Code: caseData?.icd10Code || '',
      chiefComplaint: caseData?.chiefComplaint || '',
      caseNumber: caseData?.caseNumber || '',
      injuryDate: caseData?.injuryDate || '',
      status: caseData?.status || 'ACTIVE',
      endDate: caseData?.endDate || '',
      expectedDurationWeeks: caseData?.expectedDurationWeeks || undefined,
      patientGoals: caseData?.patientGoals || '',
      functionalGoals: caseData?.functionalGoals || '',
      dischargeSummary: caseData?.dischargeSummary || '',
      outcomeStatus: caseData?.outcomeStatus || undefined,
      insuranceAuthorization: caseData?.insuranceAuthorization || '',
      authorizedVisits: caseData?.authorizedVisits || undefined,
      visitsUsed: caseData?.visitsUsed || 0,
      insuranceCaseId: caseData?.insuranceCaseId || '',
    },
  });

  const [updateCase, { error: serverError }] = useMutation(UPDATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: () => {
      reset();
      onOpenChange(false);
    },
  });

  const onSubmit = async (data: UpdateCaseInput) => {
    await updateCase({
      variables: {
        id: caseData.id,
        input: {
          caseNumber: data.caseNumber || undefined,
          diagnosis: data.diagnosis || undefined,
          icd10Code: data.icd10Code || undefined,
          chiefComplaint: data.chiefComplaint || undefined,
          injuryDate: data.injuryDate || undefined,
          status: data.status || undefined,
          endDate: data.endDate || undefined,
          expectedDurationWeeks: data.expectedDurationWeeks || undefined,
          patientGoals: data.patientGoals || undefined,
          functionalGoals: data.functionalGoals || undefined,
          dischargeSummary: data.dischargeSummary || undefined,
          outcomeStatus: data.outcomeStatus || undefined,
          insuranceAuthorization: data.insuranceAuthorization || undefined,
          authorizedVisits: data.authorizedVisits || undefined,
          visitsUsed: data.visitsUsed || undefined,
          insuranceCaseId: data.insuranceCaseId || undefined,
        },
      },
    });
  };

  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5" />
            Edit Case: {caseData?.diagnosis}
          </DialogTitle>
          <DialogDescription>
            Update case information. All fields are optional.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error updating case</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Basic Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="diagnosis">Diagnosis</Label>
                <Input
                  id="diagnosis"
                  placeholder="e.g., Rotator Cuff Tear"
                  {...register('diagnosis')}
                  disabled={isSubmitting}
                  aria-invalid={errors.diagnosis ? 'true' : 'false'}
                />
                {errors.diagnosis && (
                  <p className="text-sm text-destructive">{errors.diagnosis.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="icd10Code">ICD-10 Code</Label>
                <Input
                  id="icd10Code"
                  placeholder="e.g., M75.1"
                  {...register('icd10Code')}
                  disabled={isSubmitting}
                  aria-invalid={errors.icd10Code ? 'true' : 'false'}
                />
                {errors.icd10Code && (
                  <p className="text-sm text-destructive">{errors.icd10Code.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="chiefComplaint">Chief Complaint</Label>
              <Textarea
                id="chiefComplaint"
                placeholder="Patient's main complaint"
                rows={2}
                {...register('chiefComplaint')}
                disabled={isSubmitting}
                aria-invalid={errors.chiefComplaint ? 'true' : 'false'}
              />
              {errors.chiefComplaint && (
                <p className="text-sm text-destructive">{errors.chiefComplaint.message}</p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="caseNumber">Case Number</Label>
                <Input
                  id="caseNumber"
                  placeholder="CASE-2024-001"
                  {...register('caseNumber')}
                  disabled={isSubmitting}
                  aria-invalid={errors.caseNumber ? 'true' : 'false'}
                />
                {errors.caseNumber && (
                  <p className="text-sm text-destructive">{errors.caseNumber.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="injuryDate">Injury Date</Label>
                <Input
                  id="injuryDate"
                  type="date"
                  {...register('injuryDate')}
                  disabled={isSubmitting}
                  aria-invalid={errors.injuryDate ? 'true' : 'false'}
                />
                {errors.injuryDate && (
                  <p className="text-sm text-destructive">{errors.injuryDate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  onValueChange={(value) => setValue('status', value as any)}
                  defaultValue={caseData?.status || 'ACTIVE'}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                    <SelectItem value="ON_HOLD">On Hold</SelectItem>
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-sm text-destructive">{errors.status.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Treatment Plan */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Treatment Plan</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expectedDurationWeeks">Expected Duration (weeks)</Label>
                <Input
                  id="expectedDurationWeeks"
                  type="number"
                  min="1"
                  placeholder="e.g., 8"
                  {...register('expectedDurationWeeks', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.expectedDurationWeeks ? 'true' : 'false'}
                />
                {errors.expectedDurationWeeks && (
                  <p className="text-sm text-destructive">{errors.expectedDurationWeeks.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  {...register('endDate')}
                  disabled={isSubmitting}
                  aria-invalid={errors.endDate ? 'true' : 'false'}
                />
                {errors.endDate && (
                  <p className="text-sm text-destructive">{errors.endDate.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="patientGoals">Patient Goals</Label>
              <Textarea
                id="patientGoals"
                placeholder="Patient's personal goals"
                rows={2}
                {...register('patientGoals')}
                disabled={isSubmitting}
                aria-invalid={errors.patientGoals ? 'true' : 'false'}
              />
              {errors.patientGoals && (
                <p className="text-sm text-destructive">{errors.patientGoals.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="functionalGoals">Functional Goals</Label>
              <Textarea
                id="functionalGoals"
                placeholder="Measurable functional goals"
                rows={2}
                {...register('functionalGoals')}
                disabled={isSubmitting}
                aria-invalid={errors.functionalGoals ? 'true' : 'false'}
              />
              {errors.functionalGoals && (
                <p className="text-sm text-destructive">{errors.functionalGoals.message}</p>
              )}
            </div>
          </div>

          {/* Insurance & Visits */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Insurance & Visits</h3>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="authorizedVisits">Authorized Visits</Label>
                <Input
                  id="authorizedVisits"
                  type="number"
                  min="0"
                  {...register('authorizedVisits', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.authorizedVisits ? 'true' : 'false'}
                />
                {errors.authorizedVisits && (
                  <p className="text-sm text-destructive">{errors.authorizedVisits.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="visitsUsed">Visits Used</Label>
                <Input
                  id="visitsUsed"
                  type="number"
                  min="0"
                  {...register('visitsUsed', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.visitsUsed ? 'true' : 'false'}
                />
                {errors.visitsUsed && (
                  <p className="text-sm text-destructive">{errors.visitsUsed.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="insuranceCaseId">Insurance Case ID</Label>
                <Input
                  id="insuranceCaseId"
                  placeholder="INS-CASE-789"
                  {...register('insuranceCaseId')}
                  disabled={isSubmitting}
                  aria-invalid={errors.insuranceCaseId ? 'true' : 'false'}
                />
                {errors.insuranceCaseId && (
                  <p className="text-sm text-destructive">{errors.insuranceCaseId.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="insuranceAuthorization">Authorization Number</Label>
              <Input
                id="insuranceAuthorization"
                placeholder="AUTH-2024-12345"
                {...register('insuranceAuthorization')}
                disabled={isSubmitting}
                aria-invalid={errors.insuranceAuthorization ? 'true' : 'false'}
              />
              {errors.insuranceAuthorization && (
                <p className="text-sm text-destructive">{errors.insuranceAuthorization.message}</p>
              )}
            </div>
          </div>

          {/* Closure Information (if status is CLOSED) */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Discharge Information</h3>

            <div className="space-y-2">
              <Label htmlFor="outcomeStatus">Outcome Status</Label>
              <Select
                onValueChange={(value) => setValue('outcomeStatus', value as any)}
                defaultValue={caseData?.outcomeStatus || undefined}
                disabled={isSubmitting}
              >
                <SelectTrigger id="outcomeStatus">
                  <SelectValue placeholder="Select outcome (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GOALS_MET">Goals Met</SelectItem>
                  <SelectItem value="PARTIAL">Partial</SelectItem>
                  <SelectItem value="REFERRED">Referred</SelectItem>
                  <SelectItem value="DISCHARGED">Discharged</SelectItem>
                  <SelectItem value="PATIENT_DISCONTINUED">Patient Discontinued</SelectItem>
                </SelectContent>
              </Select>
              {errors.outcomeStatus && (
                <p className="text-sm text-destructive">{errors.outcomeStatus.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dischargeSummary">Discharge Summary</Label>
              <Textarea
                id="dischargeSummary"
                placeholder="Summary of treatment and outcomes"
                rows={3}
                {...register('dischargeSummary')}
                disabled={isSubmitting}
                aria-invalid={errors.dischargeSummary ? 'true' : 'false'}
              />
              {errors.dischargeSummary && (
                <p className="text-sm text-destructive">{errors.dischargeSummary.message}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Case'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
