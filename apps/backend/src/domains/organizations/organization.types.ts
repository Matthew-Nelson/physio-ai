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
  subdomain?: string; // For multi-org routing
  email?: string;
  phone?: string;
  address?: string;

  // HIPAA Privacy Rule
  hipaaPrivacyRuleAgreed: boolean;
  hipaaPrivacyRuleAgreedDate?: string;

  // HIPAA Security Rule
  hipaaSecurityRuleCompliant: boolean;
  lastHipaaSecurityAuditDate?: string;

  // Business Associate Agreement (BAA)
  baaSigned: boolean;
  baaSignedDate?: string;
  baaDocumentLocation?: string; // File path or URL

  // HIPAA Compliance Officers
  designatedPrivacyOfficial?: string;
  designatedSecurityOfficial?: string;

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
  type: string;
  subdomain: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;

  // HIPAA Privacy Rule
  hipaa_privacy_rule_agreed: boolean;
  hipaa_privacy_rule_agreed_date: Date | null;

  // HIPAA Security Rule
  hipaa_security_rule_compliant: boolean;
  last_hipaa_security_audit_date: Date | null;

  // Business Associate Agreement (BAA)
  baa_signed: boolean;
  baa_signed_date: Date | null;
  baa_document_location: string | null;

  // HIPAA Compliance Officers
  designated_privacy_official: string | null;
  designated_security_official: string | null;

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
  subdomain?: string;
  email?: string;
  phone?: string;
  address?: string;
}

/**
 * Input for updating an organization
 */
export interface UpdateOrganizationInput {
  name?: string;
  type?: OrganizationType;
  subdomain?: string;
  email?: string;
  phone?: string;
  address?: string;

  // HIPAA Compliance fields (updatable by admins)
  hipaaPrivacyRuleAgreed?: boolean;
  hipaaSecurityRuleCompliant?: boolean;
  lastHipaaSecurityAuditDate?: string;
  baaSigned?: boolean;
  baaSignedDate?: string;
  baaDocumentLocation?: string;
  designatedPrivacyOfficial?: string;
  designatedSecurityOfficial?: string;
}
