/**
 * Audit GraphQL Schema
 *
 * GraphQL type definitions for audit logs (HIPAA compliance).
 */

export const auditSchema = `#graphql
  type AuditLog {
    id: ID!
    timestamp: String!

    # Who
    userId: ID!
    userRole: String!
    userEmail: String!

    # What
    action: String!
    resourceType: String!
    resourceId: ID

    # Context
    organizationId: ID!
    containsPhi: Boolean!
    status: String!
    errorMessage: String

    # Technical
    ipAddress: String
    userAgent: String
    requestId: String

    # Integrity
    hash: String!
    previousHash: String
    riskLevel: String
  }

  extend type Query {
    auditLogs(
      userId: ID
      action: String
      resourceType: String
      containsPhi: Boolean
      riskLevel: String
      startDate: String
      endDate: String
      limit: Int
    ): [AuditLog!]!
  }
`;
