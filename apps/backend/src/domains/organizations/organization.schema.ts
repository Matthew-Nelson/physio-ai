/**
 * Organization GraphQL Schema
 *
 * Defines types, queries, and mutations for organizations.
 */

export const organizationSchema = `#graphql
  # ============================================
  # Organization Types
  # ============================================

  type Organization {
    id: ID!
    name: String!
    type: OrganizationType!
    email: String
    phone: String

    # HIPAA agreement tracking
    hipaaAgreed: Boolean!
    hipaaAgreedDate: String
    hipaaAgreedBy: ID

    # Audit
    createdAt: String!
    updatedAt: String!
  }

  enum OrganizationType {
    SOLO
    SMALL_CLINIC
    LARGE_CLINIC
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateOrganizationInput {
    name: String!
    type: OrganizationType!
    email: String
    phone: String
  }

  input UpdateOrganizationInput {
    name: String
    type: OrganizationType
    email: String
    phone: String
  }

  # ============================================
  # Queries
  # ============================================

  extend type Query {
    """
    Get organization by ID
    Requires: Authentication
    """
    organization(id: ID!): Organization

    """
    Get current user's organization
    Requires: Authentication
    """
    myOrganization: Organization

    """
    List all organizations (admin only)
    Requires: System admin role
    """
    organizations(limit: Int): [Organization!]!
  }

  # ============================================
  # Mutations
  # ============================================

  extend type Mutation {
    """
    Update organization details
    Requires: CLINIC_ADMIN role
    """
    updateOrganization(
      id: ID!
      input: UpdateOrganizationInput!
    ): Organization!

    """
    Accept HIPAA agreement for organization
    Requires: CLINIC_ADMIN role
    """
    acceptHipaaAgreement(organizationId: ID!): Organization!
  }
`;
