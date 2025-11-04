/**
 * Exercise GraphQL Schema
 *
 * GraphQL type definitions for exercise library.
 */

export const exerciseSchema = `#graphql
  type Exercise {
    id: ID!
    organizationId: ID
    organization: Organization
    name: String!
    description: String
    category: ExerciseCategory!
    joint: String
    movement: String
    movementType: MovementType
    bodyPart: String!
    difficultyLevel: DifficultyLevel!
    equipmentNeeded: [String!]
    instructions: [String!]!
    precautions: [String!]
    contraindications: [String!]
    durationMinutes: Int
    isShared: Boolean!
    createdBy: ID!
    createdAt: String!
    updatedAt: String!
  }

  enum ExerciseCategory {
    STRENGTH
    FLEXIBILITY
    BALANCE
    CARDIO
    OTHER
  }

  enum DifficultyLevel {
    BEGINNER
    INTERMEDIATE
    ADVANCED
  }

  enum MovementType {
    SINGLE_JOINT
    COMPOUND
    FUNCTIONAL
  }

  extend type Query {
    exercise(id: ID!): Exercise
    exercises: [Exercise!]!
    sharedExercises: [Exercise!]!
    exercisesByCategory(category: ExerciseCategory!): [Exercise!]!
    exercisesByBodyPart(bodyPart: String!): [Exercise!]!
    searchExercises(searchTerm: String!): [Exercise!]!
  }

  extend type Mutation {
    createExercise(input: CreateExerciseInput!): Exercise!
    updateExercise(id: ID!, input: UpdateExerciseInput!): Exercise!
    deleteExercise(id: ID!): Boolean!
  }

  input CreateExerciseInput {
    name: String!
    description: String
    category: ExerciseCategory!
    joint: String
    movement: String
    movementType: MovementType
    bodyPart: String!
    difficultyLevel: DifficultyLevel!
    equipmentNeeded: [String!]
    instructions: [String!]!
    precautions: [String!]
    contraindications: [String!]
    durationMinutes: Int
    isShared: Boolean
  }

  input UpdateExerciseInput {
    name: String
    description: String
    category: ExerciseCategory
    joint: String
    movement: String
    movementType: MovementType
    bodyPart: String
    difficultyLevel: DifficultyLevel
    equipmentNeeded: [String!]
    instructions: [String!]
    precautions: [String!]
    contraindications: [String!]
    durationMinutes: Int
  }
`;
