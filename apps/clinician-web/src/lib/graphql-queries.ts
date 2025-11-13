import { gql } from '@apollo/client';

// ============================================
// AUTHENTICATION MUTATIONS
// ============================================

export const AUTHENTICATE_MUTATION = gql`
  mutation Authenticate($email: String!, $password: String!) {
    authenticate(email: $email, password: $password) {
      user {
        id
        email
        firstName
        lastName
        role
        organizationId
        isActive
        mfaEnabled
        emailVerified
        lastLogin
        createdAt
      }
      token
      refreshToken
      expiresIn
    }
  }
`;

export const REFRESH_TOKEN_MUTATION = gql`
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      user {
        id
        email
        firstName
        lastName
        role
        organizationId
        isActive
        mfaEnabled
        emailVerified
        lastLogin
        createdAt
      }
      token
      refreshToken
      expiresIn
    }
  }
`;

export const LOGOUT_MUTATION = gql`
  mutation Logout {
    logout
  }
`;

export const CHANGE_PASSWORD_MUTATION = gql`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword)
  }
`;

// ============================================
// USER QUERIES & MUTATIONS
// ============================================

export const GET_ME = gql`
  query GetMe {
    me {
      id
      email
      firstName
      lastName
      role
      organizationId
      isActive
      mfaEnabled
      emailVerified
      lastLogin
      createdAt
      updatedAt
      organization {
        id
        name
        type
        subdomain
        email
        phone
        address
        hipaaPrivacyRuleAgreed
        hipaaPrivacyRuleAgreedDate
        hipaaSecurityRuleCompliant
        lastHipaaSecurityAuditDate
        baaSigned
        baaSignedDate
        designatedPrivacyOfficial
        designatedSecurityOfficial
      }
    }
  }
`;

export const CREATE_USER_MUTATION = gql`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      email
      firstName
      lastName
      role
      organizationId
      isActive
      createdAt
    }
  }
`;

export const UPDATE_USER_MUTATION = gql`
  mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      id
      email
      firstName
      lastName
      updatedAt
    }
  }
`;

// ============================================
// PATIENT QUERIES & MUTATIONS
// ============================================

export const GET_PATIENTS = gql`
  query GetPatients {
    patients {
      id
      firstName
      lastName
      email
      phone
      dateOfBirth
      sex
      medicalRecordNumber
      isActive
      createdAt
      updatedAt
      assignedClinicianId
      assignedClinician {
        id
        firstName
        lastName
      }
      organization {
        id
        name
      }
      activeCases {
        id
        diagnosis
        caseNumber
        status
      }
    }
  }
`;

export const GET_PATIENT = gql`
  query GetPatient($id: ID!) {
    patient(id: $id) {
      id
      firstName
      lastName
      email
      phone
      dateOfBirth
      sex
      medicalRecordNumber
      medicalHistory
      isActive
      createdAt
      updatedAt
      assignedClinicianId
      assignedClinician {
        id
        firstName
        lastName
        email
      }
      organization {
        id
        name
        type
      }
    }
  }
`;

// Get patient with all related data (for detail page)
export const GET_PATIENT_DETAIL = gql`
  query GetPatientDetail($id: ID!) {
    patient(id: $id) {
      id
      firstName
      lastName
      email
      phone
      dateOfBirth
      sex
      medicalRecordNumber
      medicalHistory
      isActive
      createdAt
      updatedAt
      assignedClinicianId
      assignedClinician {
        id
        firstName
        lastName
        email
      }
      organization {
        id
        name
        type
      }
      activeCases {
        id
        caseNumber
        diagnosis
        icd10Code
        chiefComplaint
        injuryDate
        status
        startDate
        endDate
        expectedDurationWeeks
        patientGoals
        functionalGoals
        insuranceAuthorization
        authorizedVisits
        visitsUsed
        assignedClinician {
          id
          firstName
          lastName
        }
        createdAt
      }
    }

    # Appointments (general visits - separate from ROM)
    appointments(patientId: $id) {
      id
      scheduledStart
      scheduledEnd
      actualStart
      actualEnd
      appointmentType
      status
      notes
      createdAt
      clinician {
        firstName
        lastName
      }
    }

    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments
    # Re-enable in Week 11 after implementing new observations domain
    # romSessions(patientId: $id) {
    #   id
    #   sessionDate
    #   jointType
    #   flexionDegrees
    #   extensionDegrees
    #   abductionDegrees
    #   adductionDegrees
    #   internalRotationDegrees
    #   externalRotationDegrees
    #   hasKeyframes
    #   keyframeCount
    #   subjective
    #   objective
    #   assessment
    #   plan
    #   createdAt
    #   clinician {
    #     name
    #   }
    # }

    # Exercise Prescriptions (treatment plans)
    exercisePrescriptions(patientId: $id, status: ACTIVE) {
      id
      prescriptionName
      startDate
      endDate
      status
      frequencyPerWeek
      notes
      createdAt
      clinician {
        id
        firstName
        lastName
      }
      case {
        id
        caseNumber
        diagnosis
      }
      prescribedExercises {
        id
        sets
        reps
        durationSeconds
        restSeconds
        intensity
        clinicianNotes
        orderIndex
        exercise {
          id
          name
          bodyPart
          difficultyLevel
        }
        customExerciseName
        # NOTE: sessions field not currently available in PrescribedExercise type
        # Backend schema needs to be updated to include this field
        # sessions {
        #   id
        #   sessionDate
        #   completed
        #   setsCompleted
        #   repsCompleted
        #   painLevel
        #   perceivedExertion
        # }
      }
    }
  }
`;

