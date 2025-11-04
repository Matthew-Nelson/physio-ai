/**
 * Organization Domain Types
 *
 * Organizations represent physical therapy clinics/practices.
 * Core entity for multi-tenancy - all data is scoped to an organization.
 */

/**
 * Organization type/size classification
 */
export enum OrganizationType {
  SOLO = 'SOLO',
  SMALL_CLINIC = 'SMALL_CLINIC',
  LARGE_CLINIC = 'LARGE_CLINIC',
}

/**
 * Organization entity (camelCase for GraphQL)
 */
export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  email?: string;
  phone?: string;

  // HIPAA agreement tracking
  hipaaAgreed: boolean;
  hipaaAgreedDate?: string;
  hipaaAgreedBy?: string;

  // Audit fields
  createdAt: string;
  updatedAt: string;
}

/**
 * Database row type (snake_case)
 */
export interface DbOrganization {
  id: string;
  name: string;
  type: OrganizationType;
  email: string | null;
  phone: string | null;

  // HIPAA
  hipaa_agreed: boolean;
  hipaa_agreed_date: Date | null;
  hipaa_agreed_by: string | null;

  // Audit
  created_at: Date;
  updated_at: Date;
}

/**
 * Input for creating an organization (used during signup)
 */
export interface CreateOrganizationInput {
  name: string;
  type: OrganizationType;
  email?: string;
  phone?: string;
}

/**
 * Input for updating an organization
 */
export interface UpdateOrganizationInput {
  name?: string;
  type?: OrganizationType;
  email?: string;
  phone?: string;
}
