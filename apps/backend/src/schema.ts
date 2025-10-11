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
    createdAt: String!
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
    logSession(input: LogSessionInput!): ExerciseSession
    createUser(input: CreateUserInput!): User
    updateUser(input: UpdateUserInput!): User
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

// Resolvers define how to fetch the types defined in your schema
export const resolvers = {
  Query: {
    me: () => users[0], // For MVP, return first user
    exercises: () => exercises,
    sessions: (_parent: unknown, { userId }: SessionArgs) => {
      if (userId) {
        return sessions.filter(session => session.userId === userId);
      }
      return sessions;
    },
    session: (_parent: unknown, { id }: SessionByIdArgs) => sessions.find(session => session.id === id),
  },
  Mutation: {
    logSession: (_parent: unknown, { input }: LogSessionArgs) => {
      const newSession = {
        id: String(sessions.length + 1),
        userId: '2', // For MVP, default to patient user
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
    updateUser: (_parent: unknown, { input }: UpdateUserArgs) => {
      const userIndex = users.findIndex(user => user.id === input.id);
      if (userIndex === -1) {
        throw new Error('User not found');
      }
      users[userIndex] = { ...users[userIndex], ...input };
      return users[userIndex];
    },
  },
};
