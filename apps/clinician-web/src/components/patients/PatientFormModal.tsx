"use client";

import { useEffect, useRef } from 'react';
import { useMutation } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  CreatePatientSchema,
  UpdatePatientSchema,
  USStateEnum,
  formatDateToISO,
  parseISODate,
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
  DatePicker,
  PhoneInput,
} from '@physio-ai/ui';
import { Loader2, User, Edit, AlertCircle } from 'lucide-react';
import {
  CREATE_PATIENT_MUTATION,
  UPDATE_PATIENT_MUTATION,
  GET_PATIENTS,
  GET_PATIENT_DETAIL,
} from '../../lib/graphql-queries';

// US States for dropdown
const US_STATES = USStateEnum.options;

/**
 * Patient type for edit mode
 * Includes all fields needed to populate the edit form
 */
interface PatientData {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email?: string;
  phone?: string;
  dateOfBirth: string;
  sex: string;
  medicalRecordNumber?: string;
  isActive?: boolean;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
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
  patient?: PatientData;
}

/**
 * Consolidated Patient Form Modal
 *
 * Handles both patient creation and editing with a single component.
 * Features:
 * - Zod validation with react-hook-form
 * - Required field indicators and validation
 * - Submit button disabled until required fields are filled
 * - Auto-focus on first field
 * - USCDI v3 compliant fields
 */
