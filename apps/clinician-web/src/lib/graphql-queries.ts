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
        caseName
        status
      }
    }
  }
`;

export const SEARCH_PATIENTS = gql`
  query SearchPatients($search: String!, $limit: Int) {
    searchPatients(search: $search, limit: $limit) {
      id
      firstName
      lastName
      dateOfBirth
      medicalRecordNumber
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
        caseName
        diagnosis
        chiefComplaint
        status
        startDate
        endDate
        treatmentGoals
        primaryCoverageId
        authorizationNumber
        authorizationExpiryDate
        authorizedVisits
        visitsUsed
        createdAt
        updatedAt
      }
    }

    # Appointments (general visits - separate from ROM)
    appointments(patientId: $id) {
      id
      appointmentDate
      durationMinutes
      appointmentType
      status
      notes
      reason
      encounterId
      encounter {
        id
        periodStart
      }
      createdAt
      createdBy
      clinician {
        id
        firstName
        lastName
      }
      patient {
        id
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
        caseName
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
      caseName
      diagnosis
      chiefComplaint
      status
      startDate
      endDate
      treatmentGoals
      primaryCoverageId
      authorizationNumber
      authorizationExpiryDate
      authorizedVisits
      visitsUsed
      createdAt
      updatedAt
      createdBy
      updatedBy
    }
  }
`;

export const UPDATE_CASE_MUTATION = gql`
  mutation UpdateCase($id: ID!, $input: UpdateCaseInput!) {
    updateCase(id: $id, input: $input) {
      id
      patientId
      caseName
      diagnosis
      chiefComplaint
      status
      startDate
      endDate
      treatmentGoals
      primaryCoverageId
      authorizationNumber
      authorizationExpiryDate
      authorizedVisits
      visitsUsed
      createdAt
      updatedAt
      createdBy
      updatedBy
    }
  }
`;

export const CLOSE_CASE_MUTATION = gql`
  mutation CloseCase($id: ID!) {
    closeCase(id: $id) {
      id
      patientId
      caseName
      diagnosis
      chiefComplaint
      status
      startDate
      endDate
      treatmentGoals
      primaryCoverageId
      authorizationNumber
      authorizationExpiryDate
      authorizedVisits
      visitsUsed
      createdAt
      updatedAt
      createdBy
      updatedBy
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
      organizationId
      createdBy
      updatedBy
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
      organizationId
      createdBy
      updatedBy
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
      organizationId
      createdBy
      updatedBy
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
      organizationId
      createdBy
      updatedBy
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
      organizationId
      createdBy
      updatedBy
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isShared
      isActive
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
      bodyPart
      muscleGroups
      difficultyLevel
      instructions
      precautions
      contraindications
      videoUrl
      imageUrl
      demonstrationMediaId
      isActive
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
      description
      startDate
      endDate
      status
      frequency
      frequencyPerWeek
      durationWeeks
      generalInstructions
      completedSessions
      totalSessionsTarget
      notes
      encounterId
      createdBy
      createdAt
      updatedAt
      encounter {
        id
        periodStart
      }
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
        caseName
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
      description
      startDate
      endDate
      status
      frequency
      frequencyPerWeek
      durationWeeks
      generalInstructions
      completedSessions
      totalSessionsTarget
      notes
      encounterId
      createdBy
      createdAt
      updatedAt
      encounter {
        id
        periodStart
      }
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
        caseName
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
      description
      startDate
      endDate
      status
      frequency
      frequencyPerWeek
      durationWeeks
      generalInstructions
      completedSessions
      totalSessionsTarget
      notes
      encounterId
      createdBy
      createdAt
    }
  }
`;

export const UPDATE_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation UpdateExercisePrescription($id: ID!, $input: UpdateExercisePrescriptionInput!) {
    updateExercisePrescription(id: $id, input: $input) {
      id
      prescriptionName
      description
      endDate
      frequency
      frequencyPerWeek
      durationWeeks
      generalInstructions
      completedSessions
      totalSessionsTarget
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
        caseName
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
      appointmentDate
      durationMinutes
      appointmentType
      status
      notes
      reason
      encounterId
      encounter {
        id
        periodStart
        case {
          id
          caseName
        }
      }
      createdAt
      createdBy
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
      location {
        id
        name
      }
    }
  }
`;

