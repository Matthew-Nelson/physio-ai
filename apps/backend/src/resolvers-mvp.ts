// MVP Resolvers - Simplified for 3-role, 10-table architecture
// Matches schema-mvp.ts

import { HIPAAAuthService, AuthContext } from './auth';
import { query } from './database/db';

// ============================================
// Mapping Functions (snake_case DB → camelCase GraphQL)
// ============================================

function mapUser(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    organizationId: row.organization_id,
    licenseNumber: row.license_number,
    licenseState: row.license_state,
    licenseExpiry: row.license_expiry?.toISOString?.() || row.license_expiry,
    mfaEnabled: row.mfa_enabled,
    lastLogin: row.last_login?.toISOString?.() || row.last_login,
    isActive: row.is_active,
    hipaaTrainingCompleted: row.hipaa_training_completed,
    hipaaTrainingDate: row.hipaa_training_date?.toISOString?.() || row.hipaa_training_date,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

function mapPatient(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth?.toISOString?.() || row.date_of_birth,
    gender: row.gender,
    email: row.email,
    phone: row.phone,
    medicalRecordNumber: row.medical_record_number,
    assignedClinicianId: row.assigned_clinician_id,
    medicalHistory: row.medical_history,
    isActive: row.is_active,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
  };
}

function mapCase(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    caseNumber: row.case_number,
    patientId: row.patient_id,
    organizationId: row.organization_id,
    assignedClinicianId: row.assigned_clinician_id,
    diagnosis: row.diagnosis,
    icd10Code: row.icd_10_code,
    chiefComplaint: row.chief_complaint,
    injuryDate: row.injury_date?.toISOString?.() || row.injury_date,
    status: row.status,
    startDate: row.start_date?.toISOString?.() || row.start_date,
    endDate: row.end_date?.toISOString?.() || row.end_date,
    expectedDurationWeeks: row.expected_duration_weeks,
    patientGoals: row.patient_goals,
    functionalGoals: row.functional_goals,
    dischargeSummary: row.discharge_summary,
    outcomeStatus: row.outcome_status,
    insuranceAuthorization: row.insurance_authorization,
    authorizedVisits: row.authorized_visits,
    visitsUsed: row.visits_used,
    insuranceCaseId: row.insurance_case_id,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    closedBy: row.closed_by,
    closedAt: row.closed_at?.toISOString?.() || row.closed_at,
  };
}

function mapROMSession(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    caseId: row.case_id,
    sessionDate: row.session_date?.toISOString?.() || row.session_date,
    jointType: row.joint_type,
    flexionDegrees: row.flexion_degrees,
    extensionDegrees: row.extension_degrees,
    abductionDegrees: row.abduction_degrees,
    adductionDegrees: row.adduction_degrees,
    internalRotationDegrees: row.internal_rotation_degrees,
    externalRotationDegrees: row.external_rotation_degrees,
    keypoints: row.keypoints,
    mlAnalysis: row.ml_analysis,
    hasKeyframes: row.has_keyframes || false,
    keyframeCount: row.keyframe_count || 0,
    subjective: row.subjective,
    objective: row.objective,
    assessment: row.assessment,
    plan: row.plan,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    createdBy: row.created_by,
  };
}

function mapROMKeyframes(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    romSessionId: row.rom_session_id,
    encryptedPayload: row.encrypted_payload,
    frameCount: row.frame_count,
    durationMs: row.duration_ms,
    movementType: row.movement_type,
    peakAngle: row.peak_angle,
    avgConfidence: row.avg_confidence,
    qualityScore: row.quality_score,
    encryptionVersion: row.encryption_version,
    encryptionKeyId: row.encryption_key_id,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    updatedBy: row.updated_by,
  };
}

function mapExerciseLog(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    prescriptionId: row.prescription_id,
    patientId: row.patient_id,
    completedAt: row.completed_at?.toISOString?.() || row.completed_at,
    scheduledDate: row.scheduled_date?.toISOString?.() || row.scheduled_date,
    setsCompleted: row.sets_completed,
    repsCompleted: row.reps_completed,
    durationSeconds: row.duration_seconds,
    painLevel: row.pain_level,
    difficultyLevel: row.difficulty_level,
    notes: row.notes,
    videoUrl: row.video_url,
    videoAnalysis: row.video_analysis,
    loggedBy: row.logged_by,
    organizationId: row.organization_id,
  };
}

function mapAppointment(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    organizationId: row.organization_id,
    caseId: row.case_id,
    scheduledStart: row.scheduled_start?.toISOString?.() || row.scheduled_start,
    scheduledEnd: row.scheduled_end?.toISOString?.() || row.scheduled_end,
    actualStart: row.actual_start?.toISOString?.() || row.actual_start,
    actualEnd: row.actual_end?.toISOString?.() || row.actual_end,
    appointmentType: row.appointment_type,
    status: row.status,
    notes: row.notes,
    cancellationReason: row.cancellation_reason,
    romSessionId: row.rom_session_id,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

function mapAuditLog(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    timestamp: row.timestamp?.toISOString?.() || row.timestamp,
    userId: row.user_id,
    userRole: row.user_role,
    userEmail: row.user_email,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    organizationId: row.organization_id,
    containsPhi: row.contains_phi,
    status: row.status,
    errorMessage: row.error_message,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    requestId: row.request_id,
    hash: row.hash,
    previousHash: row.previous_hash,
    riskLevel: row.risk_level,
  };
}

// ============================================
// Exercise Prescription Mapping Functions
// ============================================

function mapExercise(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    joint: row.joint,
    movement: row.movement,
    movementType: row.movement_type,
    bodyPart: row.body_part,
    difficultyLevel: row.difficulty_level,
    equipmentNeeded: row.equipment_needed,
    instructions: row.instructions,
    precautions: row.precautions,
    contraindications: row.contraindications,
    durationMinutes: row.duration_minutes,
    organizationId: row.organization_id,
    isShared: row.is_shared,
    createdBy: row.created_by,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

function mapExercisePrescription(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    caseId: row.case_id,
    organizationId: row.organization_id,
    prescriptionName: row.prescription_name,
    startDate: row.start_date?.toISOString?.() || row.start_date,
    endDate: row.end_date?.toISOString?.() || row.end_date,
    status: row.status,
    frequencyPerWeek: row.frequency_per_week,
    notes: row.notes,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
  };
}

