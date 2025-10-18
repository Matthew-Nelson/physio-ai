export const typeDefs = `#graphql
  # MVP Schema for Physio AI Application

  type User {
    id: ID!
    email: String!
    primaryRole: UserRole!
    name: String!
    organizationId: String
    mfaEnabled: Boolean!
    lastLogin: String
    createdAt: String!
    updatedAt: String
  }

  type Exercise {
    id: ID!
    name: String!
    description: String
    idealAngles: [JointAngleRange]
    instructions: [String]
    cameraAngle: CameraAngle
    setupInstructions: String
    createdAt: String!
  }

  enum CameraAngle {
    SIDE_VIEW
    FRONT_VIEW
    ANGLED_VIEW
  }

  type ExerciseSession {
    id: ID!
    userId: ID!
    exerciseId: ID!
    performedAt: String!
    repCount: Int!
    averageFormScore: Float!
    jointMetrics: [JointMetric]
    feedback: [String]
    duration: Int # in seconds
    keyframeMoments: [KeyframeMoment]
    createdAt: String!
  }

type KeyframeMoment {
  timestamp: Float!
  frameImage: String!
  frameWidth: Int!
  frameHeight: Int!
  keypoints: [Keypoint!]!
  momentType: MomentType!
  formScore: Float!
  feedback: [String!]!
}

  type Keypoint {
    x: Float!
    y: Float!
    z: Float!
    visibility: Float!
  }

  enum MomentType {
    REP_START
    REP_BOTTOM
    REP_TOP
  }

  type JointMetric {
    joint: String!
    angle: Float!
    timestamp: Float!
  }

  type JointAngleRange {
    joint: String!
    min: Float!
    max: Float!
    description: String
  }

  enum UserRole {
    SYSTEM_ADMIN
    COMPLIANCE_OFFICER
    AUDITOR
    ORGANIZATION_ADMIN
    CLINIC_DIRECTOR
    QUALITY_MANAGER
    PHYSICAL_THERAPIST
    PHYSICAL_THERAPIST_ASSISTANT
    OCCUPATIONAL_THERAPIST
    PHYSICIAN
    STUDENT_CLINICIAN
    HIPAA_OFFICER
    EXTERNAL_AUDITOR
    LEGAL_COUNSEL
    PATIENT
    PATIENT_GUARDIAN
  }

  # Clinical data types
  type ROMAssessment {
    id: ID!
    patientId: ID!
    clinicianId: ID!
    appointmentId: ID
    organizationId: ID!
    startedAt: String!
    completedAt: String
    status: ROMAssessmentStatus!
    jointMeasurements: [JointMeasurement!]!
    romResults: [ROMResult!]!
    aiAnalysis: AIAnalysis
    createdAt: String!
    updatedAt: String
  }

  type JointMeasurement {
    id: ID!
    romAssessmentId: ID!
    joint: String!
    angle: Float!
    timestamp: Float!
    quality: Float!
    createdAt: String!
  }

  type ROMResult {
    id: ID!
    romAssessmentId: ID!
    joint: String!
    flexion: Float
    extension: Float
    rangeOfMotion: Float!
    normalRangeMin: Float!
    normalRangeMax: Float!
    deviation: Float
    grade: ROMGrade!
    createdAt: String!
  }

  type SOAPNote {
    id: ID!
    patientId: ID!
    clinicianId: ID!
    appointmentId: ID
    romAssessmentId: ID
    organizationId: ID!
    subjective: String!
    objective: String!
    assessment: String!
    plan: String!
    aiGenerated: Boolean!
    aiSuggestions: [String!]
    aiConfidence: Float
    createdAt: String!
    updatedAt: String
  }

  type Appointment {
    id: ID!
    patientId: ID!
    clinicianId: ID!
    organizationId: ID!
    scheduledAt: String!
    duration: Int!
    status: AppointmentStatus!
    type: AppointmentType!
    notes: String
    location: String
    roomNumber: String
    createdAt: String!
    updatedAt: String
  }

  type AIAnalysis {
    id: ID!
    romAssessmentId: ID!
    summary: String!
    insights: [String!]!
    recommendations: [String!]!
    confidence: Float!
    generatedAt: String!
  }

  # Enums
  enum ROMAssessmentStatus {
    IN_PROGRESS
    COMPLETED
    CANCELLED
  }

  enum ROMGrade {
    NORMAL
    MILD_RESTRICTION
    MODERATE_RESTRICTION
    SEVERE_RESTRICTION
  }

  enum AppointmentStatus {
    SCHEDULED
    IN_PROGRESS
    COMPLETED
    CANCELLED
    NO_SHOW
  }

  enum AppointmentType {
    INITIAL_CONSULTATION
    FOLLOW_UP
    ROM_ASSESSMENT
    TREATMENT
    EVALUATION
  }

  # Feature Gating Types
  type PlatformFeatures {
    patient_records_emr: Boolean!
    exercise_prescription: Boolean!
    clinician_dashboard: Boolean!
    scheduling: Boolean!
    patient_calendar_dashboard: Boolean!
    billing: Boolean!
    insurance_interfacing: Boolean!
    rom_analysis: Boolean!
    soap_notes: Boolean!
    session_summaries: Boolean!
  }

  type FeatureInfo {
    name: String!
    description: String!
    category: String!
  }

  type OnboardingProgress {
    current_step: Int!
    completed_steps: [Int!]!
    onboarding_data: String!
    is_completed: Boolean!
    started_at: String!
    completed_at: String
  }

  type MutationResult {
    success: Boolean!
    message: String
  }

  input PlatformFeaturesInput {
    patient_records_emr: Boolean!
    exercise_prescription: Boolean!
    clinician_dashboard: Boolean!
    scheduling: Boolean!
    patient_calendar_dashboard: Boolean!
    billing: Boolean!
    insurance_interfacing: Boolean!
    rom_analysis: Boolean!
    soap_notes: Boolean!
    session_summaries: Boolean!
  }

  input OnboardingDataInput {
    organization_name: String!
    organization_type: String!
    selected_features: PlatformFeaturesInput!
    roles: [RoleInput!]!
    admin_user: AdminUserInput!
  }

  input RoleInput {
    name: String!
    description: String!
    permissions: String!
  }

  input AdminUserInput {
    email: String!
    first_name: String!
    last_name: String!
    password: String!
  }

  type Query {
    me: User
    exercises: [Exercise]
    sessions(userId: ID): [ExerciseSession]
    session(id: ID!): ExerciseSession

    # Feature Gating Queries
    userFeatures: PlatformFeatures!
    canAccessFeature(feature: String!, action: String): Boolean!
    onboardingProgress: OnboardingProgress!
    availableFeatures: [FeatureInfo!]!
  }

  type Mutation {
    # HIPAA-compliant authentication
    authenticate(email: String!, password: String!, ipAddress: String, userAgent: String): AuthResult
    authenticateWithMFA(email: String!, password: String!, totpCode: String!, ipAddress: String, userAgent: String): AuthResult
    refreshToken(refreshToken: String!, ipAddress: String, userAgent: String): AuthResult
    logout(token: String!, ipAddress: String, userAgent: String): Boolean

    # User management
    createUser(input: CreateUserInput!): User
    updateUser(input: UpdateUserInput!): User
    changePassword(currentPassword: String!, newPassword: String!, ipAddress: String, userAgent: String): Boolean

    # MFA management
    generateMFASecret: MFASecret
    enableMFA(secret: String!, totpCode: String!): Boolean
    disableMFA(currentPassword: String!): Boolean

    # Clinical data management
    createROMAssessment(input: CreateROMAssessmentInput!): ROMAssessment
    updateROMAssessment(input: UpdateROMAssessmentInput!): ROMAssessment
    createSOAPNote(input: CreateSOAPNoteInput!): SOAPNote
    createAppointment(input: CreateAppointmentInput!): Appointment

    # Feature Gating Mutations
    updateOrganizationFeatures(features: PlatformFeaturesInput!, subscriptionTier: String): MutationResult!
    setUserFeatureOverride(userId: ID!, feature: String!, isEnabled: Boolean!, reason: String, expiresAt: String): MutationResult!
    updateOnboardingProgress(step: Int!, data: String!, isCompleted: Boolean): MutationResult!
    completeOnboarding(onboardingData: OnboardingDataInput!): MutationResult!
  }


  # HIPAA-compliant authentication
  type AuthResult {
    user: User!
    token: String!
    refreshToken: String!
    expiresIn: Int!
  }

  type MFASecret {
    secret: String!
    qrCodeUrl: String!
    backupCodes: [String!]!
  }

  input CreateROMAssessmentInput {
    patientId: ID!
    appointmentId: ID
    jointMeasurements: [JointMeasurementInput!]!
    romResults: [ROMResultInput!]!
    keypoints: [KeypointInput!]!
  }

  input UpdateROMAssessmentInput {
    id: ID!
    status: ROMAssessmentStatus
    aiAnalysis: AIAnalysisInput
  }

  input CreateSOAPNoteInput {
    appointmentId: ID!
    patientId: ID!
    subjective: String!
    objective: String!
    assessment: String!
    plan: String!
    aiGenerated: Boolean
  }

  input CreateAppointmentInput {
    patientId: ID!
    scheduledAt: String!
    duration: Int!
    type: AppointmentType!
    notes: String
  }

  input JointMetricInput {
    joint: String!
    angle: Float!
    timestamp: Float!
  }

  # Additional input types for clinical data
  input JointMeasurementInput {
    joint: String!
    angle: Float!
    timestamp: Float!
    quality: Float!
  }

  input ROMResultInput {
    joint: String!
    flexion: Float
    extension: Float
    rangeOfMotion: Float!
    normalRangeMin: Float!
    normalRangeMax: Float!
    deviation: Float
    grade: ROMGrade!
  }

  input KeypointInput {
    x: Float!
    y: Float!
    z: Float!
    visibility: Float!
  }

  input AIAnalysisInput {
    summary: String!
    insights: [String!]!
    recommendations: [String!]!
    confidence: Float!
  }

  input CreateUserInput {
    email: String!
    name: String!
    primaryRole: UserRole!
    organizationId: String
    password: String
  }

  input UpdateUserInput {
    id: ID!
    name: String
    email: String
  }
`;