export const GET_UPCOMING_APPOINTMENTS = gql`
  query GetUpcomingAppointments($clinicianId: ID) {
    upcomingAppointments(clinicianId: $clinicianId) {
      id
      appointmentDate
      durationMinutes
      appointmentType
      status
      patient {
        id
        firstName
        lastName
        medicalRecordNumber
      }
      location {
        id
        name
      }
    }
  }
`;

export const CREATE_APPOINTMENT_MUTATION = gql`
  mutation CreateAppointment($input: CreateAppointmentInput!) {
    createAppointment(input: $input) {
      id
      appointmentDate
      durationMinutes
      appointmentType
      status
      notes
      createdAt
    }
  }
`;

export const UPDATE_APPOINTMENT_MUTATION = gql`
  mutation UpdateAppointment($id: ID!, $input: UpdateAppointmentInput!) {
    updateAppointment(id: $id, input: $input) {
      id
      appointmentDate
      durationMinutes
      status
      notes
      reason
      updatedAt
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
      appointmentDate
      durationMinutes
      patient {
        firstName
        lastName
      }
    }
  }
`;

// ============================================
// ROM OBSERVATIONS QUERIES & MUTATIONS
// (New FHIR-aligned implementation - replaces ROM Sessions)
// ============================================

export const GET_ROM_OBSERVATIONS = gql`
  query GetROMObservations($patientId: ID!) {
    observationsByCategory(patientId: $patientId, category: "therapy") {
      id
      patientId
      encounterId
      category
      observationType
      status
      valueQuantity
      valueUnit
      interpretation
      bodySite
      laterality
      notes
      observationDate
      performer {
        id
        firstName
        lastName
      }
      mediaAttachments {
        id
        mediaType
        encryptedData
        contentType
        originalSizeBytes
      }
    }
  }
`;

export const GET_ROM_HISTORY = gql`
  query GetROMHistory($patientId: ID!, $movementType: String) {
    romHistory(patientId: $patientId, movementType: $movementType) {
      id
      observationType
      valueQuantity
      valueUnit
      interpretation
      bodySite
      laterality
      observationDate
      notes
      performer {
        id
        firstName
        lastName
      }
    }
  }
`;

export const GET_LATEST_ROM_BY_MOVEMENT = gql`
  query GetLatestROMByMovement($patientId: ID!) {
    latestROMByMovement(patientId: $patientId) {
      id
      observationType
      valueQuantity
      interpretation
      observationDate
    }
  }
`;

export const CREATE_ROM_OBSERVATION = gql`
  mutation CreateROMObservation($input: CreateROMObservationInput!) {
    createROMObservation(input: $input) {
      id
      patientId
      observationType
      valueQuantity
      valueUnit
      interpretation
      observationDate
    }
  }
`;

export const CREATE_ROM_ASSESSMENT = gql`
  mutation CreateROMAssessment($input: CreateROMAssessmentInput!) {
    createROMAssessment(input: $input) {
      id
      patientId
      observationType
      valueQuantity
      valueUnit
      interpretation
      bodySite
      laterality
      observationDate
      notes
    }
  }
`;

export const CREATE_ROM_KEYFRAMES_BATCH = gql`
  mutation CreateROMKeyframesBatch($input: CreateROMKeyframesBatchInput!) {
    createROMKeyframesBatch(input: $input) {
      id
      observationId
      mediaType
      contentType
      originalSizeBytes
      createdAt
    }
  }
`;

export const GET_MEDIA_ATTACHMENT = gql`
  query GetMediaAttachment($id: ID!) {
    mediaAttachment(id: $id) {
      id
      observationId
      mediaType
      contentType
      encryptedData
      encryptionAlgorithm
      originalSizeBytes
      createdAt
    }
  }
`;