function mapPrescribedExercise(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    prescriptionId: row.prescription_id,
    exerciseId: row.exercise_id,
    customExerciseName: row.custom_exercise_name,
    customExerciseDescription: row.custom_exercise_description,
    customExerciseInstructions: row.custom_exercise_instructions,
    sets: row.sets,
    reps: row.reps,
    durationSeconds: row.duration_seconds,
    restSeconds: row.rest_seconds,
    intensity: row.intensity,
    clinicianNotes: row.clinician_notes,
    progressionNotes: row.progression_notes,
    orderIndex: row.order_index,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
  };
}

function mapExerciseSession(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    prescribedExerciseId: row.prescribed_exercise_id,
    patientId: row.patient_id,
    organizationId: row.organization_id,
    sessionDate: row.session_date?.toISOString?.() || row.session_date,
    completed: row.completed,
    setsCompleted: row.sets_completed,
    repsCompleted: row.reps_completed,
    durationCompletedSeconds: row.duration_completed_seconds,
    painLevel: row.pain_level,
    perceivedExertion: row.perceived_exertion,
    notes: row.notes,
    completedAt: row.completed_at?.toISOString?.() || row.completed_at,
    updatedAt: row.updated_at?.toISOString?.() || row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
  };
}

function mapExerciseProgress(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    prescribedExerciseId: row.prescribed_exercise_id,
    patientId: row.patient_id,
    organizationId: row.organization_id,
    weekNumber: row.week_number,
    weekStartDate: row.week_start_date?.toISOString?.() || row.week_start_date,
    adherencePercentage: row.adherence_percentage,
    averagePainLevel: row.average_pain_level,
    averagePerceivedExertion: row.average_perceived_exertion,
    improvementsNoted: row.improvements_noted,
    concernsRaised: row.concerns_raised,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
  };
}

function mapAuthResult(result: any) {
  // Auth service returns DbUser (snake_case) - map to GraphQL User (camelCase)
  return {
    token: result.token,
    refreshToken: result.refreshToken,
    expiresIn: result.expiresIn,
    user: mapUser(result.user),  // DbUser → GraphQL User
  };
}