// Mock data for MVP development
const users = [
  {
    id: '1',
    email: 'therapist@example.com',
    primaryRole: 'PHYSICAL_THERAPIST',
    name: 'Dr. Sarah Johnson',
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    email: 'patient@example.com',
    primaryRole: 'PATIENT',
    name: 'John Doe',
    createdAt: new Date().toISOString(),
  },
];

const exercises = [
  {
    id: '1',
    name: 'Squat',
    description: 'Basic bodyweight squat exercise',
    cameraAngle: 'SIDE_VIEW',
    setupInstructions: 'Place your phone to your side at hip height, about 6-8 feet away. Make sure your full body is visible from head to toe. Face perpendicular to the camera.',
    idealAngles: [
      {
        joint: 'knee',
        min: 80,
        max: 100,
        description: 'Knee angle at bottom of squat',
      },
      {
        joint: 'hip',
        min: 70,
        max: 110,
        description: 'Hip angle for proper form',
      },
    ],
    instructions: [
      'Stand with feet shoulder-width apart',
      'Lower your body by bending at the knees and hips',
      'Keep your back straight and chest up',
      'Go down until your thighs are parallel to the floor',
      'Push through your heels to return to starting position',
    ],
    createdAt: new Date().toISOString(),
  },
];

const sessions = [
  {
    id: '1',
    userId: '2',
    exerciseId: '1',
    performedAt: new Date().toISOString(),
    repCount: 10,
    averageFormScore: 85.5,
    jointMetrics: [
      {
        joint: 'knee',
        angle: 90,
        timestamp: 1000,
      },
      {
        joint: 'hip',
        angle: 95,
        timestamp: 1000,
      },
    ],
    feedback: [
      'Good depth on most reps',
      'Keep knees behind toes',
      'Maintain straight back',
    ],
    duration: 120,
    createdAt: new Date().toISOString(),
  },
];

