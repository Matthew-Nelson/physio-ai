/**
 * Location GraphQL Schema
 *
 * USCDI v3: Facility Information
 * Defines types, queries, and mutations for clinic/facility locations.
 */

export const locationSchema = `#graphql
  # ============================================
  # Location Types
  # ============================================

  type Location {
    id: ID!
    organizationId: ID!

    # Facility identification (USCDI Required)
    name: String!
    identifierSystem: String
    identifierValue: String

    # Facility type
    locationType: String
    locationTypeCode: String

    # Physical address (USCDI Required)
    addressLine1: String
    addressLine2: String
    city: String
    state: String
    zipCode: String
    country: String

    # Contact information (USCDI Required)
    phone: String
    email: String
    fax: String

    # Status and availability
    status: String!
    isPrimary: Boolean

    # Operating hours (JSON)
    operatingHours: String  # JSON string

    # Accessibility features
    accessibilityFeatures: [String!]

    # Managing organization
    managingOrganizationName: String

    # Metadata
    createdAt: String!
    updatedAt: String!
  }

  # ============================================
  # Input Types
  # ============================================

  input CreateLocationInput {
    name: String!
    identifierSystem: String
    identifierValue: String
    locationType: String
    locationTypeCode: String
    addressLine1: String
    addressLine2: String
    city: String
    state: String
    zipCode: String
    country: String
    phone: String
    email: String
    fax: String
    status: String
    isPrimary: Boolean
    operatingHours: String  # JSON string
    accessibilityFeatures: [String!]
    managingOrganizationName: String
  }

  input UpdateLocationInput {
    name: String
    identifierSystem: String
    identifierValue: String
    locationType: String
    locationTypeCode: String
    addressLine1: String
    addressLine2: String
    city: String
    state: String
    zipCode: String
    country: String
    phone: String
    email: String
    fax: String
    status: String
    isPrimary: Boolean
    operatingHours: String  # JSON string
    accessibilityFeatures: [String!]
    managingOrganizationName: String
  }

  # ============================================
  # Queries
  # ============================================

  extend type Query {
    """
    Get location by ID
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    location(id: ID!): Location

    """
    List all locations for the organization
    Requires: CLINICIAN or CLINIC_ADMIN
    """
    locations(limit: Int): [Location!]!

    """
    Get primary location for the organization
    Requires: Authentication
    """
    primaryLocation: Location
  }

  # ============================================
  # Mutations
  # ============================================

  extend type Mutation {
    """
    Create new location
    Requires: CLINIC_ADMIN
    """
    createLocation(input: CreateLocationInput!): Location!

    """
    Update location
    Requires: CLINIC_ADMIN
    """
    updateLocation(id: ID!, input: UpdateLocationInput!): Location!

    """
    Delete location
    Requires: CLINIC_ADMIN
    """
    deleteLocation(id: ID!): Boolean!
  }
`;
