"use client";

import { useEffect } from 'react';
import { useMutation } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreatePatientSchema,
  UpdatePatientSchema,
  type CreatePatientInput,
  type UpdatePatientInput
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
  Switch,
} from '@physio-ai/ui';
import { Loader2, User, Mail, Phone, Calendar, FileText, Edit, AlertCircle } from 'lucide-react';
import {
  CREATE_PATIENT_MUTATION,
  UPDATE_PATIENT_MUTATION,
  GET_PATIENTS,
  GET_PATIENT_DETAIL,
} from '../../lib/graphql-queries';

/**
 * Patient type for edit mode
 * Includes all fields needed to populate the edit form
 */
interface PatientData {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  dateOfBirth: string;
  sex: string;
  medicalRecordNumber?: string;
  isActive?: boolean;
  medicalHistory?: {
    conditions?: string[];
    allergies?: string[];
    medications?: string[];
    surgeries?: string[];
  };
}

interface PatientFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  patient?: PatientData; // Patient data for edit mode (optional)
}

/**
 * Consolidated Patient Form Modal
 *
 * Handles both patient creation and editing with a single component.
 * Reduces duplicate code from 675 lines to ~270 lines.
 *
 * @param mode - 'create' for new patients, 'edit' for existing
 * @param patient - Required in edit mode, contains existing patient data
 */
