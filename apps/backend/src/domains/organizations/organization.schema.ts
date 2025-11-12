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
    subdomain: String
    email: String
    phone: String
    address: String

    # HIPAA Privacy Rule
    hipaaPrivacyRuleAgreed: Boolean!
    hipaaPrivacyRuleAgreedDate: String

    # HIPAA Security Rule
    hipaaSecurityRuleCompliant: Boolean!
    lastHipaaSecurityAuditDate: String

    # Business Associate Agreement (BAA)
    baaSigned: Boolean!
    baaSignedDate: String
    baaDocumentLocation: String

    # HIPAA Compliance Officers
    designatedPrivacyOfficial: String
    designatedSecurityOfficial: String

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
    subdomain: String
    email: String
    phone: String
    address: String
  }

  input UpdateOrganizationInput {
    name: String
    type: OrganizationType
    subdomain: String
    email: String
    phone: String
    address: String

    # HIPAA Compliance fields (updatable by admins)
    hipaaPrivacyRuleAgreed: Boolean
    hipaaSecurityRuleCompliant: Boolean
    lastHipaaSecurityAuditDate: String
    baaSigned: Boolean
    baaSignedDate: String
    baaDocumentLocation: String
    designatedPrivacyOfficial: String
    designatedSecurityOfficial: String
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
    Accept HIPAA Privacy Rule for organization
    Requires: CLINIC_ADMIN role
    """
    acceptHipaaPrivacyRule(organizationId: ID!): Organization!

    """
    Sign Business Associate Agreement (BAA)
    Requires: CLINIC_ADMIN role
    """
    signBaa(organizationId: ID!, documentLocation: String): Organization!

    """
    Check if organization is fully HIPAA compliant
    Requires: CLINIC_ADMIN role
    Returns true if Privacy Rule agreed + BAA signed + Security Rule compliant
    """
    isHipaaCompliant(organizationId: ID!): Boolean!
  }
`;