export const CREATE_PATIENT_MUTATION = gql`
  mutation CreatePatient($input: CreatePatientInput!) {
    createPatient(input: $input) {
      id
      firstName
      lastName
      email
      phone
      medicalRecordNumber
      assignedClinicianId
      isActive
    }
  }
`;

export const UPDATE_PATIENT_MUTATION = gql`
  mutation UpdatePatient($id: ID!, $input: UpdatePatientInput!) {
    updatePatient(id: $id, input: $input) {
      id
      firstName
      lastName
      email
      phone
      medicalRecordNumber
      assignedClinicianId
      isActive
    }
  }
`;

// ============================================
// CASE QUERIES & MUTATIONS
// ============================================

export const CREATE_CASE_MUTATION = gql`
  mutation CreateCase($input: CreateCaseInput!) {
    createCase(input: $input) {
      id
      patientId
      assignedClinicianId
      caseNumber
      diagnosis
      icd10Code
      chiefComplaint
      injuryDate
      status
      startDate
      endDate
      expectedDurationWeeks
      patientGoals
      functionalGoals
      dischargeSummary
      outcomeStatus
      insuranceAuthorization
      authorizedVisits
      visitsUsed
      insuranceCaseId
      createdAt
      updatedAt
      createdBy
      closedBy
      closedAt
    }
  }
`;

export const UPDATE_CASE_MUTATION = gql`
  mutation UpdateCase($id: ID!, $input: UpdateCaseInput!) {
    updateCase(id: $id, input: $input) {
      id
      patientId
      assignedClinicianId
      caseNumber
      diagnosis
      icd10Code
      chiefComplaint
      injuryDate
      status
      startDate
      endDate
      expectedDurationWeeks
      patientGoals
      functionalGoals
      dischargeSummary
      outcomeStatus
      insuranceAuthorization
      authorizedVisits
      visitsUsed
      insuranceCaseId
      createdAt
      updatedAt
      createdBy
      closedBy
      closedAt
    }
  }
`;

export const CLOSE_CASE_MUTATION = gql`
  mutation CloseCase($id: ID!, $dischargeSummary: String, $outcomeStatus: CaseOutcomeStatus) {
    closeCase(id: $id, dischargeSummary: $dischargeSummary, outcomeStatus: $outcomeStatus) {
      id
      patientId
      assignedClinicianId
      caseNumber
      diagnosis
      icd10Code
      chiefComplaint
      injuryDate
      status
      startDate
      endDate
      expectedDurationWeeks
      patientGoals
      functionalGoals
      dischargeSummary
      outcomeStatus
      insuranceAuthorization
      authorizedVisits
      visitsUsed
      insuranceCaseId
      createdAt
      updatedAt
      createdBy
      closedBy
      closedAt
    }
  }
`;

// ============================================
// ROM SESSION QUERIES & MUTATIONS
// TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments
// Re-enable in Week 11 after implementing new observations domain
// ============================================