// Type definitions for resolver parameters
interface SessionArgs {
  userId?: string;
}

interface SessionByIdArgs {
  id: string;
}


interface CreateUserArgs {
  input: {
    email: string;
    name: string;
    primaryRole: 'PHYSICAL_THERAPIST' | 'PATIENT';
  };
}

interface UpdateUserArgs {
  input: {
    id: string;
    name?: string;
    email?: string;
  };
}

// Import auth services
import { HIPAAAuthService, MFAService, AuthContext } from './auth';

// ML service client removed - using client-side processing

// Resolvers define how to fetch the types defined in your schema
export const resolvers = {
  Query: {
    me: (_parent: unknown, _args: unknown, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }
      return {
        id: context.user.id,
        email: context.user.email,
        primaryRole: context.user.primaryRole,
        name: context.user.name,
        organizationId: context.user.organizationId,
        mfaEnabled: context.user.mfaEnabled,
        lastLogin: context.user.lastLogin?.toISOString(),
        createdAt: context.user.createdAt,
        updatedAt: context.user.updatedAt,
      };
    },
    exercises: () => exercises,
    sessions: (_parent: unknown, { userId }: SessionArgs, context: AuthContext) => {
      // For MVP, allow clinicians to see all sessions, patients only their own
      if (context.user?.primaryRole === 'PHYSICAL_THERAPIST') {
        if (userId) {
          return sessions.filter(session => session.userId === userId);
        }
        return sessions;
      } else if (context.user?.primaryRole === 'PATIENT') {
        const userId = context.user.id;
        return sessions.filter(session => session.userId === userId);
      }
      throw new Error('Authentication required');
    },
    session: (_parent: unknown, { id }: SessionByIdArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }
      const session = sessions.find(session => session.id === id);
      if (!session) {
        throw new Error('Session not found');
      }
      // Patients can only see their own sessions, therapists can see all
      if (context.user.primaryRole === 'PATIENT' && session.userId !== context.user.id) {
        throw new Error('Access denied');
      }
      return session;
    },
  },
  Mutation: {

    // HIPAA-compliant authentication
    authenticate: async (
      _parent: unknown,
      { email, password, ipAddress, userAgent }: {
        email: string;
        password: string;
        ipAddress?: string;
        userAgent?: string;
      }
    ) => {
      console.log('🔐 Authenticate mutation called for:', email);
      try {
        const result = await HIPAAAuthService.authenticate(email, password, ipAddress, userAgent);
        console.log('🔐 Authentication result:', result ? 'SUCCESS' : 'NULL');
        if (!result) {
          console.error('🔐 Authentication returned null for:', email);
          throw new Error('Invalid credentials');
        }
        return result;
      } catch (error) {
        console.error('🔐 Authentication error:', error);
        throw error;
      }
    },

    authenticateWithMFA: async (
      _parent: unknown,
      { email, password, totpCode, ipAddress, userAgent }: {
        email: string;
        password: string;
        totpCode: string;
        ipAddress?: string;
        userAgent?: string;
      }
    ) => {
      const result = await HIPAAAuthService.authenticateWithMFA(email, password, totpCode, ipAddress, userAgent);
      if (!result) {
        throw new Error('Invalid credentials or MFA code');
      }
      return result;
    },

    refreshToken: async (
      _parent: unknown,
      { refreshToken, ipAddress, userAgent }: {
        refreshToken: string;
        ipAddress?: string;
        userAgent?: string;
      }
    ) => {
      const result = await HIPAAAuthService.refreshToken(refreshToken, ipAddress, userAgent);
      if (!result) {
        throw new Error('Invalid refresh token');
      }
      return result;
    },

    logout: async (
      _parent: unknown,
      { token, ipAddress, userAgent }: {
        token: string;
        ipAddress?: string;
        userAgent?: string;
      }
    ) => {
      await HIPAAAuthService.logout(token, ipAddress, userAgent);
      return true;
    },

    changePassword: async (
      _parent: unknown,
      { currentPassword, newPassword, ipAddress, userAgent }: {
        currentPassword: string;
        newPassword: string;
        ipAddress?: string;
        userAgent?: string;
      },
      context: AuthContext
    ) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      await HIPAAAuthService.changePassword(
        context.user.id,
        currentPassword,
        newPassword,
        ipAddress,
        userAgent
      );
      return true;
    },

    generateMFASecret: async (_parent: unknown, _args: unknown, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      return await MFAService.generateSecret(context.user.email);
    },

    enableMFA: async (
      _parent: unknown,
      { secret, totpCode }: { secret: string; totpCode: string },
      context: AuthContext
    ) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // TODO: Implement MFA enablement
      console.log('MFA enablement requested for user:', context.user.id, 'with secret:', secret, 'and code:', totpCode);
      throw new Error('MFA enablement not yet implemented');
    },

    disableMFA: async (
      _parent: unknown,
      { currentPassword }: { currentPassword: string },
      context: AuthContext
    ) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // TODO: Implement MFA disablement
      console.log('MFA disablement requested for user:', context.user.id, 'with password:', currentPassword);
      throw new Error('MFA disablement not yet implemented');
    },
    // TODO: Implement new clinical data mutations
    createROMAssessment: async (_parent: unknown, { input }: { input: any }, context: AuthContext) => {
      // TODO: Implement ROM assessment creation
      console.log('ROM assessment creation requested:', input);
      throw new Error('ROM assessment creation not yet implemented');
    },

    updateROMAssessment: async (_parent: unknown, { input }: { input: any }, context: AuthContext) => {
      // TODO: Implement ROM assessment updates
      console.log('ROM assessment update requested:', input);
      throw new Error('ROM assessment updates not yet implemented');
    },

    createSOAPNote: async (_parent: unknown, { input }: { input: any }, context: AuthContext) => {
      // TODO: Implement SOAP note creation
      console.log('SOAP note creation requested:', input);
      throw new Error('SOAP note creation not yet implemented');
    },

    createAppointment: async (_parent: unknown, { input }: { input: any }, context: AuthContext) => {
      // TODO: Implement appointment creation
      console.log('Appointment creation requested:', input);
      throw new Error('Appointment creation not yet implemented');
    },
    createUser: (_parent: unknown, { input }: CreateUserArgs) => {
      const newUser = {
        id: String(users.length + 1),
        ...input,
        createdAt: new Date().toISOString(),
      };
      users.push(newUser);
      return newUser;
    },
    updateUser: (_parent: unknown, { input }: UpdateUserArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      // Users can only update themselves
      if (context.user.id !== input.id && context.user.primaryRole !== 'ORGANIZATION_ADMIN') {
        throw new Error('Access denied');
      }

      const userIndex = users.findIndex(user => user.id === input.id);
      if (userIndex === -1) {
        throw new Error('User not found');
      }
      users[userIndex] = { ...users[userIndex], ...input };
      return users[userIndex];
    },

    // Feature Gating Mutations - merge with existing mutations
    ...require('./resolvers/feature-gating-resolvers').featureGatingResolvers.Mutation,
  },
};

// Merge feature gating queries with existing queries
const featureGatingResolvers = require('./resolvers/feature-gating-resolvers').featureGatingResolvers;
resolvers.Query = {
  ...resolvers.Query,
  ...featureGatingResolvers.Query,
};
