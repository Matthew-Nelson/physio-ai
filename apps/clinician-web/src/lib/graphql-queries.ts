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
        name
        role
        organizationId
        isActive
        mfaEnabled
        lastLogin
        licenseNumber
        licenseState
        hipaaTrainingCompleted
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
        name
        role
        organizationId
        isActive
        mfaEnabled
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
      name
      role
      organizationId
      isActive
      mfaEnabled
      lastLogin
      licenseNumber
      licenseState
      licenseExpiry
      hipaaTrainingCompleted
      hipaaTrainingDate
      createdAt
      organization {
        id
        name
        type
        email
        phone
        hipaaAgreed
      }
    }
  }
`;

export const CREATE_USER_MUTATION = gql`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      email
      name
      role
      organizationId
      licenseNumber
      isActive
    }
  }
`;

export const UPDATE_USER_MUTATION = gql`
  mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      id
      email
      name
      licenseNumber
      licenseState
      licenseExpiry
    }
  }
`;

// ============================================
// PATIENT QUERIES & MUTATIONS
// ============================================

export const GET_PATIENTS = gql`
  query GetPatients($organizationId: ID) {
    patients(organizationId: $organizationId) {
      id
      firstName
      lastName
      email
      phone
      dateOfBirth
      gender
      medicalRecordNumber
      isActive
      createdAt
      updatedAt
      assignedClinicianId
      assignedClinician {
        id
        name
        licenseNumber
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
      gender
      medicalRecordNumber
      medicalHistory
      isActive
      createdAt
      updatedAt
      assignedClinicianId
      assignedClinician {
        id
        name
        email
        licenseNumber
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
      gender
      medicalRecordNumber
      medicalHistory
      isActive
      createdAt
      updatedAt
      assignedClinicianId
      assignedClinician {
        id
        name
        email
        licenseNumber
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
          name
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
        name
      }
    }

    # ROM Assessments (specific measurements)
    romSessions(patientId: $id) {
      id
      sessionDate
      jointType
      flexionDegrees
      extensionDegrees
      abductionDegrees
      adductionDegrees
      internalRotationDegrees
      externalRotationDegrees
      hasKeyframes
      keyframeCount
      keyframes {
        id
        frameCount
        durationMs
        movementType
        peakAngle
        avgConfidence
        qualityScore
        encryptedPayload
        encryptionVersion
        createdAt
      }
      subjective
      objective
      assessment
      plan
      createdAt
      clinician {
        name
      }
    }

    # Exercise Prescriptions (treatment plans)
    exercisePrescriptions(patientId: $id, isActive: true) {
      id
      sets
      reps
      durationSeconds
      frequency
      startDate
      endDate
      specialInstructions
      precautions
      isActive
      discontinuedReason
      createdAt
      exercise {
        id
        name
        bodyPart
        instructions
        videoUrl
        thumbnailUrl
      }
      clinician {
        name
      }
      logs {
        id
        completedAt
        setsCompleted
        repsCompleted
        painLevel
        difficultyLevel
        notes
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
// ROM SESSION QUERIES & MUTATIONS
// ============================================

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

// ============================================
// EXERCISE QUERIES & MUTATIONS
// ============================================

export const GET_EXERCISES = gql`
  query GetExercises($bodyPart: String, $tags: [String!]) {
    exercises(bodyPart: $bodyPart, tags: $tags) {
      id
      name
      description
      instructions
      bodyPart
      exerciseType
      difficultyLevel
      equipmentNeeded
      defaultSets
      defaultReps
      defaultDurationSeconds
      defaultFrequency
      tags
      videoUrl
      thumbnailUrl
      isPublic
    }
  }
`;

export const GET_PUBLIC_EXERCISES = gql`
  query GetPublicExercises($bodyPart: String) {
    publicExercises(bodyPart: $bodyPart) {
      id
      name
      description
      instructions
      bodyPart
      exerciseType
      difficultyLevel
      equipmentNeeded
      defaultSets
      defaultReps
      defaultFrequency
      videoUrl
      thumbnailUrl
    }
  }
`;

export const CREATE_EXERCISE_MUTATION = gql`
  mutation CreateExercise($input: CreateExerciseInput!) {
    createExercise(input: $input) {
      id
      name
      bodyPart
      instructions
      defaultSets
      defaultReps
      isPublic
    }
  }
`;

// ============================================
// EXERCISE PRESCRIPTION QUERIES & MUTATIONS
// ============================================

export const GET_EXERCISE_PRESCRIPTIONS = gql`
  query GetExercisePrescriptions($patientId: ID, $isActive: Boolean) {
    exercisePrescriptions(patientId: $patientId, isActive: $isActive) {
      id
      sets
      reps
      durationSeconds
      frequency
      startDate
      endDate
      specialInstructions
      precautions
      isActive
      createdAt
      patient {
        id
        firstName
        lastName
      }
      exercise {
        id
        name
        bodyPart
        instructions
        videoUrl
      }
      clinician {
        id
        name
      }
      logs {
        id
        completedAt
        setsCompleted
        painLevel
        difficultyLevel
      }
    }
  }
`;

export const CREATE_EXERCISE_PRESCRIPTION_MUTATION = gql`
  mutation CreateExercisePrescription($input: CreateExercisePrescriptionInput!) {
    createExercisePrescription(input: $input) {
      id
      sets
      reps
      frequency
      startDate
      specialInstructions
      isActive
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
        name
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
    romSessions {
      id
      sessionDate
    }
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