export const GET_MEDIA_ATTACHMENTS_BY_OBSERVATION = gql`
  query GetMediaAttachmentsByObservation($observationId: ID!) {
    mediaAttachmentsByObservation(observationId: $observationId) {
      id
      mediaType
      contentType
      encryptedData
      encryptionAlgorithm
      originalSizeBytes
      createdAt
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

// ============================================
// ENCOUNTER QUERIES & MUTATIONS
// ============================================

export const GET_ENCOUNTERS_BY_PATIENT = gql`
  query GetEncountersByPatient($patientId: ID!) {
    encountersByPatient(patientId: $patientId) {
      id
      patientId
      encounterClass
      encounterType
      noteType
      status
      periodStart
      periodEnd
      documentationStatus
      subjective
      objective
      assessment
      plan
      signedAt
      signer {
        id
        firstName
        lastName
      }
      case {
        id
        caseName
        diagnosis
      }
      location {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_ENCOUNTER = gql`
  query GetEncounter($id: ID!) {
    encounter(id: $id) {
      id
      organizationId
      patientId
      patient {
        id
        firstName
        lastName
        dateOfBirth
      }
      encounterClass
      noteType
      status
      periodStart
      periodEnd
      subjective
      objective
      assessment
      plan
      documentationStatus
      signedAt
      signer {
        id
        firstName
        lastName
      }
      amendments {
        id
        timestamp
        authorId
        reason
        content
        author {
          id
          firstName
          lastName
        }
      }
      createdAt
      updatedAt
    }
  }
`;

export const START_ENCOUNTER_MUTATION = gql`
  mutation StartEncounter($input: CreateEncounterInput!) {
    startEncounter(input: $input) {
      id
      patientId
      noteType
      status
      periodStart
    }
  }
`;

export const UPDATE_ENCOUNTER_MUTATION = gql`
  mutation UpdateEncounter($id: ID!, $input: UpdateEncounterInput!) {
    updateEncounter(id: $id, input: $input) {
      id
      encounterClass
      encounterType
      noteType
      status
      periodStart
      periodEnd
      subjective
      objective
      assessment
      plan
      documentationStatus
      updatedAt
    }
  }
`;

export const SIGN_ENCOUNTER_MUTATION = gql`
  mutation SignEncounterDocumentation($id: ID!) {
    signEncounterDocumentation(id: $id) {
      id
      status
      documentationStatus
      signedAt
      signer {
        id
        firstName
        lastName
      }
    }
  }
`;

export const END_ENCOUNTER_SESSION_MUTATION = gql`
  mutation EndEncounterSession($id: ID!) {
    endEncounterSession(id: $id) {
      id
      status
      periodEnd
      documentationStatus
    }
  }
`;

export const COMPLETE_ENCOUNTER_MUTATION = gql`
  mutation CompleteEncounter($id: ID!) {
    completeEncounter(id: $id) {
      id
      status
      documentationStatus
      signedAt
      signer {
        id
        firstName
        lastName
      }
    }
  }
`;

export const ADD_AMENDMENT_MUTATION = gql`
  mutation AddAmendment($id: ID!, $input: AddAmendmentInput!) {
    addAmendment(id: $id, input: $input) {
      id
      status
      documentationStatus
      amendments {
        id
        timestamp
        authorId
        reason
        content
        author {
          id
          firstName
          lastName
        }
      }
    }
  }
`;

// ============================================
// DOCUMENTATION DASHBOARD QUERIES
// ============================================

export const GET_ENCOUNTERS_NEEDING_DOCUMENTATION = gql`
  query GetEncountersNeedingDocumentation($clinicianId: ID, $startDate: String, $endDate: String) {
    encountersNeedingDocumentation(clinicianId: $clinicianId, startDate: $startDate, endDate: $endDate) {
      id
      patientId
      patient {
        id
        firstName
        lastName
      }
      encounterClass
      noteType
      status
      periodStart
      periodEnd
      documentationStatus
      subjective
      objective
      assessment
      plan
      case {
        id
        diagnosis
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_MY_OPEN_ENCOUNTERS = gql`
  query GetMyOpenEncounters {
    myOpenEncounters {
      id
      patientId
      patient {
        id
        firstName
        lastName
      }
      encounterClass
      noteType
      status
      periodStart
      periodEnd
      documentationStatus
      subjective
      objective
      assessment
      plan
      case {
        id
        diagnosis
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_INCOMPLETE_ENCOUNTERS_COUNT = gql`
  query GetIncompleteEncountersCount {
    incompleteEncountersCount
  }
`;

// ============================================
// AI SOAP NOTE GENERATION
// ============================================

export const GENERATE_SOAP_NOTE_MUTATION = gql`
  mutation GenerateSoapNote($encounterId: ID!, $quickNotes: String!) {
    generateSoapNote(encounterId: $encounterId, quickNotes: $quickNotes) {
      subjective
      objective
      assessment
      plan
      metadata {
        model
        tokensUsed
        generationTimeMs
        requestId
      }
    }
  }
`;

