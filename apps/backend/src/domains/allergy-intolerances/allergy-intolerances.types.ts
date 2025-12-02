/**
 * AllergyIntolerance Domain Types
 *
 * Type definitions for allergy and intolerance records.
 * CRITICAL for patient safety - used to warn clinicians of high-criticality allergies.
 */

/**
 * Criticality enum (patient safety risk)
 */
export enum Criticality {
  LOW = 'low',
  HIGH = 'high',
  UNABLE_TO_ASSESS = 'unable_to_assess',
}

/**
 * Category enum (substance type)
 */
export enum AllergyCategory {
  FOOD = 'food',
  MEDICATION = 'medication',
  ENVIRONMENT = 'environment',
  BIOLOGIC = 'biologic',
}

/**
 * Clinical status enum
 */
export enum ClinicalStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  RESOLVED = 'resolved',
}

/**
 * Verification status enum
 */
export enum VerificationStatus {
  CONFIRMED = 'confirmed',
  UNCONFIRMED = 'unconfirmed',
  REFUTED = 'refuted',
}

/**
 * Reaction severity enum
 */
export enum ReactionSeverity {
  MILD = 'mild',
  MODERATE = 'moderate',
  SEVERE = 'severe',
}

/**
 * Allergy type enum
 */
export enum AllergyType {
  ALLERGY = 'allergy',
  INTOLERANCE = 'intolerance',
}

/**
 * AllergyIntolerance entity (domain model)
 */
export interface AllergyIntolerance {
  id: string;
  organizationId: string;
  patientId: string;

  // Clinical status
  clinicalStatus: ClinicalStatus;
  verificationStatus: VerificationStatus;

  // Allergy details
  type?: AllergyType;
  category: AllergyCategory;
  criticality: Criticality;

  // Substance coding
  rxnormCode?: string;
  rxnormDisplay?: string;
  snomedCode?: string;
  snomedDisplay?: string;
  textDescription: string;

  // Reaction details
  reactionManifestation?: string[];
  reactionSeverity?: ReactionSeverity;
  reactionDescription?: string;

  // Dates
  onsetDate?: string;
  lastOccurrence?: string;

  // Metadata
  recordedBy: string;
  recordedDate: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Database allergy_intolerances row (snake_case)
 */
export interface DbAllergyIntolerance {
  id: string;
  organization_id: string;
  patient_id: string;

  // Clinical status
  clinical_status: string;
  verification_status: string;

  // Allergy details
  type?: string;
  category: string;
  criticality: string;

  // Substance coding
  rxnorm_code?: string;
  rxnorm_display?: string;
  snomed_code?: string;
  snomed_display?: string;
  text_description: string;

  // Reaction details
  reaction_manifestation?: string[];
  reaction_severity?: string;
  reaction_description?: string;

  // Dates
  onset_date?: string;
  last_occurrence?: string;

  // Metadata
  recorded_by: string;
  recorded_date: Date;
  created_at: Date;
  updated_at: Date;
}

/**
 * Input for creating an allergy intolerance
 * Uses string literal types to match Zod schema inference
 */
export interface CreateAllergyInput {
  patientId: string;
  clinicalStatus?: 'active' | 'inactive' | 'resolved';
  verificationStatus?: 'confirmed' | 'unconfirmed' | 'refuted';
  type?: 'allergy' | 'intolerance';
  category: 'food' | 'medication' | 'environment' | 'biologic';
  criticality: 'low' | 'high' | 'unable_to_assess';
  rxnormCode?: string;
  rxnormDisplay?: string;
  snomedCode?: string;
  snomedDisplay?: string;
  textDescription: string;
  reactionManifestation?: string[];
  reactionSeverity?: 'mild' | 'moderate' | 'severe';
  reactionDescription?: string;
  onsetDate?: string;
  lastOccurrence?: string;
}

/**
 * Input for updating an allergy intolerance
 * Uses string literal types to match Zod schema inference
 */
export interface UpdateAllergyInput {
  clinicalStatus?: 'active' | 'inactive' | 'resolved';
  verificationStatus?: 'confirmed' | 'unconfirmed' | 'refuted';
  type?: 'allergy' | 'intolerance';
  category?: 'food' | 'medication' | 'environment' | 'biologic';
  criticality?: 'low' | 'high' | 'unable_to_assess';
  rxnormCode?: string;
  rxnormDisplay?: string;
  snomedCode?: string;
  snomedDisplay?: string;
  textDescription?: string;
  reactionManifestation?: string[];
  reactionSeverity?: 'mild' | 'moderate' | 'severe';
  reactionDescription?: string;
  onsetDate?: string;
  lastOccurrence?: string;
}

/**
 * Input for resolving an allergy (set status to 'resolved')
 */
export interface ResolveAllergyInput {
  id: string;
}