export const resolvers = {
  // ============================================
  // Field Resolvers (for nested relationships)
  // ============================================
  User: {
    organization: async (parent: any) => {
      if (!parent.organizationId) return null;
      const result = await query('SELECT * FROM organizations WHERE id = $1', [parent.organizationId]);
      if (!result.rows[0]) return null;
      const org = result.rows[0];
      return {
        id: org.id,
        name: org.name,
        type: org.type,
        email: org.email,
        phone: org.phone,
        hipaaAgreed: org.hipaa_agreed,
        hipaaAgreedDate: org.hipaa_agreed_date?.toISOString?.(),
        hipaaAgreedBy: org.hipaa_agreed_by,
        createdAt: org.created_at.toISOString(),
        updatedAt: org.updated_at.toISOString(),
      };
    },
  },

  Patient: {
    organization: async (parent: any) => {
      if (!parent.organizationId) return null;
      const result = await query('SELECT * FROM organizations WHERE id = $1', [parent.organizationId]);
      if (!result.rows[0]) return null;
      const org = result.rows[0];
      return {
        id: org.id,
        name: org.name,
        type: org.type,
        email: org.email,
        phone: org.phone,
        hipaaAgreed: org.hipaa_agreed,
        hipaaAgreedDate: org.hipaa_agreed_date?.toISOString?.(),
        hipaaAgreedBy: org.hipaa_agreed_by,
        createdAt: org.created_at.toISOString(),
        updatedAt: org.updated_at.toISOString(),
      };
    },
    user: async (parent: any, _: any, context: any) => {
      if (!parent.userId) return null;
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.users.load(parent.userId);
    },
    assignedClinician: async (parent: any, _: any, context: any) => {
      if (!parent.assignedClinicianId) return null;
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.users.load(parent.assignedClinicianId);
    },
    cases: async (parent: any) => {
      const result = await query('SELECT * FROM cases WHERE patient_id = $1 ORDER BY start_date DESC', [parent.id]);
      return result.rows.map(mapCase);
    },
    activeCases: async (parent: any) => {
      const result = await query('SELECT * FROM cases WHERE patient_id = $1 AND status = $2 ORDER BY start_date DESC', [parent.id, 'ACTIVE']);
      return result.rows.map(mapCase);
    },
  },

  Case: {
    patient: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.patients.load(parent.patientId);
    },
    assignedClinician: async (parent: any, _: any, context: any) => {
      if (!parent.assignedClinicianId) return null;
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.users.load(parent.assignedClinicianId);
    },
    appointments: async (parent: any) => {
      const result = await query('SELECT * FROM appointments WHERE case_id = $1 ORDER BY scheduled_start DESC', [parent.id]);
      return result.rows.map(mapAppointment);
    },
    romSessions: async (parent: any) => {
      const result = await query('SELECT * FROM rom_sessions WHERE case_id = $1 ORDER BY session_date DESC', [parent.id]);
      return result.rows.map(mapROMSession);
    },
    exercisePrescriptions: async (parent: any) => {
      const result = await query('SELECT * FROM exercise_prescriptions WHERE case_id = $1 ORDER BY created_at DESC', [parent.id]);
      return result.rows.map(mapExercisePrescription);
    },
  },

  ROMSession: {
    patient: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.patients.load(parent.patientId);
    },
    clinician: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.users.load(parent.clinicianId);
    },
    keyframes: async (parent: any) => {
      // Only return keyframes if they exist
      if (!parent.hasKeyframes) return null;

      const result = await query(
        'SELECT * FROM rom_keyframes WHERE rom_session_id = $1 ORDER BY created_at DESC LIMIT 1',
        [parent.id]
      );
      return mapROMKeyframes(result.rows[0]);
    },
    case: async (parent: any, _: any, context: any) => {
      if (!parent.caseId) return null;
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.cases.load(parent.caseId);
    },
  },

  ExercisePrescription: {
    patient: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.patients.load(parent.patientId);
    },
    clinician: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.users.load(parent.clinicianId);
    },
    case: async (parent: any, _: any, context: any) => {
      if (!parent.caseId) return null;
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.cases.load(parent.caseId);
    },
    prescribedExercises: async (parent: any) => {
      const result = await query(
        'SELECT * FROM prescribed_exercises WHERE prescription_id = $1 ORDER BY order_index ASC',
        [parent.id]
      );
      return result.rows.map(mapPrescribedExercise);
    },
  },

  PrescribedExercise: {
    prescription: async (parent: any) => {
      const result = await query('SELECT * FROM exercise_prescriptions WHERE id = $1', [parent.prescriptionId]);
      return mapExercisePrescription(result.rows[0]);
    },
    exercise: async (parent: any) => {
      if (!parent.exerciseId) return null;
      const result = await query('SELECT * FROM exercises WHERE id = $1', [parent.exerciseId]);
      return mapExercise(result.rows[0]);
    },
    sessions: async (parent: any) => {
      const result = await query(
        'SELECT * FROM exercise_sessions WHERE prescribed_exercise_id = $1 ORDER BY session_date DESC',
        [parent.id]
      );
      return result.rows.map(mapExerciseSession);
    },
  },

  ExerciseSession: {
    prescribedExercise: async (parent: any) => {
      const result = await query('SELECT * FROM prescribed_exercises WHERE id = $1', [parent.prescribedExerciseId]);
      return mapPrescribedExercise(result.rows[0]);
    },
    patient: async (parent: any) => {
      const result = await query('SELECT * FROM patients WHERE id = $1', [parent.patientId]);
      return mapPatient(result.rows[0]);
    },
  },

  ExerciseProgress: {
    prescribedExercise: async (parent: any) => {
      const result = await query('SELECT * FROM prescribed_exercises WHERE id = $1', [parent.prescribedExerciseId]);
      return mapPrescribedExercise(result.rows[0]);
    },
    patient: async (parent: any) => {
      const result = await query('SELECT * FROM patients WHERE id = $1', [parent.patientId]);
      return mapPatient(result.rows[0]);
    },
  },

  ExerciseLog: {
    prescription: async (parent: any) => {
      const result = await query('SELECT * FROM exercise_prescriptions WHERE id = $1', [parent.prescriptionId]);
      return mapExercisePrescription(result.rows[0]);
    },
  },

  Appointment: {
    patient: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.patients.load(parent.patientId);
    },
    clinician: async (parent: any, _: any, context: any) => {
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.users.load(parent.clinicianId);
    },
    case: async (parent: any, _: any, context: any) => {
      if (!parent.caseId) return null;
      // Use DataLoader to prevent N+1 query problem
      return context.loaders.cases.load(parent.caseId);
    },
    romSession: async (parent: any) => {
      if (!parent.romSessionId) return null;
      const result = await query('SELECT * FROM rom_sessions WHERE id = $1', [parent.romSessionId]);
      return mapROMSession(result.rows[0]);
    },
  },

  Query: {
    // ========== Authentication ==========
    me: async (_: any, __: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // Fetch fresh user data from database
      const result = await query('SELECT * FROM users WHERE id = $1', [context.user.id]);

      if (!result.rows[0]) {
        throw new Error('User not found');
      }

      return mapUser(result.rows[0]);
    },

    // ========== Patients ==========
    patient: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // Patients can only view their own record
      if (context.user.role === 'PATIENT') {
        const patientResult = await query(
          'SELECT * FROM patients WHERE user_id = $1 AND id = $2',
          [context.user.id, id]
        );
        if (!patientResult.rows[0]) {
          throw new Error('Unauthorized');
        }
        return mapPatient(patientResult.rows[0]);
      }

      // Clinicians/admins can view patients in their org
      const result = await query(
        'SELECT * FROM patients WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );
      return mapPatient(result.rows[0]);
    },

    patients: async (_: any, { organizationId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      if (context.user.role === 'PATIENT') {
        throw new Error('Patients cannot list other patients');
      }

      const orgId = organizationId || context.user.organization_id;
      const result = await query(
        'SELECT * FROM patients WHERE organization_id = $1 AND is_active = true ORDER BY last_name, first_name',
        [orgId]
      );
      return result.rows.map(mapPatient);
    },

    myPatientProfile: async (_: any, __: any, context: AuthContext) => {
      if (!context.user || context.user.role !== 'PATIENT') {
        throw new Error('Only patients can access this');
      }

      const result = await query(
        'SELECT * FROM patients WHERE user_id = $1',
        [context.user.id]
      );
      return mapPatient(result.rows[0]);
    },

    // ========== Cases (Episodes of Care) ==========
    case: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        'SELECT * FROM cases WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );
      return mapCase(result.rows[0]);
    },

    cases: async (_: any, { patientId, status }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let queryText = 'SELECT * FROM cases WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      if (patientId) {
        params.push(patientId);
        queryText += ` AND patient_id = $${params.length}`;
      }

      if (status) {
        params.push(status);
        queryText += ` AND status = $${params.length}`;
      }

      queryText += ' ORDER BY start_date DESC';

      const result = await query(queryText, params);
      return result.rows.map(mapCase);
    },

    activeCases: async (_: any, { patientId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let queryText = 'SELECT * FROM cases WHERE organization_id = $1 AND status = $2';
      const params: any[] = [context.user.organization_id, 'ACTIVE'];

      if (patientId) {
        params.push(patientId);
        queryText += ` AND patient_id = $${params.length}`;
      }

      queryText += ' ORDER BY start_date DESC';

      const result = await query(queryText, params);
      return result.rows.map(mapCase);
    },

    myCases: async (_: any, __: any, context: AuthContext) => {
      if (!context.user || context.user.role !== 'PATIENT') {
        throw new Error('Only patients can access this');
      }

      const patientResult = await query(
        'SELECT id FROM patients WHERE user_id = $1',
        [context.user.id]
      );

      if (!patientResult.rows[0]) {
        return [];
      }

      const result = await query(
        'SELECT * FROM cases WHERE patient_id = $1 ORDER BY start_date DESC',
        [patientResult.rows[0].id]
      );
      return result.rows.map(mapCase);
    },

    // ========== ROM Sessions ==========
    romSession: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        'SELECT * FROM rom_sessions WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );
      return mapROMSession(result.rows[0]);
    },

    romSessions: async (_: any, { patientId, clinicianId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      if (patientId) {
        whereClause += ' AND patient_id = $2';
        params.push(patientId);
      }

      if (clinicianId) {
        whereClause += ` AND clinician_id = $${params.length + 1}`;
        params.push(clinicianId);
      }

      const result = await query(
        `SELECT * FROM rom_sessions ${whereClause} ORDER BY session_date DESC`,
        params
      );
      return result.rows.map(mapROMSession);
    },

    // ========== Exercises ==========
    exercise: async (_: any, { id }: { id: string }, context: AuthContext) => {
      const result = await query('SELECT * FROM exercises WHERE id = $1', [id]);
      return mapExercise(result.rows[0]);
    },

    exercises: async (_: any, { organizationId, category, joint, bodyPart, difficultyLevel, includeShared }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const orgId = organizationId || context.user.organization_id;

      // Build WHERE clause based on includeShared
      let whereClause = includeShared
        ? 'WHERE (organization_id = $1 OR is_shared = true)'
        : 'WHERE organization_id = $1';

      const params: any[] = [orgId];

      if (category) {
        whereClause += ` AND category = $${params.length + 1}`;
        params.push(category);
      }

      if (joint) {
        whereClause += ` AND joint = $${params.length + 1}`;
        params.push(joint);
      }

      if (bodyPart) {
        whereClause += ` AND body_part = $${params.length + 1}`;
        params.push(bodyPart);
      }

      if (difficultyLevel) {
        whereClause += ` AND difficulty_level = $${params.length + 1}`;
        params.push(difficultyLevel);
      }

      const result = await query(
        `SELECT * FROM exercises ${whereClause} ORDER BY name`,
        params
      );
      return result.rows.map(mapExercise);
    },

    sharedExercises: async (_: any, { category, joint, bodyPart, difficultyLevel }: any) => {
      let whereClause = 'WHERE is_shared = true';
      const params: any[] = [];

      if (category) {
        whereClause += ` AND category = $${params.length + 1}`;
        params.push(category);
      }

      if (joint) {
        whereClause += ` AND joint = $${params.length + 1}`;
        params.push(joint);
      }

      if (bodyPart) {
        whereClause += ` AND body_part = $${params.length + 1}`;
        params.push(bodyPart);
      }

      if (difficultyLevel) {
        whereClause += ` AND difficulty_level = $${params.length + 1}`;
        params.push(difficultyLevel);
      }

      const result = await query(
        `SELECT * FROM exercises ${whereClause} ORDER BY name`,
        params
      );
      return result.rows.map(mapExercise);
    },

    // ========== Exercise Prescriptions ==========
    exercisePrescription: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        'SELECT * FROM exercise_prescriptions WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );
      return mapExercisePrescription(result.rows[0]);
    },

    exercisePrescriptions: async (_: any, { patientId, status }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      if (patientId) {
        whereClause += ` AND patient_id = $${params.length + 1}`;
        params.push(patientId);
      }

      if (status) {
        whereClause += ` AND status = $${params.length + 1}`;
        params.push(status);
      }

      const result = await query(
        `SELECT * FROM exercise_prescriptions ${whereClause} ORDER BY start_date DESC`,
        params
      );
      return result.rows.map(mapExercisePrescription);
    },

    myExercisePrescriptions: async (_: any, __: any, context: AuthContext) => {
      if (!context.user || context.user.role !== 'PATIENT') {
        throw new Error('Only patients can access this');
      }

      // Get patient record
      const patientResult = await query(
        'SELECT id FROM patients WHERE user_id = $1',
        [context.user.id]
      );
      const patientId = patientResult.rows[0]?.id;

      if (!patientId) {
        return [];
      }

      const result = await query(
        `SELECT * FROM exercise_prescriptions
         WHERE patient_id = $1 AND status = 'active'
         ORDER BY start_date DESC`,
        [patientId]
      );
      return result.rows.map(mapExercisePrescription);
    },

    // ========== Prescribed Exercises ==========
    prescribedExercise: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        `SELECT pe.* FROM prescribed_exercises pe
         JOIN exercise_prescriptions ep ON pe.prescription_id = ep.id
         WHERE pe.id = $1 AND ep.organization_id = $2`,
        [id, context.user.organization_id]
      );
      return mapPrescribedExercise(result.rows[0]);
    },

    prescribedExercises: async (_: any, { prescriptionId }: { prescriptionId: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        `SELECT pe.* FROM prescribed_exercises pe
         JOIN exercise_prescriptions ep ON pe.prescription_id = ep.id
         WHERE pe.prescription_id = $1 AND ep.organization_id = $2
         ORDER BY pe.order_index ASC`,
        [prescriptionId, context.user.organization_id]
      );
      return result.rows.map(mapPrescribedExercise);
    },

    // ========== Exercise Sessions ==========
    exerciseSession: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        'SELECT * FROM exercise_sessions WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );
      return mapExerciseSession(result.rows[0]);
    },

    exerciseSessions: async (_: any, { prescribedExerciseId, patientId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      if (prescribedExerciseId) {
        whereClause += ` AND prescribed_exercise_id = $${params.length + 1}`;
        params.push(prescribedExerciseId);
      }

      if (patientId) {
        whereClause += ` AND patient_id = $${params.length + 1}`;
        params.push(patientId);
      }

      const result = await query(
        `SELECT * FROM exercise_sessions ${whereClause} ORDER BY session_date DESC`,
        params
      );
      return result.rows.map(mapExerciseSession);
    },

    // ========== Exercise Progress ==========
    exerciseProgress: async (_: any, { prescribedExerciseId, patientId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        `SELECT * FROM exercise_progress
         WHERE prescribed_exercise_id = $1 AND patient_id = $2 AND organization_id = $3
         ORDER BY week_start_date DESC`,
        [prescribedExerciseId, patientId, context.user.organization_id]
      );
      return result.rows.map(mapExerciseProgress);
    },

    // ========== Exercise Logs ==========
    exerciseLogs: async (_: any, { prescriptionId, patientId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      if (prescriptionId) {
        whereClause += ' AND prescription_id = $2';
        params.push(prescriptionId);
      }

      if (patientId) {
        whereClause += ` AND patient_id = $${params.length + 1}`;
        params.push(patientId);
      }

      const result = await query(
        `SELECT * FROM exercise_logs ${whereClause} ORDER BY completed_at DESC`,
        params
      );
      return result.rows.map(mapExerciseLog);
    },

    // ========== Appointments ==========
    appointment: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        'SELECT * FROM appointments WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );
      return mapAppointment(result.rows[0]);
    },

    appointments: async (_: any, { patientId, clinicianId, status }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      if (patientId) {
        whereClause += ' AND patient_id = $2';
        params.push(patientId);
      }

      if (clinicianId) {
        whereClause += ` AND clinician_id = $${params.length + 1}`;
        params.push(clinicianId);
      }

      if (status) {
        whereClause += ` AND status = $${params.length + 1}`;
        params.push(status);
      }

      const result = await query(
        `SELECT * FROM appointments ${whereClause} ORDER BY scheduled_start`,
        params
      );
      return result.rows.map(mapAppointment);
    },

    myAppointments: async (_: any, __: any, context: AuthContext) => {
      if (!context.user || context.user.role !== 'PATIENT') {
        throw new Error('Only patients can access this');
      }

      // Get patient record
      const patientResult = await query(
        'SELECT id FROM patients WHERE user_id = $1',
        [context.user.id]
      );
      const patientId = patientResult.rows[0]?.id;

      if (!patientId) {
        return [];
      }

      const result = await query(
        `SELECT * FROM appointments
         WHERE patient_id = $1
         ORDER BY scheduled_start DESC`,
        [patientId]
      );
      return result.rows.map(mapAppointment);
    },

    upcomingAppointments: async (_: any, { clinicianId }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const clinician = clinicianId || context.user.id;

      const result = await query(
        `SELECT * FROM appointments
         WHERE clinician_id = $1
         AND scheduled_start > NOW()
         AND status IN ('SCHEDULED', 'CONFIRMED')
         ORDER BY scheduled_start`,
        [clinician]
      );
      return result.rows.map(mapAppointment);
    },

    // ========== Audit Logs (HIPAA Compliance) ==========
    auditLogs: async (_: any, args: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // Only admins can view audit logs
      if (context.user.role !== 'CLINIC_ADMIN') {
        throw new Error('Only administrators can view audit logs');
      }

      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organization_id];

      // Add filters based on args
      if (args.userId) {
        whereClause += ` AND user_id = $${params.length + 1}`;
        params.push(args.userId);
      }

      if (args.action) {
        whereClause += ` AND action = $${params.length + 1}`;
        params.push(args.action);
      }

      if (args.resourceType) {
        whereClause += ` AND resource_type = $${params.length + 1}`;
        params.push(args.resourceType);
      }

      if (args.containsPhi !== undefined) {
        whereClause += ` AND contains_phi = $${params.length + 1}`;
        params.push(args.containsPhi);
      }

      if (args.riskLevel) {
        whereClause += ` AND risk_level = $${params.length + 1}`;
        params.push(args.riskLevel);
      }

      if (args.startDate) {
        whereClause += ` AND timestamp >= $${params.length + 1}`;
        params.push(args.startDate);
      }

      if (args.endDate) {
        whereClause += ` AND timestamp <= $${params.length + 1}`;
        params.push(args.endDate);
      }

      const limit = args.limit || 100;

      const result = await query(
        `SELECT * FROM audit_logs ${whereClause}
         ORDER BY timestamp DESC
         LIMIT ${limit}`,
        params
      );
      return result.rows.map(mapAuditLog);
    },
  },

  Mutation: {
    // ========== Authentication ==========
    authenticate: async (_: any, { email, password }: any) => {
      const result = await HIPAAAuthService.authenticate(email, password);
      if (!result) {
        throw new Error('Invalid credentials');
      }
      return mapAuthResult(result);
    },

    refreshToken: async (_: any, { refreshToken }: any) => {
      const result = await HIPAAAuthService.refreshToken(refreshToken);
      if (!result) {
        throw new Error('Invalid refresh token');
      }
      return result;
    },

    logout: async (_: any, __: any, context: AuthContext) => {
      // Get token from session if available
      if (context.session?.token) {
        await HIPAAAuthService.logout(context.session.token);
      }
      return true;
    },

    changePassword: async (_: any, { currentPassword, newPassword }: any, context: AuthContext) => {
      if (!context.user?.id) {
        throw new Error('Authentication required');
      }
      await HIPAAAuthService.changePassword(context.user.id, currentPassword, newPassword);
      return true;
    },

    // ========== User Management ==========
    createUser: async (_: any, { input }: any, context: AuthContext) => {
      // TODO : Add role check for user management
      // if (!context.user || context.user.role !== 'CLINIC_ADMIN') {
      //   throw new Error('Only administrators can create users');
      // }

      // Use auth service to register user (handles password hashing)
      const authResult = await HIPAAAuthService.register(
        input.email,
        input.password,
        input.name,
        input.role,
        input.organizationId
      );

      // Update additional fields if provided
      if (input.licenseNumber || input.licenseState || input.licenseExpiry) {
        await query(
          `UPDATE users
           SET license_number = $1, license_state = $2, license_expiry = $3
           WHERE id = $4`,
          [
            input.licenseNumber || null,
            input.licenseState || null,
            input.licenseExpiry || null,
            authResult.user.id,
          ]
        );
      }

      // Always fetch and map the complete user object from database
      const userResult = await query('SELECT * FROM users WHERE id = $1', [authResult.user.id]);
      return mapUser(userResult.rows[0]);
    },

    updateUser: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user || context.user.role !== 'CLINIC_ADMIN') {
        throw new Error('Only administrators can update users');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.email) {
        updates.push(`email = $${paramCounter++}`);
        values.push(input.email);
      }
      if (input.name) {
        updates.push(`name = $${paramCounter++}`);
        values.push(input.name);
      }
      if (input.licenseNumber !== undefined) {
        updates.push(`license_number = $${paramCounter++}`);
        values.push(input.licenseNumber);
      }
      if (input.licenseState !== undefined) {
        updates.push(`license_state = $${paramCounter++}`);
        values.push(input.licenseState);
      }
      if (input.licenseExpiry !== undefined) {
        updates.push(`license_expiry = $${paramCounter++}`);
        values.push(input.licenseExpiry);
      }

      if (updates.length === 0) {
        throw new Error('No fields to update');
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id);

      const result = await query(
        `UPDATE users
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter}
         RETURNING *`,
        values
      );

      return mapUser(result.rows[0]);
    },

    deactivateUser: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user || context.user.role !== 'CLINIC_ADMIN') {
        throw new Error('Only administrators can deactivate users');
      }

      await query(
        'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [id]
      );
      return true;
    },

    // ========== Patients ==========
    createPatient: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can create patients');
      }

      const result = await query(
        `INSERT INTO patients (
          organization_id, first_name, last_name, date_of_birth, gender,
          email, phone, medical_record_number, assigned_clinician_id,
          medical_history, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *`,
        [
          context.user.organization_id,
          input.firstName,
          input.lastName,
          input.dateOfBirth,
          input.gender,
          input.email,
          input.phone,
          input.medicalRecordNumber,
          input.assignedClinicianId,
          input.medicalHistory || {},
          context.user.id,
        ]
      );

      return mapPatient(result.rows[0]);
    },

    updatePatient: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can update patients');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.firstName) {
        updates.push(`first_name = $${paramCounter++}`);
        values.push(input.firstName);
      }
      if (input.lastName) {
        updates.push(`last_name = $${paramCounter++}`);
        values.push(input.lastName);
      }
      if (input.email) {
        updates.push(`email = $${paramCounter++}`);
        values.push(input.email);
      }
      if (input.phone) {
        updates.push(`phone = $${paramCounter++}`);
        values.push(input.phone);
      }
      if (input.assignedClinicianId) {
        updates.push(`assigned_clinician_id = $${paramCounter++}`);
        values.push(input.assignedClinicianId);
      }
      if (input.medicalHistory) {
        updates.push(`medical_history = $${paramCounter++}`);
        values.push(input.medicalHistory);
      }
      if (input.isActive !== undefined) {
        updates.push(`is_active = $${paramCounter++}`);
        values.push(input.isActive);
      }

      updates.push(`updated_by = $${paramCounter++}`);
      values.push(context.user.id);
      updates.push('updated_at = CURRENT_TIMESTAMP');

      values.push(id);
      values.push(context.user.organization_id);

      const result = await query(
        `UPDATE patients
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
         RETURNING *`,
        values
      );

      return mapPatient(result.rows[0]);
    },

    // ========== Cases (Episodes of Care) ==========
    createCase: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can create cases');
      }

      const result = await query(
        `INSERT INTO cases (
          patient_id, organization_id, assigned_clinician_id,
          diagnosis, icd_10_code, chief_complaint, injury_date,
          status, start_date, expected_duration_weeks,
          patient_goals, functional_goals,
          insurance_authorization, authorized_visits, insurance_case_id,
          created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *`,
        [
          input.patientId,
          context.user.organization_id,
          input.assignedClinicianId || context.user.id,
          input.diagnosis,
          input.icd10Code,
          input.chiefComplaint,
          input.injuryDate,
          'ACTIVE',
          input.startDate || new Date(),
          input.expectedDurationWeeks,
          input.patientGoals,
          input.functionalGoals,
          input.insuranceAuthorization,
          input.authorizedVisits,
          input.insuranceCaseId,
          context.user.id,
        ]
      );

      return mapCase(result.rows[0]);
    },

    updateCase: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can update cases');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.diagnosis) {
        updates.push(`diagnosis = $${paramCounter++}`);
        values.push(input.diagnosis);
      }
      if (input.icd10Code) {
        updates.push(`icd_10_code = $${paramCounter++}`);
        values.push(input.icd10Code);
      }
      if (input.chiefComplaint) {
        updates.push(`chief_complaint = $${paramCounter++}`);
        values.push(input.chiefComplaint);
      }
      if (input.injuryDate) {
        updates.push(`injury_date = $${paramCounter++}`);
        values.push(input.injuryDate);
      }
      if (input.expectedDurationWeeks) {
        updates.push(`expected_duration_weeks = $${paramCounter++}`);
        values.push(input.expectedDurationWeeks);
      }
      if (input.patientGoals) {
        updates.push(`patient_goals = $${paramCounter++}`);
        values.push(input.patientGoals);
      }
      if (input.functionalGoals) {
        updates.push(`functional_goals = $${paramCounter++}`);
        values.push(input.functionalGoals);
      }
      if (input.assignedClinicianId) {
        updates.push(`assigned_clinician_id = $${paramCounter++}`);
        values.push(input.assignedClinicianId);
      }
      if (input.status) {
        updates.push(`status = $${paramCounter++}`);
        values.push(input.status);
      }
      if (input.insuranceAuthorization) {
        updates.push(`insurance_authorization = $${paramCounter++}`);
        values.push(input.insuranceAuthorization);
      }
      if (input.authorizedVisits !== undefined) {
        updates.push(`authorized_visits = $${paramCounter++}`);
        values.push(input.authorizedVisits);
      }
      if (input.visitsUsed !== undefined) {
        updates.push(`visits_used = $${paramCounter++}`);
        values.push(input.visitsUsed);
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');

      values.push(id);
      values.push(context.user.organization_id);

      const result = await query(
        `UPDATE cases
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
         RETURNING *`,
        values
      );

      return mapCase(result.rows[0]);
    },

    closeCase: async (_: any, { id, dischargeSummary, outcomeStatus }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can close cases');
      }

      const result = await query(
        `UPDATE cases
         SET status = 'CLOSED',
             discharge_summary = $1,
             outcome_status = $2,
             end_date = CURRENT_DATE,
             closed_by = $3,
             closed_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND organization_id = $5
         RETURNING *`,
        [dischargeSummary, outcomeStatus, context.user.id, id, context.user.organization_id]
      );

      return mapCase(result.rows[0]);
    },

    // ========== ROM Sessions ==========
    createROMSession: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians can create ROM sessions');
      }

      const result = await query(
        `INSERT INTO rom_sessions (
          organization_id, patient_id, clinician_id, session_date, joint_type,
          flexion_degrees, extension_degrees, abduction_degrees, adduction_degrees,
          internal_rotation_degrees, external_rotation_degrees,
          keypoints, ml_analysis, subjective, objective, assessment, plan, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *`,
        [
          context.user.organization_id,
          input.patientId,
          context.user.id,
          input.sessionDate || new Date(),
          input.jointType,
          input.flexionDegrees,
          input.extensionDegrees,
          input.abductionDegrees,
          input.adductionDegrees,
          input.internalRotationDegrees,
          input.externalRotationDegrees,
          input.keypoints || null,
          input.mlAnalysis || null,
          input.subjective,
          input.objective,
          input.assessment,
          input.plan,
          context.user.id,
        ]
      );

      return mapROMSession(result.rows[0]);
    },

    // ========== ROM Keyframes (Encrypted Pose Data) ==========
    createROMKeyframes: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians can create ROM keyframes');
      }

      // Verify ROM session exists and belongs to this organization
      const sessionCheck = await query(
        `SELECT id, organization_id, patient_id FROM rom_sessions
         WHERE id = $1 AND organization_id = $2`,
        [input.romSessionId, context.user.organization_id]
      );

      if (sessionCheck.rows.length === 0) {
        throw new Error('ROM session not found or access denied');
      }

      // Insert encrypted keyframe data
      const result = await query(
        `INSERT INTO rom_keyframes (
          organization_id, rom_session_id, encrypted_payload,
          frame_count, duration_ms, movement_type,
          peak_angle, avg_confidence, quality_score,
          encryption_version, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *`,
        [
          context.user.organization_id,
          input.romSessionId,
          input.encryptedPayload,
          input.frameCount,
          input.durationMs,
          input.movementType,
          input.peakAngle,
          input.avgConfidence,
          input.qualityScore,
          input.encryptionVersion,
          context.user.id,
        ]
      );

      // Update ROM session to reflect keyframes
      await query(
        `UPDATE rom_sessions
         SET has_keyframes = TRUE, keyframe_count = $1
         WHERE id = $2`,
        [input.frameCount, input.romSessionId]
      );

      return mapROMKeyframes(result.rows[0]);
    },

    // ========== Exercise Management ==========
    createExercise: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can create exercises');
      }

      const result = await query(
        `INSERT INTO exercises (
          name, description, category, joint, movement, movement_type, body_part,
          difficulty_level, equipment_needed, instructions, precautions,
          contraindications, duration_minutes, is_shared, organization_id, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *`,
        [
          input.name,
          input.description,
          input.category,
          input.joint,
          input.movement,
          input.movementType,
          input.bodyPart,
          input.difficultyLevel,
          input.equipmentNeeded || [],
          input.instructions || [],
          input.precautions || [],
          input.contraindications || [],
          input.durationMinutes,
          input.isShared || false,
          context.user.organization_id,
          context.user.id,
        ]
      );

      return mapExercise(result.rows[0]);
    },

    updateExercise: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can update exercises');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.name) {
        updates.push(`name = $${paramCounter++}`);
        values.push(input.name);
      }
      if (input.description !== undefined) {
        updates.push(`description = $${paramCounter++}`);
        values.push(input.description);
      }
      if (input.category) {
        updates.push(`category = $${paramCounter++}`);
        values.push(input.category);
      }
      if (input.joint !== undefined) {
        updates.push(`joint = $${paramCounter++}`);
        values.push(input.joint);
      }
      if (input.movement !== undefined) {
        updates.push(`movement = $${paramCounter++}`);
        values.push(input.movement);
      }
      if (input.movementType !== undefined) {
        updates.push(`movement_type = $${paramCounter++}`);
        values.push(input.movementType);
      }
      if (input.bodyPart) {
        updates.push(`body_part = $${paramCounter++}`);
        values.push(input.bodyPart);
      }
      if (input.difficultyLevel) {
        updates.push(`difficulty_level = $${paramCounter++}`);
        values.push(input.difficultyLevel);
      }
      if (input.equipmentNeeded !== undefined) {
        updates.push(`equipment_needed = $${paramCounter++}`);
        values.push(input.equipmentNeeded);
      }
      if (input.instructions !== undefined) {
        updates.push(`instructions = $${paramCounter++}`);
        values.push(input.instructions);
      }
      if (input.precautions !== undefined) {
        updates.push(`precautions = $${paramCounter++}`);
        values.push(input.precautions);
      }
      if (input.contraindications !== undefined) {
        updates.push(`contraindications = $${paramCounter++}`);
        values.push(input.contraindications);
      }
      if (input.durationMinutes !== undefined) {
        updates.push(`duration_minutes = $${paramCounter++}`);
        values.push(input.durationMinutes);
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      values.push(id, context.user.organization_id);

      const result = await query(
        `UPDATE exercises
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
         RETURNING *`,
        values
      );

      return mapExercise(result.rows[0]);
    },

    deleteExercise: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can delete exercises');
      }

      await query(
        'DELETE FROM exercises WHERE id = $1 AND organization_id = $2',
        [id, context.user.organization_id]
      );

      return true;
    },

    // ========== Exercise Prescriptions ==========
    createExercisePrescription: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can create prescriptions');
      }

      const result = await query(
        `INSERT INTO exercise_prescriptions (
          organization_id, patient_id, clinician_id, case_id,
          prescription_name, start_date, end_date, status, frequency_per_week, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', $8, $9)
        RETURNING *`,
        [
          context.user.organization_id,
          input.patientId,
          context.user.id,
          input.caseId,
          input.prescriptionName,
          input.startDate || new Date(),
          input.endDate,
          input.frequencyPerWeek,
          input.notes,
        ]
      );

      return mapExercisePrescription(result.rows[0]);
    },

    updateExercisePrescription: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can update prescriptions');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.prescriptionName) {
        updates.push(`prescription_name = $${paramCounter++}`);
        values.push(input.prescriptionName);
      }
      if (input.endDate !== undefined) {
        updates.push(`end_date = $${paramCounter++}`);
        values.push(input.endDate);
      }
      if (input.frequencyPerWeek) {
        updates.push(`frequency_per_week = $${paramCounter++}`);
        values.push(input.frequencyPerWeek);
      }
      if (input.notes !== undefined) {
        updates.push(`notes = $${paramCounter++}`);
        values.push(input.notes);
      }
      if (input.status) {
        updates.push(`status = $${paramCounter++}`);
        values.push(input.status);
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      values.push(id, context.user.organization_id);

      const result = await query(
        `UPDATE exercise_prescriptions
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
         RETURNING *`,
        values
      );

      return mapExercisePrescription(result.rows[0]);
    },

    cancelExercisePrescription: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can cancel prescriptions');
      }

      const result = await query(
        `UPDATE exercise_prescriptions
         SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND organization_id = $2
         RETURNING *`,
        [id, context.user.organization_id]
      );

      return mapExercisePrescription(result.rows[0]);
    },

    completeExercisePrescription: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can complete prescriptions');
      }

      const result = await query(
        `UPDATE exercise_prescriptions
         SET status = 'completed', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND organization_id = $2
         RETURNING *`,
        [id, context.user.organization_id]
      );

      return mapExercisePrescription(result.rows[0]);
    },

    deleteExercisePrescription: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can delete prescriptions');
      }

      await query(
        `DELETE FROM exercise_prescriptions
         WHERE id = $1 AND organization_id = $2`,
        [id, context.user.organization_id]
      );

      return true;
    },

    // ========== Prescribed Exercises ==========
    addPrescribedExercise: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can add prescribed exercises');
      }

      const result = await query(
        `INSERT INTO prescribed_exercises (
          prescription_id, exercise_id, custom_exercise_name, custom_exercise_description,
          custom_exercise_instructions, sets, reps, duration_seconds, rest_seconds,
          intensity, clinician_notes, progression_notes, order_index, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *`,
        [
          input.prescriptionId,
          input.exerciseId,
          input.customExerciseName,
          input.customExerciseDescription,
          input.customExerciseInstructions,
          input.sets,
          input.reps,
          input.durationSeconds,
          input.restSeconds,
          input.intensity,
          input.clinicianNotes,
          input.progressionNotes,
          input.orderIndex,
          context.user.id,
        ]
      );

      return mapPrescribedExercise(result.rows[0]);
    },

    updatePrescribedExercise: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can update prescribed exercises');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.sets !== undefined) {
        updates.push(`sets = $${paramCounter++}`);
        values.push(input.sets);
      }
      if (input.reps !== undefined) {
        updates.push(`reps = $${paramCounter++}`);
        values.push(input.reps);
      }
      if (input.durationSeconds !== undefined) {
        updates.push(`duration_seconds = $${paramCounter++}`);
        values.push(input.durationSeconds);
      }
      if (input.restSeconds !== undefined) {
        updates.push(`rest_seconds = $${paramCounter++}`);
        values.push(input.restSeconds);
      }
      if (input.intensity !== undefined) {
        updates.push(`intensity = $${paramCounter++}`);
        values.push(input.intensity);
      }
      if (input.clinicianNotes !== undefined) {
        updates.push(`clinician_notes = $${paramCounter++}`);
        values.push(input.clinicianNotes);
      }
      if (input.progressionNotes !== undefined) {
        updates.push(`progression_notes = $${paramCounter++}`);
        values.push(input.progressionNotes);
      }
      if (input.orderIndex !== undefined) {
        updates.push(`order_index = $${paramCounter++}`);
        values.push(input.orderIndex);
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      updates.push(`updated_by = $${paramCounter++}`);
      values.push(context.user.id);

      values.push(id);

      const result = await query(
        `UPDATE prescribed_exercises
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++}
         RETURNING *`,
        values
      );

      return mapPrescribedExercise(result.rows[0]);
    },

    removePrescribedExercise: async (_: any, { id }: { id: string }, context: AuthContext) => {
      if (!context.user || context.user.role === 'PATIENT') {
        throw new Error('Only clinicians and admins can remove prescribed exercises');
      }

      await query('DELETE FROM prescribed_exercises WHERE id = $1', [id]);

      return true;
    },

    // ========== Exercise Sessions (Patient Logs) ==========
    logExerciseSession: async (_: any, { input }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const result = await query(
        `INSERT INTO exercise_sessions (
          organization_id, prescribed_exercise_id, patient_id, session_date,
          completed, sets_completed, reps_completed, duration_completed_seconds,
          pain_level, perceived_exertion, notes, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          context.user.organization_id,
          input.prescribedExerciseId,
          input.patientId || context.user.id, // Allow patients to log for themselves
          input.sessionDate || new Date(),
          input.completed,
          input.setsCompleted,
          input.repsCompleted,
          input.durationCompletedSeconds,
          input.painLevel,
          input.perceivedExertion,
          input.notes,
          context.user.id,
        ]
      );

      return mapExerciseSession(result.rows[0]);
    },

    updateExerciseSession: async (_: any, { id, input }: any, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramCounter = 1;

      if (input.completed !== undefined) {
        updates.push(`completed = $${paramCounter++}`);
        values.push(input.completed);
      }
      if (input.setsCompleted !== undefined) {
        updates.push(`sets_completed = $${paramCounter++}`);
        values.push(input.setsCompleted);
      }
      if (input.repsCompleted !== undefined) {
        updates.push(`reps_completed = $${paramCounter++}`);
        values.push(input.repsCompleted);
      }
      if (input.durationCompletedSeconds !== undefined) {
        updates.push(`duration_completed_seconds = $${paramCounter++}`);
        values.push(input.durationCompletedSeconds);
      }
      if (input.painLevel !== undefined) {
        updates.push(`pain_level = $${paramCounter++}`);
        values.push(input.painLevel);
      }
      if (input.perceivedExertion !== undefined) {
        updates.push(`perceived_exertion = $${paramCounter++}`);
        values.push(input.perceivedExertion);
      }
      if (input.notes !== undefined) {
        updates.push(`notes = $${paramCounter++}`);
        values.push(input.notes);
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      updates.push(`updated_by = $${paramCounter++}`);
      values.push(context.user.id);

      values.push(id, context.user.organization_id);

      const result = await query(
        `UPDATE exercise_sessions
         SET ${updates.join(', ')}
         WHERE id = $${paramCounter++} AND organization_id = $${paramCounter++}
         RETURNING *`,
        values
      );

      return mapExerciseSession(result.rows[0]);
    },
  },
};

