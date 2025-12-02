/**
 * Validation Schemas Index
 *
 * Exports all Zod validation schemas for use in backend and frontend.
 */

// Auth schemas
export {
  AuthenticateSchema,
  RefreshTokenSchema,
  ChangePasswordSchema,
  type AuthenticateInput,
  type RefreshTokenInput,
  type ChangePasswordInput,
} from './auth.schema.js';

// Patient schemas
export {
  USStateEnum,
  SexEnum,
  DisabilityStatusEnum,
  MedicalHistorySchema,
  CreatePatientSchema,
  UpdatePatientSchema,
  type MedicalHistory,
  type CreatePatientInput,
  type UpdatePatientInput,
} from './patient.schema.js';

// Exercise Prescription schemas
export {
  IntensityEnum,
  PrescriptionStatusEnum,
  CreateExercisePrescriptionSchema,
  UpdateExercisePrescriptionSchema,
  AddPrescribedExerciseSchema,
  UpdatePrescribedExerciseSchema,
  type CreateExercisePrescriptionInput,
  type UpdateExercisePrescriptionInput,
  type AddPrescribedExerciseInput,
  type UpdatePrescribedExerciseInput,
} from './exercise-prescription.schema.js';

// ROM Keyframe schemas
export {
  CreateROMKeyframesSchema,
  type CreateROMKeyframesInput,
} from './rom-keyframe.schema.js';

// ROM Session schemas
export {
  CreateROMSessionSchema,
  UpdateROMSessionSchema,
  type CreateROMSessionInput,
  type UpdateROMSessionInput,
} from './rom-session.schema.js';

// Exercise schemas
export {
  ExerciseCategoryEnum,
  DifficultyLevelEnum,
  CreateExerciseSchema,
  UpdateExerciseSchema,
  DeleteExerciseSchema,
  type CreateExerciseInput,
  type UpdateExerciseInput,
  type DeleteExerciseInput,
} from './exercise.schema.js';

// Appointment schemas
export {
  AppointmentStatusEnum,
  CreateAppointmentSchema,
  UpdateAppointmentSchema,
  CancelAppointmentSchema,
  type CreateAppointmentInput,
  type UpdateAppointmentInput,
  type CancelAppointmentInput,
} from './appointment.schema.js';

// Case schemas
export {
  CaseStatusEnum,
  CreateCaseSchema,
  UpdateCaseSchema,
  CloseCaseSchema,
  type CreateCaseInput,
  type UpdateCaseInput,
  type CloseCaseInput,
} from './case.schema.js';

// Organization schemas
export {
  OrganizationTypeEnum,
  UpdateOrganizationSchema,
  AcceptHipaaAgreementSchema,
  type UpdateOrganizationInput,
  type AcceptHipaaAgreementInput,
} from './organization.schema.js';

// Allergy Intolerance schemas
export {
  CriticalityEnum,
  CategoryEnum,
  ClinicalStatusEnum,
  VerificationStatusEnum,
  AllergyTypeEnum,
  ReactionSeverityEnum,
  RxNormCodeValidator,
  SnomedCodeValidator,
  CreateAllergySchema,
  UpdateAllergySchema,
  ResolveAllergySchema,
  type CreateAllergyInput,
  type UpdateAllergyInput,
  type ResolveAllergyInput,
} from './allergy-intolerance.schema.js';

// Medication schemas
export {
  MedicationStatusEnum,
  MedicationRouteEnum,
  AdherenceStatusEnum,
  RxNormCodeValidator as MedicationRxNormCodeValidator,
  CreateMedicationSchema,
  UpdateMedicationSchema,
  StopMedicationSchema,
  type CreateMedicationInput,
  type UpdateMedicationInput,
  type StopMedicationInput,
} from './medication.schema.js';

// Encounter schemas
export {
  EncounterClassEnum,
  EncounterStatusEnum,
  EncounterTypeEnum,
  CreateEncounterSchema,
  UpdateEncounterSchema,
  CompleteEncounterSchema,
  type CreateEncounterInput,
  type UpdateEncounterInput,
  type CompleteEncounterInput,
} from './encounter.schema.js';