/* TEMP DISABLED - Migration 006
export const GET_ROM_SESSIONS = gql`
  query GetROMSessions($patientId: ID, $clinicianId: ID) {
    romSessions(patientId: $patientId, clinicianId: $clinicianId) {
      id
      sessionDate
      jointType
      flexionDegrees
      extensionDegrees
      abductionDegrees
      adductionDegrees
      internalRotationDegrees
      externalRotationDegrees
      subjective
      objective
      assessment
      plan
      mlAnalysis
      createdAt
      patient {
        id
        firstName
        lastName
        medicalRecordNumber
      }
      clinician {
        id
        name
      }
    }
  }
`;

export const GET_ROM_SESSION = gql`
  query GetROMSession($id: ID!) {
    romSession(id: $id) {
      id
      sessionDate
      jointType
      flexionDegrees
      extensionDegrees
      abductionDegrees
      adductionDegrees
      internalRotationDegrees
      externalRotationDegrees
      keypoints
      mlAnalysis
      subjective
      objective
      assessment
      plan
      createdAt
      patient {
        id
        firstName
        lastName
        medicalRecordNumber
      }
      clinician {
        id
        name
        licenseNumber
      }
    }
  }
`;

export const CREATE_ROM_SESSION_MUTATION = gql`
  mutation CreateROMSession($input: CreateROMSessionInput!) {
    createROMSession(input: $input) {
      id
      patientId
      jointType
      sessionDate
      flexionDegrees
      extensionDegrees
      abductionDegrees
      hasKeyframes
      keyframeCount
      subjective
      objective
      assessment
      plan
      createdAt
    }
  }
`;

export const CREATE_ROM_KEYFRAMES_MUTATION = gql`
  mutation CreateROMKeyframes($input: CreateROMKeyframesInput!) {
    createROMKeyframes(input: $input) {
      id
      romSessionId
      frameCount
      durationMs
      movementType
      peakAngle
      avgConfidence
      qualityScore
      encryptionVersion
      createdAt
    }
  }
`;

export const GET_ROM_KEYFRAMES = gql`
  query GetROMKeyframes($romSessionId: ID!) {
    romKeyframes(romSessionId: $romSessionId) {
      id
      romSessionId
      encryptedPayload
      frameCount
      durationMs
      movementType
      peakAngle
      avgConfidence
      qualityScore
      encryptionVersion
      encryptionKeyId
      iv
      createdAt
    }
  }
`;
*/

// ============================================
// EXERCISE QUERIES & MUTATIONS
// ============================================

export const GET_EXERCISES = gql`
  query GetExercises {
    exercises {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      organizationId
      createdBy
      createdAt
      updatedAt
    }
  }
`;

export const GET_SHARED_EXERCISES = gql`
  query GetSharedExercises {
    sharedExercises {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      createdAt
    }
  }
`;

export const GET_EXERCISES_BY_CATEGORY = gql`
  query GetExercisesByCategory($category: ExerciseCategory!) {
    exercisesByCategory(category: $category) {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      organizationId
      createdBy
      createdAt
      updatedAt
    }
  }
`;

export const GET_EXERCISES_BY_BODY_PART = gql`
  query GetExercisesByBodyPart($bodyPart: String!) {
    exercisesByBodyPart(bodyPart: $bodyPart) {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      organizationId
      createdBy
      createdAt
      updatedAt
    }
  }
`;

export const SEARCH_EXERCISES = gql`
  query SearchExercises($searchTerm: String!) {
    searchExercises(searchTerm: $searchTerm) {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      organizationId
      createdBy
      createdAt
      updatedAt
    }
  }
`;

export const GET_EXERCISE = gql`
  query GetExercise($id: ID!) {
    exercise(id: $id) {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      organizationId
      createdBy
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_EXERCISE_MUTATION = gql`
  mutation CreateExercise($input: CreateExerciseInput!) {
    createExercise(input: $input) {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      isShared
      createdAt
    }
  }
`;

export const UPDATE_EXERCISE_MUTATION = gql`
  mutation UpdateExercise($id: ID!, $input: UpdateExerciseInput!) {
    updateExercise(id: $id, input: $input) {
      id
      name
      description
      category
      joint
      movement
      movementType
      bodyPart
      difficultyLevel
      equipmentNeeded
      instructions
      precautions
      contraindications
      durationMinutes
      updatedAt
    }
  }
`;

export const DELETE_EXERCISE_MUTATION = gql`
  mutation DeleteExercise($id: ID!) {
    deleteExercise(id: $id)
  }
