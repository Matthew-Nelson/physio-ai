/**
 * Auth GraphQL Schema
 *
 * GraphQL type definitions for authentication and session management.
 */

export const authSchema = `#graphql
  type AuthResult {
    user: User!
    token: String!
    refreshToken: String!
    expiresIn: Int!
  }

  extend type Query {
    me: User
  }

  extend type Mutation {
    authenticate(email: String!, password: String!): AuthResult!
    refreshToken(refreshToken: String!): AuthResult!
    logout: Boolean!
    changePassword(currentPassword: String!, newPassword: String!): Boolean!
  }
`;
