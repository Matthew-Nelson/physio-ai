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
    bodyPart: String
    muscleGroups: [String!]
    difficultyLevel: DifficultyLevel
    instructions: String
    precautions: String
    contraindications: String
    videoUrl: String
    imageUrl: String
    demonstrationMediaId: ID
    isShared: Boolean!
    isActive: Boolean!
    createdBy: ID
    updatedBy: ID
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
    bodyPart: String
    muscleGroups: [String!]
    difficultyLevel: DifficultyLevel
    instructions: String
    precautions: String
    contraindications: String
    videoUrl: String
    imageUrl: String
    demonstrationMediaId: ID
    isShared: Boolean
  }

  input UpdateExerciseInput {
    name: String
    description: String
    category: ExerciseCategory
    bodyPart: String
    muscleGroups: [String!]
    difficultyLevel: DifficultyLevel
    instructions: String
    precautions: String
    contraindications: String
    videoUrl: String
    imageUrl: String
    demonstrationMediaId: ID
    isActive: Boolean
  }
`;