`;

// ============================================
// EXERCISE PRESCRIPTION QUERIES & MUTATIONS
// ============================================

export const GET_EXERCISE_PRESCRIPTIONS = gql`
  query GetExercisePrescriptions($patientId: ID, $status: PrescriptionStatus) {
    exercisePrescriptions(patientId: $patientId, status: $status) {
      id
      prescriptionName
      startDate
      endDate
      status
      frequencyPerWeek
      notes
      createdAt
      updatedAt
      patient {
        id
        firstName
        lastName
      }
      clinician {
        id
        firstName
        lastName
      }
      case {
        id
        caseNumber
        diagnosis
      }
      prescribedExercises {
        id
        sets
        reps
        durationSeconds
        restSeconds
        intensity
        orderIndex
        exercise {
          id
          name
          bodyPart
          instructions
        }
        customExerciseName
        customExerciseDescription
      }
    }
  }
`;

export const GET_EXERCISE_PRESCRIPTION = gql`
  query GetExercisePrescription($id: ID!) {
    exercisePrescription(id: $id) {
      id
      prescriptionName
      startDate
      endDate
      status
      frequencyPerWeek
      notes
      createdAt
      updatedAt
      patient {
        id
        firstName
        lastName
      }
      clinician {
        id
        firstName
        lastName
      }
      case {
        id
        caseNumber
        diagnosis
      }
      prescribedExercises {
        id
        sets
        reps
        durationSeconds
        restSeconds
        intensity
        clinicianNotes
        progressionNotes
        orderIndex
        createdAt
        updatedAt
        exercise {
          id
          name
          description
          category
          bodyPart
          instructions
          precautions
          equipmentNeeded
          difficultyLevel
        }
        customExerciseName
        customExerciseDescription
        customExerciseInstructions
        # NOTE: sessions field not currently available in PrescribedExercise type
        # Backend schema needs to be updated to include this field
        # sessions {
        #   id
        #   sessionDate
        #   completed
        #   setsCompleted
        #   repsCompleted
        #   durationCompletedSeconds
        #   painLevel
        #   perceivedExertion
        #   notes
        # }
      }
    }
  }
`;

export const CREATE_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation CreateExercisePrescription($input: CreateExercisePrescriptionInput!) {
    createExercisePrescription(input: $input) {
      id
      prescriptionName
      startDate
      endDate
      status
      frequencyPerWeek
      notes
      createdAt
    }
  }
`;

export const UPDATE_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation UpdateExercisePrescription($id: ID!, $input: UpdateExercisePrescriptionInput!) {
    updateExercisePrescription(id: $id, input: $input) {
      id
      prescriptionName
      endDate
      frequencyPerWeek
      notes
      status
      updatedAt
    }
  }
`;

export const CANCEL_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation CancelExercisePrescription($id: ID!) {
    cancelExercisePrescription(id: $id) {
      id
      status
      updatedAt
    }
  }
`;

export const COMPLETE_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation CompleteExercisePrescription($id: ID!) {
    completeExercisePrescription(id: $id) {
      id
      status
      updatedAt
    }
  }
`;

export const DELETE_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation DeleteExercisePrescription($id: ID!) {
    deleteExercisePrescription(id: $id)
  }
`;

export const ADD_PRESCRIBED_EXERCISE_MUTATION = gql`
  mutation AddPrescribedExercise($input: AddPrescribedExerciseInput!) {
    addPrescribedExercise(input: $input) {
      id
      sets
      reps
      durationSeconds
      restSeconds
      intensity
      clinicianNotes
      orderIndex
      exercise {
        id
        name
      }
      customExerciseName
    }
  }
`;

export const UPDATE_PRESCRIBED_EXERCISE_MUTATION = gql`
  mutation UpdatePrescribedExercise($id: ID!, $input: UpdatePrescribedExerciseInput!) {
    updatePrescribedExercise(id: $id, input: $input) {
      id
      sets
      reps
      durationSeconds
      restSeconds
      intensity
      clinicianNotes
      progressionNotes
      orderIndex
      exercise {
        id
        name
        bodyPart
      }
      customExerciseName
      customExerciseDescription
    }
  }
`;

export const REMOVE_PRESCRIBED_EXERCISE_MUTATION = gql`
  mutation RemovePrescribedExercise($id: ID!) {
    removePrescribedExercise(id: $id)
  }
`;

export const LOG_EXERCISE_SESSION_MUTATION = gql`
  mutation LogExerciseSession($input: LogExerciseSessionInput!) {
    logExerciseSession(input: $input) {
      id
      sessionDate
      completed
      setsCompleted
      repsCompleted
      durationCompletedSeconds
      painLevel
      perceivedExertion
      notes
      createdAt
    }
  }
`;

