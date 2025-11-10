/**
 * GraphQL Queries and Mutations for Allergy Intolerances
 *
 * Matches backend schema: apps/backend/src/domains/allergy-intolerances/allergy-intolerances.schema.ts
 */

import { gql } from '@apollo/client';

// ============================================
// QUERIES
// ============================================

/**
 * Get all allergies for a patient
 */
export const GET_ALLERGIES = gql`
  query GetAllergies($patientId: ID!) {
    getAllergies(patientId: $patientId) {
      id
      organizationId
      patientId
      clinicalStatus
      verificationStatus
      type
      category
      criticality
      rxnormCode
      rxnormDisplay
      snomedCode
      snomedDisplay
      textDescription
      reactionManifestation
      reactionSeverity
      reactionDescription
      onsetDate
      lastOccurrence
      recordedBy
      recordedDate
      createdAt
      updatedAt
    }
  }
`;

/**
 * Get single allergy by ID
 */
export const GET_ALLERGY = gql`
  query GetAllergy($id: ID!) {
    getAllergy(id: $id) {
      id
      organizationId
      patientId
      clinicalStatus
      verificationStatus
      type
      category
      criticality
      rxnormCode
      rxnormDisplay
      snomedCode
      snomedDisplay
      textDescription
      reactionManifestation
      reactionSeverity
      reactionDescription
      onsetDate
      lastOccurrence
      recordedBy
      recordedDate
      createdAt
      updatedAt
    }
  }
`;

/**
 * Get active allergies only (clinicalStatus = 'active')
 */
export const GET_ACTIVE_ALLERGIES = gql`
  query GetActiveAllergies($patientId: ID!) {
    getActiveAllergies(patientId: $patientId) {
      id
      organizationId
      patientId
      clinicalStatus
      category
      criticality
      textDescription
      reactionManifestation
      reactionSeverity
      onsetDate
      createdAt
    }
  }
`;

/**
 * Get high criticality allergies (CRITICAL for patient safety warnings)
 */
export const GET_HIGH_CRITICALITY_ALLERGIES = gql`
  query GetHighCriticalityAllergies($patientId: ID!) {
    getHighCriticalityAllergies(patientId: $patientId) {
      id
      category
      criticality
      textDescription
      reactionManifestation
      reactionSeverity
      onsetDate
      clinicalStatus
    }
  }
`;

/**
 * Get allergies by category (e.g., 'medication' for prescribing safety)
 */
export const GET_ALLERGIES_BY_CATEGORY = gql`
  query GetAllergiesByCategory($patientId: ID!, $category: AllergyCategory!) {
    getAllergiesByCategory(patientId: $patientId, category: $category) {
      id
      category
      criticality
      textDescription
      reactionManifestation
      reactionSeverity
      clinicalStatus
      onsetDate
    }
  }
`;

// ============================================
// MUTATIONS
// ============================================

/**
 * Create new allergy intolerance
 */
export const CREATE_ALLERGY = gql`
  mutation CreateAllergy($input: CreateAllergyInput!) {
    createAllergy(input: $input) {
      id
      organizationId
      patientId
      clinicalStatus
      verificationStatus
      type
      category
      criticality
      rxnormCode
      rxnormDisplay
      snomedCode
      snomedDisplay
      textDescription
      reactionManifestation
      reactionSeverity
      reactionDescription
      onsetDate
      lastOccurrence
      recordedBy
      recordedDate
      createdAt
      updatedAt
    }
  }
`;

/**
 * Update existing allergy intolerance
 */
export const UPDATE_ALLERGY = gql`
  mutation UpdateAllergy($id: ID!, $input: UpdateAllergyInput!) {
    updateAllergy(id: $id, input: $input) {
      id
      organizationId
      patientId
      clinicalStatus
      verificationStatus
      type
      category
      criticality
      rxnormCode
      rxnormDisplay
      snomedCode
      snomedDisplay
      textDescription
      reactionManifestation
      reactionSeverity
      reactionDescription
      onsetDate
      lastOccurrence
      recordedBy
      recordedDate
      createdAt
      updatedAt
    }
  }
`;

/**
 * Resolve an allergy (set status to 'resolved')
 */
export const RESOLVE_ALLERGY = gql`
  mutation ResolveAllergy($input: ResolveAllergyInput!) {
    resolveAllergy(input: $input) {
      id
      clinicalStatus
      updatedAt
    }
  }
`;

/**
 * Delete allergy (soft delete - set to inactive)
 */
export const DELETE_ALLERGY = gql`
  mutation DeleteAllergy($id: ID!) {
    deleteAllergy(id: $id)
  }
`;
