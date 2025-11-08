"use client";

import { useMutation, useQuery } from '@apollo/client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateCaseSchema, type CreateCaseInput } from '@physio-ai/utils';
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
import { CREATE_CASE_MUTATION, GET_PATIENT_DETAIL, GET_ME } from '../../lib/graphql-queries';

interface CreateCaseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  patientName: string;
}

export function CreateCaseModal({
  open,
  onOpenChange,
  patientId,
  patientName,
}: CreateCaseModalProps) {
  const { data: userData } = useQuery(GET_ME);
  const clinicians = userData?.me?.organization?.users?.filter((u: any) =>
    u.role === 'CLINICIAN' || u.role === 'CLINIC_ADMIN'
  ) || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateCaseInput>({
    resolver: zodResolver(CreateCaseSchema),
    mode: 'onBlur',
    defaultValues: {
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

  const [createCase, { error: serverError }] = useMutation(CREATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: () => {
      reset();
      onOpenChange(false);
    },
  });

  const onSubmit = async (data: CreateCaseInput) => {
    try {
      await createCase({
        variables: {
          input: {
            patientId: data.patientId,
            assignedClinicianId: data.assignedClinicianId || undefined,
            caseNumber: data.caseNumber || undefined,
            diagnosis: data.diagnosis,
            icd10Code: data.icd10Code || undefined,
            chiefComplaint: data.chiefComplaint || undefined,
            injuryDate: data.injuryDate || undefined,
            startDate: data.startDate,
            expectedDurationWeeks: data.expectedDurationWeeks || undefined,
            patientGoals: data.patientGoals || undefined,
            functionalGoals: data.functionalGoals || undefined,
            insuranceAuthorization: data.insuranceAuthorization || undefined,
            authorizedVisits: data.authorizedVisits || undefined,
            insuranceCaseId: data.insuranceCaseId || undefined,
          },
        },
      });
    } catch (err) {
      console.error('Error creating case:', err);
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
            <Briefcase className="h-5 w-5" />
            Create New Case for {patientName}
          </DialogTitle>
          <DialogDescription>
            Create a new episode of care. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error creating case</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Basic Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="diagnosis">
                  Diagnosis <span className="text-destructive">*</span>
                </Label>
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
                placeholder="Patient's main complaint or reason for seeking care"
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
                  <p className="text-sm text-destructive">{errors.startDate.message}</p>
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
            </div>
          </div>

          {/* Assignment */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Assignment</h3>

            <div className="space-y-2">
              <Label htmlFor="assignedClinicianId">Assigned Clinician</Label>
              <Select
                onValueChange={(value) => setValue('assignedClinicianId', value)}
                disabled={isSubmitting}
              >
                <SelectTrigger id="assignedClinicianId">
                  <SelectValue placeholder="Select clinician (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {clinicians.map((clinician: any) => (
                    <SelectItem key={clinician.id} value={clinician.id}>
                      {clinician.name} ({clinician.licenseNumber || 'No license'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.assignedClinicianId && (
                <p className="text-sm text-destructive">{errors.assignedClinicianId.message}</p>
              )}
            </div>
          </div>

          {/* Treatment Plan */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Treatment Plan</h3>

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
              <Label htmlFor="patientGoals">Patient Goals</Label>
              <Textarea
                id="patientGoals"
                placeholder="Patient's personal goals for treatment"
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
                placeholder="Measurable functional goals (e.g., achieve 150° shoulder flexion)"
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

          {/* Insurance Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Insurance Information</h3>

            <div className="grid grid-cols-2 gap-4">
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

              <div className="space-y-2">
                <Label htmlFor="authorizedVisits">Authorized Visits</Label>
                <Input
                  id="authorizedVisits"
                  type="number"
                  min="0"
                  placeholder="e.g., 12"
                  {...register('authorizedVisits', { valueAsNumber: true })}
                  disabled={isSubmitting}
                  aria-invalid={errors.authorizedVisits ? 'true' : 'false'}
                />
                {errors.authorizedVisits && (
                  <p className="text-sm text-destructive">{errors.authorizedVisits.message}</p>
                )}
              </div>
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
                  Creating...
                </>
              ) : (
                'Create Case'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
