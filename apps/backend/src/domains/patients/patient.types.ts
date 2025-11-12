/**
 * Patient Domain Types
 *
 * Type definitions for patient records and demographics.
 */

/**
 * Patient entity (domain model)
 */
export interface Patient {
  id: string;
  organizationId: string;
  userId?: string;

  // Name fields (USCDI v3)
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string; // Jr., Sr., III, MD, PhD
  previousFirstName?: string;
  previousMiddleName?: string;
  previousLastName?: string;

  // Demographics (USCDI v3)
  dateOfBirth: string;
  sex?: 'male' | 'female' | 'other' | 'unknown'; // BREAKING: renamed from 'gender'
  dateOfDeath?: string;

  // Contact
  email?: string;
  phone?: string;

  // Address (current)
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string; // 2-letter USPS code
  zipCode?: string;
  country?: string; // ISO 3166-1 alpha-2

  // Address (previous)
  previousAddressLine1?: string;
  previousAddressLine2?: string;
  previousCity?: string;
  previousState?: string;
  previousZipCode?: string;
  previousCountry?: string;

  // Language & Communication (USCDI v3)
  preferredLanguage?: string; // ISO 639-2 code
  interpreterNeeded?: boolean;

  // Race & Ethnicity (USCDI v3 - Data Class #9)
  raceCode?: string; // OMB race category code
  raceDisplay?: string;
  ethnicityCode?: string; // OMB ethnicity category code
  ethnicityDisplay?: string;
  tribalAffiliation?: string[]; // Tribal affiliation codes

  // Health Status (USCDI v3 - Data Class #10)
  disabilityStatus?: 'none' | 'mild' | 'moderate' | 'severe' | 'profound';
  disabilityDescription?: string;
  isPregnant?: boolean;
  estimatedDueDate?: string;
  pregnancyStatusLastUpdated?: string;

  // Clinical
  medicalRecordNumber?: string;
  assignedClinicianId?: string;
  medicalHistory?: Record<string, unknown>;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

/**
 * Database patient row (snake_case)
 */
export interface DbPatient {
  id: string;
  organization_id: string;
  user_id?: string;

  // Name fields (USCDI v3)
  first_name: string;
  middle_name?: string;
  last_name: string;
  suffix?: string;
  previous_first_name?: string;
  previous_middle_name?: string;
  previous_last_name?: string;

  // Demographics (USCDI v3)
  date_of_birth: string;
  sex?: 'male' | 'female' | 'other' | 'unknown'; // BREAKING: renamed from 'gender'
  date_of_death?: string;

  // Contact
  email?: string;
  phone?: string;

  // Address (current)
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;

  // Address (previous)
  previous_address_line_1?: string;
  previous_address_line_2?: string;
  previous_city?: string;
  previous_state?: string;
  previous_zip_code?: string;
  previous_country?: string;

  // Language & Communication (USCDI v3)
  preferred_language?: string;
  interpreter_needed?: boolean;

  // Race & Ethnicity (USCDI v3)
  race_code?: string;
  race_display?: string;
  ethnicity_code?: string;
  ethnicity_display?: string;
  tribal_affiliation?: string[];

  // Health Status (USCDI v3)
  disability_status?: 'none' | 'mild' | 'moderate' | 'severe' | 'profound';
  disability_description?: string;
  is_pregnant?: boolean;
  estimated_due_date?: string;
  pregnancy_status_last_updated?: string;

  // Clinical
  medical_record_number?: string;
  assigned_clinician_id?: string;
  medical_history?: Record<string, unknown>;

  // Audit
  created_at: Date;
  updated_at: Date;
  created_by?: string;
  updated_by?: string;
}

/**
 * Input for creating a patient
 */
export interface CreatePatientInput {
  // Name fields (USCDI v3)
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  previousFirstName?: string;
  previousMiddleName?: string;
  previousLastName?: string;

  // Demographics (USCDI v3)
  dateOfBirth: string;
  sex?: 'male' | 'female' | 'other' | 'unknown'; // BREAKING: renamed from 'gender'
  dateOfDeath?: string;

  // Contact
  email?: string;
  phone?: string;

  // Address (current)
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;

  // Address (previous)
  previousAddressLine1?: string;
  previousAddressLine2?: string;
  previousCity?: string;
  previousState?: string;
  previousZipCode?: string;
  previousCountry?: string;

  // Language & Communication (USCDI v3)
  preferredLanguage?: string;
  interpreterNeeded?: boolean;

  // Race & Ethnicity (USCDI v3)
  raceCode?: string;
  raceDisplay?: string;
  ethnicityCode?: string;
  ethnicityDisplay?: string;
  tribalAffiliation?: string[];

  // Health Status (USCDI v3)
  disabilityStatus?: 'none' | 'mild' | 'moderate' | 'severe' | 'profound';
  disabilityDescription?: string;
  isPregnant?: boolean;
  estimatedDueDate?: string;
  pregnancyStatusLastUpdated?: string;

  // Clinical
  medicalRecordNumber?: string;
  assignedClinicianId?: string;
  medicalHistory?: Record<string, unknown>;
}

/**
 * Input for updating a patient
 */
export interface UpdatePatientInput {
  // Name fields (USCDI v3)
  firstName?: string;
  middleName?: string;
  lastName?: string;
  suffix?: string;
  previousFirstName?: string;
  previousMiddleName?: string;
  previousLastName?: string;

  // Demographics (USCDI v3)
  dateOfBirth?: string;
  sex?: 'male' | 'female' | 'other' | 'unknown'; // BREAKING: renamed from 'gender'
  dateOfDeath?: string;

  // Contact
  email?: string;
  phone?: string;

  // Address (current)
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;

  // Address (previous)
  previousAddressLine1?: string;
  previousAddressLine2?: string;
  previousCity?: string;
  previousState?: string;
  previousZipCode?: string;
  previousCountry?: string;

  // Language & Communication (USCDI v3)
  preferredLanguage?: string;
  interpreterNeeded?: boolean;

  // Race & Ethnicity (USCDI v3)
  raceCode?: string;
  raceDisplay?: string;
  ethnicityCode?: string;
  ethnicityDisplay?: string;
  tribalAffiliation?: string[];

  // Health Status (USCDI v3)
  disabilityStatus?: 'none' | 'mild' | 'moderate' | 'severe' | 'profound';
  disabilityDescription?: string;
  isPregnant?: boolean;
  estimatedDueDate?: string;
  pregnancyStatusLastUpdated?: string;

  // Clinical
  medicalRecordNumber?: string;
  assignedClinicianId?: string;
  medicalHistory?: Record<string, unknown>;
}
