/**
 * Medication GraphQL Queries and Mutations
 *
 * All GraphQL operations for medication management.
 */

import { gql } from '@apollo/client';

// ============================================
// QUERIES
// ============================================

/**
 * Get all medications for a patient
 */
export const GET_MEDICATIONS = gql`
  query GetMedications($patientId: ID!) {
    medications(patientId: $patientId) {
      id
      patientId
      status
      textDescription
      rxnormCode
      rxnormDisplay
      dosageText
      doseValue
      doseUnit
      frequencyValue
      frequencyPeriod
      frequencyPeriodUnit
      route
      effectiveStartDate
      effectiveEndDate
      indicationCode
      indicationText
      indicationConditionId
      adherenceStatus
      recordedBy
      recordedDate
      createdAt
      updatedAt
      recordedByUser {
        id
        firstName
        lastName
        email
      }
    }
  }
`;

/**
 * Get active medications for a patient (for medication reconciliation)
 */
export const GET_ACTIVE_MEDICATIONS = gql`
  query GetActiveMedications($patientId: ID!) {
    activeMedications(patientId: $patientId) {
      id
      patientId
      status
      textDescription
      rxnormCode
      rxnormDisplay
      dosageText
      doseValue
      doseUnit
      frequencyValue
      frequencyPeriod
      frequencyPeriodUnit
      route
      effectiveStartDate
      effectiveEndDate
      indicationCode
      indicationText
      indicationConditionId
      adherenceStatus
      recordedBy
      recordedDate
      createdAt
      updatedAt
      recordedByUser {
        id
        firstName
        lastName
        email
      }
    }
  }
`;

/**
 * Get single medication by ID
 */
export const GET_MEDICATION = gql`
  query GetMedication($id: ID!) {
    medication(id: $id) {
      id
      patientId
      status
      textDescription
      rxnormCode
      rxnormDisplay
      dosageText
      doseValue
      doseUnit
      frequencyValue
      frequencyPeriod
      frequencyPeriodUnit
      route
      effectiveStartDate
      effectiveEndDate
      indicationCode
      indicationText
      indicationConditionId
      adherenceStatus
      recordedBy
      recordedDate
      createdAt
      updatedAt
      recordedByUser {
        id
        firstName
        lastName
        email
      }
      patient {
        id
        firstName
        lastName
      }
    }
  }
`;

// ============================================
// MUTATIONS
// ============================================

/**
 * Create a new medication record
 */
export const CREATE_MEDICATION = gql`
  mutation CreateMedication($input: CreateMedicationInput!) {
    createMedication(input: $input) {
      id
      patientId
      status
      textDescription
      rxnormCode
      rxnormDisplay
      dosageText
      doseValue
      doseUnit
      frequencyValue
      frequencyPeriod
      frequencyPeriodUnit
      route
      effectiveStartDate
      effectiveEndDate
      indicationCode
      indicationText
      indicationConditionId
      adherenceStatus
      recordedBy
      recordedDate
      createdAt
      updatedAt
      recordedByUser {
        id
        firstName
        lastName
        email
      }
    }
  }
`;

/**
 * Update an existing medication record
 */
export const UPDATE_MEDICATION = gql`
  mutation UpdateMedication($id: ID!, $input: UpdateMedicationInput!) {
    updateMedication(id: $id, input: $input) {
      id
      patientId
      status
      textDescription
      rxnormCode
      rxnormDisplay
      dosageText
      doseValue
      doseUnit
      frequencyValue
      frequencyPeriod
      frequencyPeriodUnit
      route
      effectiveStartDate
      effectiveEndDate
      indicationCode
      indicationText
      indicationConditionId
      adherenceStatus
      recordedBy
      recordedDate
      createdAt
      updatedAt
      recordedByUser {
        id
        firstName
        lastName
        email
      }
    }
  }
`;

/**
 * Stop a medication (set status to stopped and effectiveEndDate)
 */
export const STOP_MEDICATION = gql`
  mutation StopMedication($id: ID!, $input: StopMedicationInput) {
    stopMedication(id: $id, input: $input) {
      id
      status
      effectiveEndDate
      updatedAt
    }
  }
`;
