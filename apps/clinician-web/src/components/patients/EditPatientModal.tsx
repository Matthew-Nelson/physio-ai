"use client";

import { useState, useEffect } from 'react';
import { useMutation } from '@apollo/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Input,
  Textarea,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@physio-ai/ui';
import { Loader2, User, Mail, Phone, Calendar, FileText, Edit } from 'lucide-react';
import { UPDATE_PATIENT_MUTATION, GET_PATIENTS, GET_PATIENT_DETAIL } from '../../lib/graphql-queries';

interface EditPatientModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: any; // Patient data to edit
}

export function EditPatientModal({ open, onOpenChange, patient }: EditPatientModalProps) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    medicalRecordNumber: '',
    isActive: true,
    medicalHistory: {
      conditions: [] as string[],
      allergies: [] as string[],
      medications: [] as string[],
      surgeries: [] as string[],
    },
  });

  // Populate form when patient changes
  useEffect(() => {
    if (patient) {
      const history = patient.medicalHistory || {};
      setFormData({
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
  }, [patient]);

  const [updatePatient, { loading, error }] = useMutation(UPDATE_PATIENT_MUTATION, {
    refetchQueries: [
      { query: GET_PATIENTS },
      { query: GET_PATIENT_DETAIL, variables: { id: patient?.id } }
    ],
    onCompleted: () => {
      onOpenChange(false);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!patient?.id) return;

    try {
      await updatePatient({
        variables: {
          id: patient.id,
          input: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            email: formData.email || undefined,
            phone: formData.phone || undefined,
            dateOfBirth: formData.dateOfBirth,
            gender: formData.gender || undefined,
            medicalRecordNumber: formData.medicalRecordNumber || undefined,
            isActive: formData.isActive,
            medicalHistory: formData.medicalHistory,
          },
        },
      });
    } catch (err) {
      console.error('Error updating patient:', err);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMedicalHistoryChange = (field: string, value: string) => {
    // Parse comma-separated values into array
    const array = value.split(',').map(s => s.trim()).filter(Boolean);
    setFormData(prev => ({
      ...prev,
      medicalHistory: {
        ...prev.medicalHistory,
        [field]: array,
      },
    }));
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

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          {/* Name Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-firstName">
                First Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-firstName"
                placeholder="John"
                value={formData.firstName}
                onChange={(e) => handleChange('firstName', e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-lastName">
                Last Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-lastName"
                placeholder="Doe"
                value={formData.lastName}
                onChange={(e) => handleChange('lastName', e.target.value)}
                required
              />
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
                value={formData.dateOfBirth}
                onChange={(e) => handleChange('dateOfBirth', e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-gender">Gender</Label>
              <Select value={formData.gender} onValueChange={(value) => handleChange('gender', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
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
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Phone
              </Label>
              <Input
                id="edit-phone"
                type="tel"
                placeholder="(555) 123-4567"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
              />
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
              value={formData.medicalRecordNumber}
              onChange={(e) => handleChange('medicalRecordNumber', e.target.value)}
            />
          </div>

          {/* Medical History */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-semibold">Medical History</h4>

            <div className="space-y-2">
              <Label htmlFor="edit-conditions">Conditions (comma-separated)</Label>
              <Input
                id="edit-conditions"
                placeholder="e.g., Hypertension, Diabetes Type 2"
                value={formData.medicalHistory.conditions.join(', ')}
                onChange={(e) => handleMedicalHistoryChange('conditions', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-allergies">Allergies (comma-separated)</Label>
              <Input
                id="edit-allergies"
                placeholder="e.g., Penicillin, Latex"
                value={formData.medicalHistory.allergies.join(', ')}
                onChange={(e) => handleMedicalHistoryChange('allergies', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-medications">Current Medications (comma-separated)</Label>
              <Input
                id="edit-medications"
                placeholder="e.g., Lisinopril 10mg daily, Metformin 500mg"
                value={formData.medicalHistory.medications.join(', ')}
                onChange={(e) => handleMedicalHistoryChange('medications', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-surgeries">Past Surgeries (comma-separated)</Label>
              <Input
                id="edit-surgeries"
                placeholder="e.g., Appendectomy 2015, Right ACL repair 2024"
                value={formData.medicalHistory.surgeries.join(', ')}
                onChange={(e) => handleMedicalHistoryChange('surgeries', e.target.value)}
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
            <Switch
              id="edit-isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => handleChange('isActive', checked)}
            />
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
              <p className="font-medium">Error updating patient</p>
              <p>{error.message}</p>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

