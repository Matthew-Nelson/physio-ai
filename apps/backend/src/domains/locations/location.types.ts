/**
 * Location Domain Types
 *
 * USCDI v3: Facility Information
 * Defines TypeScript types for clinic/facility locations.
 */

/**
 * Location entity (camelCase for GraphQL)
 */
export interface Location {
  id: string;
  organizationId: string;

  // Facility identification
  name: string;
  identifierSystem?: string | null;
  identifierValue?: string | null;

  // Facility type
  locationType?: string | null;
  locationTypeCode?: string | null;

  // Physical address
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;

  // Contact information
  phone?: string | null;
  email?: string | null;
  fax?: string | null;

  // Status and availability
  status: string;
  isPrimary?: boolean | null;

  // Operating hours (JSON)
  operatingHours?: Record<string, any> | null;

  // Accessibility features
  accessibilityFeatures?: string[] | null;

  // Managing organization
  managingOrganizationName?: string | null;

  // Metadata
  createdAt: string;
  updatedAt: string;
}

/**
 * Database row type (snake_case from PostgreSQL)
 */
export interface DbLocation {
  id: string;
  organization_id: string;

  // Facility identification
  name: string;
  identifier_system?: string | null;
  identifier_value?: string | null;

  // Facility type
  location_type?: string | null;
  location_type_code?: string | null;

  // Physical address
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  country?: string | null;

  // Contact information
  phone?: string | null;
  email?: string | null;
  fax?: string | null;

  // Status and availability
  status: string;
  is_primary?: boolean | null;

  // Operating hours (JSON)
  operating_hours?: Record<string, any> | null;

  // Accessibility features
  accessibility_features?: string[] | null;

  // Managing organization
  managing_organization_name?: string | null;

  // Metadata
  created_at: Date;
  updated_at: Date;
}
