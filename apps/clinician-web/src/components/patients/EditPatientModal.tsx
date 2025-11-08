"use client";

import { useEffect } from 'react';
import { useMutation } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UpdatePatientSchema, type UpdatePatientInput } from '@physio-ai/utils';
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
import { Loader2, Mail, Phone, Calendar, FileText, Edit, AlertCircle } from 'lucide-react';
import { UPDATE_PATIENT_MUTATION, GET_PATIENTS, GET_PATIENT_DETAIL } from '../../lib/graphql-queries';

interface EditPatientModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: any; // Patient data to edit
}

export function EditPatientModal({ open, onOpenChange, patient }: EditPatientModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdatePatientInput>({
    resolver: zodResolver(UpdatePatientSchema),
    mode: 'onSubmit',           // Only validate on submit
    reValidateMode: 'onChange',  // After first submit, real-time validation
  });

  // Watch medical history to convert arrays to strings for display
  const medicalHistory = watch('medicalHistory') || {};

  // Populate form when patient changes
  useEffect(() => {
    if (patient) {
      const history = patient.medicalHistory || {};
      reset({
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        email: patient.email || '',
        phone: patient.phone || '',
        dateOfBirth: patient.dateOfBirth?.split('T')[0] || '',
        gender: patient.gender || '',
        medicalRecordNumber: patient.medicalRecordNumber || '',
        isActive: patient.isActive !== undefined ? patient.isActive : true,
        medicalHistory: {
          conditions: history.conditions || [],
          allergies: history.allergies || [],
          medications: history.medications || [],
          surgeries: history.surgeries || [],
        },
      });
    }
  }, [patient, reset]);

  const [updatePatient, { error: serverError }] = useMutation(UPDATE_PATIENT_MUTATION, {
    refetchQueries: [
      { query: GET_PATIENTS },
      { query: GET_PATIENT_DETAIL, variables: { id: patient?.id } }
    ],
    onCompleted: () => {
      onOpenChange(false);
    },
  });

  const onSubmit = async (data: UpdatePatientInput) => {
    if (!patient?.id) return;

    try {
      await updatePatient({
        variables: {
          id: patient.id,
          input: {
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email || undefined,
            phone: data.phone || undefined,
            dateOfBirth: data.dateOfBirth,
            gender: data.gender || undefined,
            medicalRecordNumber: data.medicalRecordNumber || undefined,
            isActive: data.isActive,
            medicalHistory: data.medicalHistory,
          },
        },
      });
    } catch (err) {
      console.error('Error updating patient:', err);
    }
  };

  const handleMedicalHistoryChange = (field: 'conditions' | 'allergies' | 'medications' | 'surgeries', value: string) => {
    // Parse comma-separated values into array
    const array = value.split(',').map(s => s.trim()).filter(Boolean);
    setValue(`medicalHistory.${field}`, array, { shouldValidate: true });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5" />
            Edit Patient
          </DialogTitle>
          <DialogDescription>
            Update patient information and medical history
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error updating patient</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Name Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-firstName">
                First Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-firstName"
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
              <Label htmlFor="edit-lastName">
                Last Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-lastName"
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

          {/* Date of Birth & Gender */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-dateOfBirth" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Date of Birth <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-dateOfBirth"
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
              <Label htmlFor="edit-gender">Gender</Label>
              <Controller
                name="gender"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger aria-invalid={errors.gender ? 'true' : 'false'}>
                      <SelectValue placeholder="Select gender" />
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
              {errors.gender && (
                <p className="text-sm text-destructive mt-1">
                  {errors.gender.message}
                </p>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </Label>
              <Input
                id="edit-email"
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
              <Label htmlFor="edit-phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Phone
              </Label>
              <Input
                id="edit-phone"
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
            <Label htmlFor="edit-medicalRecordNumber" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Medical Record Number (MRN)
            </Label>
            <Input
              id="edit-medicalRecordNumber"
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
          </div>

          {/* Medical History */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-semibold">Medical History</h4>

            <div className="space-y-2">
              <Label htmlFor="edit-conditions">Conditions (comma-separated)</Label>
              <Input
                id="edit-conditions"
                placeholder="e.g., Hypertension, Diabetes Type 2"
                value={(medicalHistory.conditions || []).join(', ')}
                onChange={(e) => handleMedicalHistoryChange('conditions', e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-allergies">Allergies (comma-separated)</Label>
              <Input
                id="edit-allergies"
                placeholder="e.g., Penicillin, Latex"
                value={(medicalHistory.allergies || []).join(', ')}
                onChange={(e) => handleMedicalHistoryChange('allergies', e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-medications">Current Medications (comma-separated)</Label>
              <Input
                id="edit-medications"
                placeholder="e.g., Lisinopril 10mg daily, Metformin 500mg"
                value={(medicalHistory.medications || []).join(', ')}
                onChange={(e) => handleMedicalHistoryChange('medications', e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-surgeries">Past Surgeries (comma-separated)</Label>
              <Input
                id="edit-surgeries"
                placeholder="e.g., Appendectomy 2015, Right ACL repair 2024"
                value={(medicalHistory.surgeries || []).join(', ')}
                onChange={(e) => handleMedicalHistoryChange('surgeries', e.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Active Status */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label htmlFor="edit-isActive">Patient Status</Label>
              <p className="text-sm text-muted-foreground">
                Inactive patients won't appear in active lists
              </p>
            </div>
            <Controller
              name="isActive"
              control={control}
              render={({ field }) => (
                <Switch
                  id="edit-isActive"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