export function PatientFormModal({
  open,
  onOpenChange,
  mode,
  patient
}: PatientFormModalProps) {
  const isEditMode = mode === 'edit';

  // Use appropriate schema based on mode
  const schema = isEditMode ? UpdatePatientSchema : CreatePatientSchema;

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePatientInput | UpdatePatientInput>({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: isEditMode ? undefined : {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      sex: '',
      medicalRecordNumber: '',
    },
  });

  // Watch medical history for edit mode
  const medicalHistory = watch('medicalHistory') || {};

  // Populate form in edit mode
  useEffect(() => {
    if (isEditMode && patient) {
      const history = patient.medicalHistory || {};
      reset({
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        email: patient.email || '',
        phone: patient.phone || '',
        dateOfBirth: patient.dateOfBirth?.split('T')[0] || '',
        sex: patient.sex || '',
        medicalRecordNumber: patient.medicalRecordNumber || '',
        isActive: patient.isActive !== undefined ? patient.isActive : true,
        medicalHistory: {
          conditions: history.conditions || [],
          allergies: history.allergies || [],
          medications: history.medications || [],
          surgeries: history.surgeries || [],
        },
      });
    } else if (!isEditMode) {
      // Reset to empty form in create mode
      reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        sex: '',
        medicalRecordNumber: '',
      });
    }
  }, [isEditMode, patient, reset, open]);

  // Mutations
  const [createPatient, { error: createError }] = useMutation(CREATE_PATIENT_MUTATION, {
    refetchQueries: [{ query: GET_PATIENTS }],
    onCompleted: () => {
      reset();
      onOpenChange(false);
    },
  });

  const [updatePatient, { error: updateError }] = useMutation(UPDATE_PATIENT_MUTATION, {
    refetchQueries: [
      { query: GET_PATIENTS },
      ...(patient?.id ? [{ query: GET_PATIENT_DETAIL, variables: { id: patient.id } }] : []),
    ],
    onCompleted: () => {
      onOpenChange(false);
    },
  });

  const serverError = isEditMode ? updateError : createError;

  const onSubmit = async (data: CreatePatientInput | UpdatePatientInput) => {
    try {
      if (isEditMode) {
        if (!patient?.id) return;
        await updatePatient({
          variables: {
            id: patient.id,
            input: {
              firstName: data.firstName,
              lastName: data.lastName,
              email: data.email || undefined,
              phone: data.phone || undefined,
              dateOfBirth: data.dateOfBirth,
              sex: data.sex || undefined,
              medicalRecordNumber: data.medicalRecordNumber || undefined,
              isActive: (data as UpdatePatientInput).isActive,
              medicalHistory: (data as UpdatePatientInput).medicalHistory,
            },
          },
        });
      } else {
        await createPatient({
          variables: {
            input: {
              firstName: data.firstName,
              lastName: data.lastName,
              email: data.email || undefined,
              phone: data.phone || undefined,
              dateOfBirth: data.dateOfBirth,
              sex: data.sex || undefined,
              medicalRecordNumber: data.medicalRecordNumber || undefined,
            },
          },
        });
      }
    } catch (err) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} patient:`, err);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isEditMode) {
      reset();
    }
    onOpenChange(newOpen);
  };

  const handleMedicalHistoryChange = (
    field: 'conditions' | 'allergies' | 'medications' | 'surgeries',
    value: string
  ) => {
    const array = value.split(',').map(s => s.trim()).filter(Boolean);
    setValue(`medicalHistory.${field}`, array, { shouldValidate: true });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? <Edit className="h-5 w-5" /> : <User className="h-5 w-5" />}
            {isEditMode ? 'Edit Patient' : 'Add New Patient'}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? 'Update patient information and medical history'
              : 'Create a new patient record. Fields marked with * are required.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error {isEditMode ? 'updating' : 'creating'} patient</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Name Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">
                First Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="firstName"
                placeholder="John"
                {...register('firstName')}
                disabled={isSubmitting}
                aria-invalid={errors.firstName ? 'true' : 'false'}
              />
              {errors.firstName && (
                <p className="text-sm text-destructive mt-1">
                  {errors.firstName.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">
                Last Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lastName"
                placeholder="Doe"
                {...register('lastName')}
                disabled={isSubmitting}
                aria-invalid={errors.lastName ? 'true' : 'false'}
              />
              {errors.lastName && (
                <p className="text-sm text-destructive mt-1">
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          {/* Date of Birth & Sex */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Date of Birth <span className="text-destructive">*</span>
              </Label>
              <Input
                id="dateOfBirth"
                type="date"
                {...register('dateOfBirth')}
                disabled={isSubmitting}
                aria-invalid={errors.dateOfBirth ? 'true' : 'false'}
              />
              {errors.dateOfBirth && (
                <p className="text-sm text-destructive mt-1">
                  {errors.dateOfBirth.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="sex">Sex</Label>
              <Controller
                name="sex"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger aria-invalid={errors.sex ? 'true' : 'false'}>
                      <SelectValue placeholder="Select sex" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.sex && (
                <p className="text-sm text-destructive mt-1">
                  {errors.sex.message}
                </p>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="john.doe@example.com"
                {...register('email')}
                disabled={isSubmitting}
                aria-invalid={errors.email ? 'true' : 'false'}
              />
              {errors.email && (
                <p className="text-sm text-destructive mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Phone
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+12025551234"
                {...register('phone')}
                disabled={isSubmitting}
                aria-invalid={errors.phone ? 'true' : 'false'}
              />
              {errors.phone && (
                <p className="text-sm text-destructive mt-1">
                  {errors.phone.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                E.164 format (e.g., +12025551234)
              </p>
            </div>
          </div>

          {/* Medical Record Number */}
          <div className="space-y-2">
            <Label htmlFor="medicalRecordNumber" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Medical Record Number (MRN)
            </Label>
            <Input
              id="medicalRecordNumber"
              placeholder="MRN-001"
              {...register('medicalRecordNumber')}
              disabled={isSubmitting}
              aria-invalid={errors.medicalRecordNumber ? 'true' : 'false'}
            />
            {errors.medicalRecordNumber && (
              <p className="text-sm text-destructive mt-1">
                {errors.medicalRecordNumber.message}
              </p>
            )}
            {!isEditMode && (
              <p className="text-sm text-muted-foreground">
                Leave blank to auto-generate
              </p>
            )}
          </div>

          {/* Medical History (Edit Mode Only) */}
          {isEditMode && (
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="font-semibold">Medical History</h4>

              <div className="space-y-2">
                <Label htmlFor="conditions">Conditions (comma-separated)</Label>
                <Input
                  id="conditions"
                  placeholder="e.g., Hypertension, Diabetes Type 2"
                  value={(medicalHistory.conditions || []).join(', ')}
                  onChange={(e) => handleMedicalHistoryChange('conditions', e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="allergies">Allergies (comma-separated)</Label>
                <Input
                  id="allergies"
                  placeholder="e.g., Penicillin, Latex"
                  value={(medicalHistory.allergies || []).join(', ')}
                  onChange={(e) => handleMedicalHistoryChange('allergies', e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="medications">Current Medications (comma-separated)</Label>
                <Input
                  id="medications"
                  placeholder="e.g., Lisinopril 10mg daily, Metformin 500mg"
                  value={(medicalHistory.medications || []).join(', ')}
                  onChange={(e) => handleMedicalHistoryChange('medications', e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="surgeries">Past Surgeries (comma-separated)</Label>
                <Input
                  id="surgeries"
                  placeholder="e.g., Appendectomy 2015, Right ACL repair 2024"
                  value={(medicalHistory.surgeries || []).join(', ')}
                  onChange={(e) => handleMedicalHistoryChange('surgeries', e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          {/* Active Status (Edit Mode Only) */}
          {isEditMode && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-0.5">
                <Label htmlFor="isActive">Patient Status</Label>
                <p className="text-sm text-muted-foreground">
                  Inactive patients won't appear in active lists
                </p>
              </div>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="isActive"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isSubmitting}
                  />
                )}
              />
            </div>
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
              {isEditMode ? 'Save Changes' : 'Create Patient'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
