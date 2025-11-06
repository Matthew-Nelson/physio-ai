/**
 * Organization Schema Tests
 */

import { describe, it, expect } from '@jest/globals';
import {
  OrganizationTypeEnum,
  UpdateOrganizationSchema,
  AcceptHipaaAgreementSchema,
} from '../organization.schema';

describe('OrganizationTypeEnum', () => {
  it('should accept SOLO type', () => {
    expect(() => OrganizationTypeEnum.parse('SOLO')).not.toThrow();
  });

  it('should accept SMALL_CLINIC type', () => {
    expect(() => OrganizationTypeEnum.parse('SMALL_CLINIC')).not.toThrow();
  });

  it('should accept LARGE_CLINIC type', () => {
    expect(() => OrganizationTypeEnum.parse('LARGE_CLINIC')).not.toThrow();
  });

  it('should reject invalid type', () => {
    expect(() => OrganizationTypeEnum.parse('ENTERPRISE')).toThrow();
  });
});

describe('UpdateOrganizationSchema', () => {
  it('should accept empty object for partial update', () => {
    expect(() => UpdateOrganizationSchema.parse({})).not.toThrow();
  });

  it('should accept valid name update', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ name: 'Updated Clinic Name' })
    ).not.toThrow();
  });

  it('should accept valid type update', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ type: 'LARGE_CLINIC' })
    ).not.toThrow();
  });

  it('should accept valid email update', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ email: 'contact@clinic.com' })
    ).not.toThrow();
  });

  it('should accept valid phone update', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ phone: '+12025551234' })
    ).not.toThrow();
  });

  it('should reject invalid type enum', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ type: 'INVALID' })
    ).toThrow();
  });

  it('should reject invalid email format', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ email: 'not-an-email' })
    ).toThrow('Invalid email format');
  });

  it('should reject invalid phone format', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ phone: '123-456-7890' })
    ).toThrow('Phone number must be in E.164 format');
  });

  it('should reject empty name after trim', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ name: '   ' })
    ).toThrow('Organization name is required');
  });

  it('should reject name exceeding 200 characters', () => {
    expect(() =>
      UpdateOrganizationSchema.parse({ name: 'a'.repeat(201) })
    ).toThrow('Organization name must be 200 characters or less');
  });

  it('should accept all fields together', () => {
    const fullInput = {
      name: 'New Clinic Name',
      type: 'SMALL_CLINIC' as const,
      email: 'info@newclinic.com',
      phone: '+15555551234',
    };
    expect(() => UpdateOrganizationSchema.parse(fullInput)).not.toThrow();
  });
});

describe('AcceptHipaaAgreementSchema', () => {
  const validInput = {
    organizationId: '123e4567-e89b-12d3-a456-426614174000',
  };

  it('should accept valid organizationId', () => {
    expect(() => AcceptHipaaAgreementSchema.parse(validInput)).not.toThrow();
  });

  it('should reject missing organizationId', () => {
    expect(() => AcceptHipaaAgreementSchema.parse({})).toThrow();
  });

  it('should reject invalid UUID format', () => {
    expect(() =>
      AcceptHipaaAgreementSchema.parse({ organizationId: 'invalid-uuid' })
    ).toThrow('Invalid ID format');
  });
});
