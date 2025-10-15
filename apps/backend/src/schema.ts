export const typeDefs = `#graphql
  # MVP Schema for Physio AI Application

  type User {
    id: ID!
    email: String!
    role: UserRole!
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
    CLINICIAN
    ADMIN
    PATIENT
  }

  type Query {
    me: User
    exercises: [Exercise]
    sessions(userId: ID): [ExerciseSession]
    session(id: ID!): ExerciseSession
  }

  type Mutation {
    # Legacy authentication (deprecated)
    login(email: String!, password: String!): AuthPayload
    register(input: CreateUserInput!): AuthPayload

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

    # Session management
    logSession(input: LogSessionInput!): ExerciseSession
  }

  # Legacy authentication (deprecated)
  type AuthPayload {
    token: String!
    user: User!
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

  input LogSessionInput {
    exerciseId: ID!
    repCount: Int!
    averageFormScore: Float!
    jointMetrics: [JointMetricInput!]
    feedback: [String!]
    duration: Int
    videoData: String # Base64 encoded H.264 video for ML analysis (optional for test mode)
  }

  input JointMetricInput {
    joint: String!
    angle: Float!
    timestamp: Float!
  }

  input CreateUserInput {
    email: String!
    name: String!
    role: UserRole!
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
    role: 'THERAPIST',
    name: 'Dr. Sarah Johnson',
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    email: 'patient@example.com',
    role: 'PATIENT',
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

interface LogSessionArgs {
  input: {
    exerciseId: string;
    repCount: number;
    averageFormScore: number;
    jointMetrics: Array<{
      joint: string;
      angle: number;
      timestamp: number;
    }>;
    feedback: string[];
    duration?: number;
    videoData?: string; // Base64 encoded H.264 video
  };
}

interface CreateUserArgs {
  input: {
    email: string;
    name: string;
    role: 'THERAPIST' | 'PATIENT';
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
import { AuthService, EnhancedAuthService, HIPAAAuthService, MFAService, AuthContext } from './auth';

// Import ML service client
import { mlServiceClient } from './ml-client';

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
        role: context.user.role,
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
      if (context.user?.role === 'CLINICIAN') {
        if (userId) {
          return sessions.filter(session => session.userId === userId);
        }
        return sessions;
      } else if (context.user?.role === 'PATIENT') {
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
      if (context.user.role === 'PATIENT' && session.userId !== context.user.id) {
        throw new Error('Access denied');
      }
      return session;
    },
  },
  Mutation: {
    // Legacy authentication (deprecated)
    login: async (_parent: unknown, { email, password }: { email: string; password: string }) => {
      const user = await AuthService.authenticate(email, password);
      if (!user) {
        throw new Error('Invalid credentials');
      }

      // For backward compatibility, we need to generate a token
      // This is deprecated - use authenticate mutation instead
      throw new Error('Use authenticate mutation instead of login');
    },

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
      const result = await HIPAAAuthService.authenticate(email, password, ipAddress, userAgent);
      if (!result) {
        throw new Error('Invalid credentials');
      }
      return result;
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
      throw new Error('MFA disablement not yet implemented');
    },
    register: async (_parent: unknown, { input }: CreateUserArgs) => {
      try {
        const user = await AuthService.register(input.email, 'password', input.name, input.role);
        if (!user) {
          throw new Error('Registration failed');
        }

        const token = AuthService.generateToken(user);
        return {
          token,
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.name,
            createdAt: user.createdAt,
          },
        };
      } catch (error) {
        throw new Error(error instanceof Error ? error.message : 'Registration failed');
      }
    },
    logSession: async (_parent: unknown, { input }: LogSessionArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      console.log('📝 [GRAPHQL] logSession called');
      console.log('👤 [GRAPHQL] User:', context.user.id, context.user.name);
      console.log('🏋️ [GRAPHQL] Exercise ID:', input.exerciseId);
      console.log('🔢 [GRAPHQL] Estimated rep count:', input.repCount);

      let finalFeedback = input.feedback || [];
      let finalScore = input.averageFormScore;
      let jointMetrics = input.jointMetrics || [];
      let keyframeMoments: any[] = [];

      // If video data is provided, send to ML service for analysis
      if (input.videoData && input.videoData.length > 0) {
        console.log('🎥 [GRAPHQL] Video data received');

        // Log video size
        const sizeInBytes = (input.videoData.length * 3) / 4;
        const sizeInKB = (sizeInBytes / 1024).toFixed(2);
        const sizeInMB = (sizeInBytes / 1024 / 1024).toFixed(2);
        console.log(`📦 [GRAPHQL] Video size: ${sizeInKB} KB (${sizeInMB} MB)`);

        try {
          // Get exercise name for ML service
          const exercise = exercises.find(ex => ex.id === input.exerciseId);
          const exerciseType = exercise?.name.toLowerCase() || 'squat';

          console.log('🚀 [GRAPHQL] Sending video to ML service...');
          const mlResult = await mlServiceClient.analyzeVideo(
            input.videoData,
            exerciseType,
            input.duration || 30
          );

          console.log('✅ [GRAPHQL] ML video analysis complete');
          console.log('📈 [GRAPHQL] ML Score:', mlResult.overall_score);
          console.log(`🎯 [GRAPHQL] Detected reps: ${mlResult.detected_reps} (user estimated: ${input.repCount})`);
          console.log('🎬 [GRAPHQL] Keyframe moments:', mlResult.keyframe_moments.length);
          console.log('💬 [GRAPHQL] ML Feedback:', mlResult.summary_feedback);

          // Use ML results
          finalScore = mlResult.overall_score;
          finalFeedback = mlResult.summary_feedback;

          // Update rep count with ML-detected value
          if (mlResult.detected_reps > 0) {
            input.repCount = mlResult.detected_reps;
            console.log(`🔄 [GRAPHQL] Updated rep count to ML-detected: ${mlResult.detected_reps}`);
          }

          // Store keyframe moments
          console.log('🔄 [GRAPHQL] Mapping keyframe moments from ML service...');
          console.log('🔄 [GRAPHQL] ML result has keyframe_moments:', !!mlResult.keyframe_moments);
          console.log('🔄 [GRAPHQL] ML keyframe_moments count:', mlResult.keyframe_moments?.length);

          if (mlResult.keyframe_moments && mlResult.keyframe_moments.length > 0) {
            const mlSample = mlResult.keyframe_moments[0];
            console.log('🔍 [GRAPHQL] ML sample before mapping:');
            console.log('   Keys:', Object.keys(mlSample));
            console.log('   frame_width:', mlSample.frame_width);
            console.log('   frame_height:', mlSample.frame_height);
          }

          keyframeMoments = mlResult.keyframe_moments.map(moment => ({
            timestamp: moment.timestamp,
            frameImage: moment.frame_image,
            frameWidth: moment.frame_width,   // NEW: Added frame dimensions
            frameHeight: moment.frame_height, // NEW: Added frame dimensions
            keypoints: moment.keypoints,
            momentType: moment.moment_type,
            formScore: moment.form_score,
            feedback: moment.feedback
          }));

          console.log('✅ [GRAPHQL] Mapped keyframe moments count:', keyframeMoments.length);
          if (keyframeMoments.length > 0) {
            const mappedSample = keyframeMoments[0];
            console.log('🔍 [GRAPHQL] Mapped sample after mapping:');
            console.log('   Keys:', Object.keys(mappedSample));
            console.log('   frameWidth:', mappedSample.frameWidth);
            console.log('   frameHeight:', mappedSample.frameHeight);
          }

        } catch (error) {
          console.error('❌ [GRAPHQL] ML service failed:', error);
          finalFeedback = [
            'Analysis service temporarily unavailable',
            'Session recorded with manual scoring',
            ...(input.feedback || [])
          ];
        }
      } else {
        console.log('⚠️ [GRAPHQL] No video data provided - using manual scoring');
      }

      const newSession = {
        id: String(sessions.length + 1),
        userId: context.user.id,
        performedAt: new Date().toISOString(),
        duration: input.duration || 0,
        exerciseId: input.exerciseId,
        repCount: input.repCount,
        averageFormScore: finalScore,
        jointMetrics,
        feedback: finalFeedback,
        keyframeMoments,
        createdAt: new Date().toISOString(),
      };

      sessions.push(newSession);
      console.log('💾 [GRAPHQL] Session saved:', newSession.id);
      console.log('📤 [GRAPHQL] Returning session with keyframeMoments count:', newSession.keyframeMoments?.length);
      if (newSession.keyframeMoments && newSession.keyframeMoments.length > 0) {
        const returnSample = newSession.keyframeMoments[0];
        console.log('🔍 [GRAPHQL] Return sample:');
        console.log('   Type:', typeof returnSample);
        console.log('   Is null?:', returnSample === null);
        console.log('   Keys:', returnSample ? Object.keys(returnSample) : 'N/A');
        console.log('   frameWidth:', returnSample?.frameWidth);
      }

      return newSession;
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
      if (context.user.id !== input.id && context.user.role !== 'THERAPIST') {
        throw new Error('Access denied');
      }

      const userIndex = users.findIndex(user => user.id === input.id);
      if (userIndex === -1) {
        throw new Error('User not found');
      }
      users[userIndex] = { ...users[userIndex], ...input };
      return users[userIndex];
    },
  },
};
