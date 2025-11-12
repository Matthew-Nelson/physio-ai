/**
 * Audit Repository Tests
 *
 * Tests the read-only audit log repository (HIPAA compliance).
 */

import { AuditRepository } from '../audit.repository';
import { query } from '../../../database/db';

describe('AuditRepository', () => {
  let repository: AuditRepository;

  beforeAll(() => {
    repository = new AuditRepository();
  });

  /**
   * Helper to create test data for audit logs
   */
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
       VALUES ('Test Audit Org ' || gen_random_uuid(), 'SMALL_CLINIC', true, true, true)
       RETURNING id`
    );
    const orgId = orgResult.rows[0].id;

    // Create user
    const userResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
       VALUES ('auditor-' || gen_random_uuid() || '@test.com', 'hash', 'Test', 'Auditor', 'CLINIC_ADMIN', $1)
       RETURNING id, email, role`,
      [orgId]
    );
    const user = userResult.rows[0];

    return { orgId, userId: user.id, userEmail: user.email, userRole: user.role };
  }

  /**
   * Helper to create an audit log entry
   */
  async function createAuditLog(
    organizationId: string,
    userId: string,
    userEmail: string,
    userRole: string,
    overrides: Partial<{
      action: string;
      resourceType: string;
      resourceId: string;
      containsPhi: boolean;
      status: string;
      riskLevel: string;
    }> = {}
  ) {
    const result = await query(
      `INSERT INTO audit_logs (
        user_id, user_role, user_email, organization_id,
        action, resource_type, resource_id,
        contains_phi, status, risk_level, log_hash
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        userId,
        userRole,
        userEmail,
        organizationId,
        overrides.action || 'VIEW',
        overrides.resourceType || 'PATIENT',
        overrides.resourceId || null,
        overrides.containsPhi !== undefined ? overrides.containsPhi : true,
        overrides.status || 'SUCCESS',
        overrides.riskLevel || 'LOW',
        'test-hash-' + Math.random().toString(36).substring(7),
      ]
    );
    return result.rows[0];
  }

  describe('findByOrganization', () => {
    it('should find audit logs for organization', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();

      // Create multiple audit logs
      await createAuditLog(orgId, userId, userEmail, userRole);
      await createAuditLog(orgId, userId, userEmail, userRole, { action: 'UPDATE' });
      await createAuditLog(orgId, userId, userEmail, userRole, { action: 'DELETE' });

      const logs = await repository.findByOrganization(orgId);

      expect(logs.length).toBeGreaterThanOrEqual(3);
      logs.forEach((log) => {
        expect(log.organizationId).toBe(orgId);
        expect(log.id).toBeDefined();
        expect(log.timestamp).toBeDefined();
        expect(log.hash).toBeDefined();
      });
    });

    it('should filter by userId', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole);

      const logs = await repository.findByOrganization(orgId, { userId });

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.userId).toBe(userId);
      });
    });

    it('should filter by action', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { action: 'CREATE' });

      const logs = await repository.findByOrganization(orgId, { action: 'CREATE' });

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.action).toBe('CREATE');
      });
    });

    it('should filter by resourceType', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { resourceType: 'CASE' });

      const logs = await repository.findByOrganization(orgId, { resourceType: 'CASE' });

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.resourceType).toBe('CASE');
      });
    });

    it('should filter by containsPhi', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { containsPhi: true });

      const logs = await repository.findByOrganization(orgId, { containsPhi: true });

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.containsPhi).toBe(true);
      });
    });

    it('should filter by riskLevel', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { riskLevel: 'HIGH' });

      const logs = await repository.findByOrganization(orgId, { riskLevel: 'HIGH' });

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.riskLevel).toBe('HIGH');
      });
    });

    it('should respect limit parameter', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();

      // Create 5 logs
      for (let i = 0; i < 5; i++) {
        await createAuditLog(orgId, userId, userEmail, userRole);
      }

      const logs = await repository.findByOrganization(orgId, { limit: 3 });

      expect(logs.length).toBeLessThanOrEqual(3);
    });
  });

  describe('findByUser', () => {
    it('should find audit logs for specific user', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole);

      const logs = await repository.findByUser(userId, orgId);

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.userId).toBe(userId);
      });
    });
  });

  describe('findPhiAccess', () => {
    it('should find PHI access logs', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { containsPhi: true });
      await createAuditLog(orgId, userId, userEmail, userRole, { containsPhi: false });

      const logs = await repository.findPhiAccess(orgId);

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.containsPhi).toBe(true);
      });
    });

    it('should filter PHI logs by date range', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();

      // Calculate time range first
      const now = new Date();
      const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const hourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

      // Create audit log after calculating range to ensure it falls within
      await createAuditLog(orgId, userId, userEmail, userRole, { containsPhi: true });

      const logs = await repository.findPhiAccess(
        orgId,
        hourAgo.toISOString(),
        hourFromNow.toISOString()
      );

      expect(logs.length).toBeGreaterThan(0);
    });
  });

  describe('findHighRisk', () => {
    it('should find high-risk audit events', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { riskLevel: 'HIGH' });
      await createAuditLog(orgId, userId, userEmail, userRole, { riskLevel: 'LOW' });

      const logs = await repository.findHighRisk(orgId);

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(log.riskLevel).toBe('HIGH');
      });
    });
  });

  describe('findFailures', () => {
    it('should find failed access attempts', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { status: 'FAILURE' });
      await createAuditLog(orgId, userId, userEmail, userRole, { status: 'SUCCESS' });

      const logs = await repository.findFailures(orgId);

      expect(logs.length).toBeGreaterThan(0);
      logs.forEach((log) => {
        expect(['FAILURE', 'DENIED']).toContain(log.status);
      });
    });
  });

  describe('count', () => {
    it('should count total audit logs for organization', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();

      // Create 3 logs
      await createAuditLog(orgId, userId, userEmail, userRole);
      await createAuditLog(orgId, userId, userEmail, userRole);
      await createAuditLog(orgId, userId, userEmail, userRole);

      const count = await repository.count(orgId);

      expect(count).toBeGreaterThanOrEqual(3);
    });

    it('should count with filters', async () => {
      const { orgId, userId, userEmail, userRole } = await createTestData();
      await createAuditLog(orgId, userId, userEmail, userRole, { action: 'SPECIAL_ACTION' });

      const count = await repository.count(orgId, { action: 'SPECIAL_ACTION' });

      expect(count).toBeGreaterThan(0);
    });
  });
});