export const UPDATE_EXERCISE_SESSION_MUTATION = gql`
  mutation UpdateExerciseSession($id: ID!, $input: UpdateExerciseSessionInput!) {
    updateExerciseSession(id: $id, input: $input) {
      id
      sessionDate
      completed
      setsCompleted
      repsCompleted
      durationCompletedSeconds
      painLevel
      perceivedExertion
      notes
      updatedAt
    }
  }
`;

// ============================================
// PATIENT PORTAL QUERIES
// ============================================

export const GET_MY_EXERCISE_PRESCRIPTIONS = gql`
  query GetMyExercisePrescriptions {
    myExercisePrescriptions {
      id
      prescriptionName
      startDate
      endDate
      status
      frequencyPerWeek
      notes
      createdAt
      updatedAt
      clinician {
        id
        firstName
        lastName
      }
      case {
        id
        caseNumber
        diagnosis
      }
      prescribedExercises {
        id
        sets
        reps
        durationSeconds
        restSeconds
        intensity
        clinicianNotes
        progressionNotes
        orderIndex
        createdAt
        updatedAt
        exercise {
          id
          name
          description
          category
          bodyPart
          instructions
          precautions
          equipmentNeeded
          difficultyLevel
        }
        customExerciseName
        customExerciseDescription
        customExerciseInstructions
        # NOTE: sessions field not currently available in PrescribedExercise type
        # Backend schema needs to be updated to include this field
        # sessions {
        #   id
        #   sessionDate
        #   completed
        #   setsCompleted
        #   repsCompleted
        #   durationCompletedSeconds
        #   painLevel
        #   perceivedExertion
        #   notes
        #   createdAt
        # }
      }
    }
  }
`;

// ============================================
// APPOINTMENT QUERIES & MUTATIONS
// ============================================

export const GET_APPOINTMENTS = gql`
  query GetAppointments($patientId: ID, $clinicianId: ID, $status: AppointmentStatus) {
    appointments(patientId: $patientId, clinicianId: $clinicianId, status: $status) {
      id
      scheduledStart
      scheduledEnd
      actualStart
      actualEnd
      appointmentType
      status
      notes
      createdAt
      patient {
        id
        firstName
        lastName
      }
      clinician {
        id
        firstName
        lastName
      }
    }
  }
`;

export const GET_UPCOMING_APPOINTMENTS = gql`
  query GetUpcomingAppointments($clinicianId: ID) {
    upcomingAppointments(clinicianId: $clinicianId) {
      id
      scheduledStart
      scheduledEnd
      appointmentType
      status
      patient {
        id
        firstName
        lastName
        medicalRecordNumber
      }
    }
  }
`;

export const CREATE_APPOINTMENT_MUTATION = gql`
  mutation CreateAppointment($input: CreateAppointmentInput!) {
    createAppointment(input: $input) {
      id
      scheduledStart
      scheduledEnd
      appointmentType
      status
    }
  }
`;

export const UPDATE_APPOINTMENT_MUTATION = gql`
  mutation UpdateAppointment($id: ID!, $input: UpdateAppointmentInput!) {
    updateAppointment(id: $id, input: $input) {
      id
      scheduledStart
      scheduledEnd
      status
      actualStart
      actualEnd
    }
  }
`;

// ============================================
// DASHBOARD QUERIES
// ============================================

export const GET_DASHBOARD_STATS = gql`
  query GetDashboardStats {
    patients {
      id
      isActive
    }
    # TEMP DISABLED (Migration 006): ROM refactored to observations + media_attachments
    # romSessions {
    #   id
    #   sessionDate
    # }
    upcomingAppointments {
      id
      scheduledStart
      patient {
        firstName
        lastName
      }
    }
  }
`;

// ============================================
// AUDIT LOG QUERIES (Admin Only)
// ============================================

export const GET_AUDIT_LOGS = gql`
  query GetAuditLogs(
    $userId: ID
    $action: String
    $resourceType: String
    $containsPhi: Boolean
    $riskLevel: String
    $startDate: String
    $endDate: String
    $limit: Int
  ) {
    auditLogs(
      userId: $userId
      action: $action
      resourceType: $resourceType
      containsPhi: $containsPhi
      riskLevel: $riskLevel
      startDate: $startDate
      endDate: $endDate
      limit: $limit
    ) {
      id
      timestamp
      userId
      userRole
      userEmail
      action
      resourceType
      resourceId
      containsPhi
      status
      ipAddress
      riskLevel
    }
  }
`;