export function PatientFormModal({
  open,
  onOpenChange,
  mode,
  patient
}: PatientFormModalProps) {
  const isEditMode = mode === 'edit';
  const firstInputRef = useRef<HTMLInputElement>(null);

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
      middleName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      sex: undefined,
      medicalRecordNumber: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: undefined,
      zipCode: '',
    },
  });

  // Watch required fields to enable/disable submit button
  // These must match the Zod schema required fields:
  // - firstName: nonEmptyString (required)
  // - lastName: nonEmptyString (required)
  // - dateOfBirth: date (required, no .optional())
  // - phone: phone (required - primary contact method)
  const firstName = watch('firstName');
  const lastName = watch('lastName');
  const dateOfBirth = watch('dateOfBirth');
  const phone = watch('phone');

  // Check if all required fields have values (applies to both create and edit modes)
  const requiredFieldsFilled = Boolean(
    firstName?.trim() &&
    lastName?.trim() &&
    dateOfBirth?.trim() &&
    phone?.trim()
  );

  // Watch medical history for edit mode
  const medicalHistory = watch('medicalHistory') || {};

  // Auto-focus first input when modal opens
  useEffect(() => {
    if (open && !isEditMode) {
      // Small delay to ensure modal is rendered
      const timer = setTimeout(() => {
        firstInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [open, isEditMode]);

  // Populate form in edit mode
  useEffect(() => {
    if (isEditMode && patient) {
      const history = patient.medicalHistory || {};
      reset({
        firstName: patient.firstName || '',
        middleName: patient.middleName || '',
        lastName: patient.lastName || '',
        email: patient.email || '',
        phone: patient.phone || '',
        dateOfBirth: patient.dateOfBirth?.split('T')[0] || '',
        sex: patient.sex as CreatePatientInput['sex'] || undefined,
        medicalRecordNumber: patient.medicalRecordNumber || '',
        isActive: patient.isActive !== undefined ? patient.isActive : true,
        addressLine1: patient.addressLine1 || '',
        addressLine2: patient.addressLine2 || '',
        city: patient.city || '',
        state: patient.state as CreatePatientInput['state'] || undefined,
        zipCode: patient.zipCode || '',
        medicalHistory: {
          conditions: history.conditions || [],
          allergies: history.allergies || [],
          medications: history.medications || [],
          surgeries: history.surgeries || [],
        },
      });
    } else if (!isEditMode && open) {
      reset({
        firstName: '',
        middleName: '',
        lastName: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        sex: undefined,
        medicalRecordNumber: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: undefined,
        zipCode: '',
      });
    }
  }, [isEditMode, patient, reset, open]);

  // Mutations
  const [createPatient, { error: createError }] = useMutation(CREATE_PATIENT_MUTATION, {
    refetchQueries: [{ query: GET_PATIENTS }],
    onCompleted: (data) => {
      const patientName = `${data?.createPatient?.firstName || ''} ${data?.createPatient?.lastName || ''}`.trim();
      toast.success('Patient created successfully', {
        description: patientName || undefined,
      });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to create patient', {
        description: error.message,
      });
    },
  });

  const [updatePatient, { error: updateError }] = useMutation(UPDATE_PATIENT_MUTATION, {
    refetchQueries: [
      { query: GET_PATIENTS },
      ...(patient?.id ? [{ query: GET_PATIENT_DETAIL, variables: { id: patient.id } }] : []),
    ],
    onCompleted: () => {
      toast.success('Patient updated successfully');
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to update patient', {
        description: error.message,
      });
    },
  });

  const serverError = isEditMode ? updateError : createError;

  const onSubmit = async (data: CreatePatientInput | UpdatePatientInput) => {
    if (isEditMode) {
      if (!patient?.id) return;
      await updatePatient({
        variables: {
          id: patient.id,
          input: {
            firstName: data.firstName,
            middleName: data.middleName || undefined,
            lastName: data.lastName,
            email: data.email || undefined,
            phone: data.phone || undefined,
            dateOfBirth: data.dateOfBirth,
            sex: data.sex || undefined,
            medicalRecordNumber: data.medicalRecordNumber || undefined,
            isActive: (data as UpdatePatientInput).isActive,
            addressLine1: data.addressLine1 || undefined,
            addressLine2: data.addressLine2 || undefined,
            city: data.city || undefined,
            state: data.state || undefined,
            zipCode: data.zipCode || undefined,
            medicalHistory: (data as UpdatePatientInput).medicalHistory,
          },
        },
      });
    } else {
      await createPatient({
        variables: {
          input: {
            firstName: data.firstName,
            middleName: data.middleName || undefined,
            lastName: data.lastName,
            email: data.email || undefined,
            phone: data.phone || undefined,
            dateOfBirth: data.dateOfBirth,
            sex: data.sex || undefined,
            medicalRecordNumber: data.medicalRecordNumber || undefined,
            addressLine1: data.addressLine1 || undefined,
            addressLine2: data.addressLine2 || undefined,
            city: data.city || undefined,
            state: data.state || undefined,
            zipCode: data.zipCode || undefined,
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

  const handleMedicalHistoryChange = (
    field: 'conditions' | 'allergies' | 'medications' | 'surgeries',
    value: string
  ) => {
    const array = value.split(',').map(s => s.trim()).filter(Boolean);
    setValue(`medicalHistory.${field}`, array, { shouldValidate: true });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[600px] md:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? <Edit className="h-5 w-5" /> : <User className="h-5 w-5" />}
            {isEditMode ? 'Edit Patient' : 'Add New Patient'}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? 'Update patient information and medical history.'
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

          {/* Required Fields Notice */}
          <p className="text-sm text-muted-foreground">
            <span className="text-destructive">*</span> indicates required fields
          </p>

          {/* Name Fields */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Patient Name
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">
                  First Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  {...register('firstName')}
                  ref={(e) => {
                    register('firstName').ref(e);
                    (firstInputRef as React.MutableRefObject<HTMLInputElement | null>).current = e;
                  }}
                  disabled={isSubmitting}
                  aria-invalid={errors.firstName ? 'true' : 'false'}
                  aria-required="true"
                />
                {errors.firstName && (
                  <p className="text-sm text-destructive">{errors.firstName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="middleName">Middle Name</Label>
                <Input
                  id="middleName"
                  placeholder="Michael"
                  {...register('middleName')}
                  disabled={isSubmitting}
                  aria-invalid={errors.middleName ? 'true' : 'false'}
                />
                {errors.middleName && (
                  <p className="text-sm text-destructive">{errors.middleName.message}</p>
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
                  aria-required="true"
                />
                {errors.lastName && (
                  <p className="text-sm text-destructive">{errors.lastName.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Demographics */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Demographics
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">
                  Date of Birth <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="dateOfBirth"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      id="dateOfBirth"
                      value={parseISODate(field.value)}
                      onChange={(date) => {
                        field.onChange(date ? formatDateToISO(date) : '');
                      }}
                      placeholder="Select date of birth"
                      isDateOfBirth
                      disabled={isSubmitting}
                      aria-invalid={errors.dateOfBirth ? 'true' : 'false'}
                      aria-required="true"
                    />
                  )}
                />
                {errors.dateOfBirth && (
                  <p className="text-sm text-destructive">{errors.dateOfBirth.message}</p>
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
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.sex && (
                  <p className="text-sm text-destructive">{errors.sex.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Contact Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john.doe@example.com"
                  {...register('email')}
                  disabled={isSubmitting}
                  aria-invalid={errors.email ? 'true' : 'false'}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">
                  Phone <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="phone"
                  control={control}
                  render={({ field }) => (
                    <PhoneInput
                      id="phone"
                      value={field.value || ''}
                      onChange={field.onChange}
                      disabled={isSubmitting}
                      aria-invalid={errors.phone ? 'true' : 'false'}
                      aria-required="true"
                    />
                  )}
                />
                {errors.phone && (
                  <p className="text-sm text-destructive">{errors.phone.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Address
            </h4>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="addressLine1">Street Address</Label>
                <Input
                  id="addressLine1"
                  placeholder="123 Main Street"
                  {...register('addressLine1')}
                  disabled={isSubmitting}
                  aria-invalid={errors.addressLine1 ? 'true' : 'false'}
                />
                {errors.addressLine1 && (
                  <p className="text-sm text-destructive">{errors.addressLine1.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="addressLine2">Apartment, Suite, etc.</Label>
                <Input
                  id="addressLine2"
                  placeholder="Apt 4B"
                  {...register('addressLine2')}
                  disabled={isSubmitting}
                  aria-invalid={errors.addressLine2 ? 'true' : 'false'}
                />
                {errors.addressLine2 && (
                  <p className="text-sm text-destructive">{errors.addressLine2.message}</p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    placeholder="New York"
                    {...register('city')}
                    disabled={isSubmitting}
                    aria-invalid={errors.city ? 'true' : 'false'}
                  />
                  {errors.city && (
                    <p className="text-sm text-destructive">{errors.city.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Controller
                    name="state"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger aria-invalid={errors.state ? 'true' : 'false'}>
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent>
                          {US_STATES.map((state) => (
                            <SelectItem key={state} value={state}>
                              {state}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.state && (
                    <p className="text-sm text-destructive">{errors.state.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    placeholder="10001"
                    {...register('zipCode')}
                    disabled={isSubmitting}
                    aria-invalid={errors.zipCode ? 'true' : 'false'}
                    maxLength={10}
                  />
                  {errors.zipCode && (
                    <p className="text-sm text-destructive">{errors.zipCode.message}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Medical Record Number */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Medical Record
            </h4>
            <div className="space-y-2">
              <Label htmlFor="medicalRecordNumber">Medical Record Number (MRN)</Label>
              <Input
                id="medicalRecordNumber"
                placeholder="MRN-001"
                {...register('medicalRecordNumber')}
                disabled={isSubmitting}
                aria-invalid={errors.medicalRecordNumber ? 'true' : 'false'}
              />
              {errors.medicalRecordNumber && (
                <p className="text-sm text-destructive">{errors.medicalRecordNumber.message}</p>
              )}
              {!isEditMode && (
                <p className="text-sm text-muted-foreground">
                  Leave blank to auto-generate
                </p>
              )}
            </div>
          </div>

          {/* Medical History (Edit Mode Only) */}
          {isEditMode && (
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="font-medium">Medical History</h4>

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
            <Button
              type="submit"
              disabled={isSubmitting || !requiredFieldsFilled}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? 'Save Changes' : 'Create Patient'}
            </Button>
          </div>

          {/* Required fields hint when button is disabled */}
          {!requiredFieldsFilled && (
            <p className="text-sm text-muted-foreground text-right">
              Please fill in all required fields (First Name, Last Name, Date of Birth, Phone)
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
