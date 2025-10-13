export const typeDefs = `#graphql
  # MVP Schema for Physio AI Application

  type User {
    id: ID!
    email: String!
    role: UserRole!
    name: String!
    createdAt: String!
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
    createdAt: String!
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
    THERAPIST
    PATIENT
  }

  type Query {
    me: User
    exercises: [Exercise]
    sessions(userId: ID): [ExerciseSession]
    session(id: ID!): ExerciseSession
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload
    register(input: CreateUserInput!): AuthPayload
    logSession(input: LogSessionInput!): ExerciseSession
    createUser(input: CreateUserInput!): User
    updateUser(input: UpdateUserInput!): User
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input LogSessionInput {
    exerciseId: ID!
    repCount: Int!
    averageFormScore: Float!
    jointMetrics: [JointMetricInput!]
    feedback: [String!]
    duration: Int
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

// Import auth service
import { AuthService, AuthContext } from './auth';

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
        createdAt: new Date().toISOString(), // Mock for now
      };
    },
    exercises: () => exercises,
    sessions: (_parent: unknown, { userId }: SessionArgs, context: AuthContext) => {
      // For MVP, allow therapists to see all sessions, patients only their own
      if (context.user?.role === 'THERAPIST') {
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
    login: async (_parent: unknown, { email, password }: { email: string; password: string }) => {
      const user = await AuthService.authenticate(email, password);
      if (!user) {
        throw new Error('Invalid credentials');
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
    logSession: (_parent: unknown, { input }: LogSessionArgs, context: AuthContext) => {
      if (!context.user) {
        throw new Error('Authentication required');
      }

      const newSession = {
        id: String(sessions.length + 1),
        userId: context.user.id,
        performedAt: new Date().toISOString(),
        duration: input.duration || 0,
        ...input,
        createdAt: new Date().toISOString(),
      };
      sessions.push(newSession);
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
