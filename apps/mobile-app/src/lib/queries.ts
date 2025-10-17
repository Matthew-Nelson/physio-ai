import { gql } from '@apollo/client';

// Authentication Mutations
export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        email
        name
        primaryRole
        createdAt
      }
    }
  }
`;

export const REGISTER = gql`
  mutation Register($input: CreateUserInput!) {
    register(input: $input) {
      token
      user {
        id
        email
        name
        primaryRole
        createdAt
      }
    }
  }
`;

// User Queries
export const GET_ME = gql`
  query GetMe {
    me {
      id
      email
      name
      primaryRole
      createdAt
    }
  }
`;

// Exercise Queries
export const GET_EXERCISES = gql`
  query GetExercises {
    exercises {
      id
      name
      description
      instructions
      cameraAngle
      setupInstructions
      idealAngles {
        joint
        min
        max
        description
      }
      createdAt
    }
  }
`;

// Session Queries
export const GET_SESSIONS = gql`
  query GetSessions($userId: ID) {
    sessions(userId: $userId) {
      id
      userId
      exerciseId
      performedAt
      repCount
      averageFormScore
      feedback
      duration
      createdAt
    }
  }
`;

export const GET_SESSION = gql`
  query GetSession($id: ID!) {
    session(id: $id) {
      id
      userId
      exerciseId
      performedAt
      repCount
      averageFormScore
      feedback
      duration
      jointMetrics {
        joint
        angle
        timestamp
      }
      keyframeMoments {
        timestamp
        frameImage
        frameWidth
        frameHeight
        keypoints {
          x
          y
          z
          visibility
        }
        momentType
        formScore
        feedback
      }
      createdAt
    }
  }
`;

// Session Mutations
export const LOG_SESSION = gql`
  mutation LogSession($input: LogSessionInput!) {
    logSession(input: $input) {
      id
      userId
      exerciseId
      performedAt
      repCount
      averageFormScore
      feedback
      duration
      keyframeMoments {
        timestamp
        frameImage
        frameWidth
        frameHeight
        keypoints {
          x
          y
          z
          visibility
        }
        momentType
        formScore
        feedback
      }
      createdAt
    }
  }
`;

// Note: LogSessionInput now accepts videoData: String! for base64 encoded H.264 video
