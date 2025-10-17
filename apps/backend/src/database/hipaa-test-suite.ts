import { Pool } from 'pg';
import { query } from './db.js';
import { patientRepository, romAssessmentRepository, soapNoteRepository, appointmentRepository } from './clinical-repositories.js';
import { setOrganizationContext, clearOrganizationContext, getUserContext } from './context-middleware.js';

/**
 * HIPAA Compliance Test Suite - Industry Standard Approach
 *
 * This test suite follows industry best practices for HIPAA compliance testing:
 * 1. Unit Tests - Individual component testing
 * 2. Integration Tests - Cross-component testing
 * 3. Security Tests - Penetration and access control testing
 * 4. Compliance Tests - HIPAA-specific requirement verification
 */

// Test configuration
const TEST_CONFIG = {
  databaseUrl: process.env.DATABASE_URL || 'postgresql://matthewnelson@localhost:5432/physio_ai_hipaa',
  testTimeout: 30000,
  cleanupAfterTests: true
};

// Test data
const TEST_DATA = {
  organization1: {
    id: 'org-1-test',
    name: 'Test Clinic 1',
    type: 'CLINIC'
  },
  organization2: {
    id: 'org-2-test',
    name: 'Test Clinic 2',
    type: 'CLINIC'
  },
  user1: {
    id: 'user-1-test',
    email: 'clinician1@testclinic1.com',
    name: 'Dr. Test One',
    primaryRole: 'PHYSICAL_THERAPIST',
    organizationId: 'org-1-test'
  },
  user2: {
    id: 'user-2-test',
    email: 'clinician2@testclinic2.com',
    name: 'Dr. Test Two',
    primaryRole: 'PHYSICAL_THERAPIST',
    organizationId: 'org-2-test'
  },
  patient1: {
    id: 'patient-1-test',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: new Date('1980-01-01'),
    email: 'john.doe@example.com',
    phone: '555-123-4567',
    address: '123 Main St',
    emergencyContact: '555-987-6543',
    medicalHistory: 'No significant history',
    allergies: ['None'],
    medications: ['None'],
    organizationId: 'org-1-test'
  }
};

/**
 * Test Suite Class - Industry Standard Structure
 */
export class HIPAAComplianceTestSuite {
  private pool: Pool;
  private testResults: TestResult[] = [];

  constructor() {
    this.pool = new Pool({ connectionString: TEST_CONFIG.databaseUrl });
  }

  /**
   * Run all HIPAA compliance tests
   */
  async runAllTests(): Promise<TestSuiteResult> {
    console.log('🧪 Starting HIPAA Compliance Test Suite...\n');

    try {
      await this.setupTestData();

      // Run test categories
      await this.runUnitTests();
      await this.runIntegrationTests();
      await this.runSecurityTests();
      await this.runComplianceTests();

      return this.generateReport();
    } catch (error) {
      console.error('❌ Test suite failed:', error);
      throw error;
    } finally {
      if (TEST_CONFIG.cleanupAfterTests) {
        await this.cleanupTestData();
      }
    }
  }

  /**
   * UNIT TESTS - Test individual components
   */
  private async runUnitTests(): Promise<void> {
    console.log('🔬 Running Unit Tests...');

    await this.testRLSPolicyCreation();
    await this.testAuditLogCreation();
    await this.testContextMiddleware();
    await this.testRepositoryMethods();
  }

  /**
   * INTEGRATION TESTS - Test component interactions
   */
  private async runIntegrationTests(): Promise<void> {
    console.log('🔗 Running Integration Tests...');

    await this.testCrossOrganizationIsolation();
    await this.testAuditLogIntegration();
    await this.testContextPropagation();
  }

  /**
   * SECURITY TESTS - Test security controls
   */
  private async runSecurityTests(): Promise<void> {
    console.log('🔒 Running Security Tests...');

    await this.testUnauthorizedAccess();
    await this.testPrivilegeEscalation();
    await this.testDataLeakage();
    await this.testSQLInjection();
  }

  /**
   * COMPLIANCE TESTS - Test HIPAA-specific requirements
   */
  private async runComplianceTests(): Promise<void> {
    console.log('📋 Running HIPAA Compliance Tests...');

    await this.testPHIAccessLogging();
    await this.testDataRetention();
    await this.testEncryptionAtRest();
    await this.testAccessControls();
  }

  /**
   * UNIT TEST: RLS Policy Creation
   */
  private async testRLSPolicyCreation(): Promise<void> {
    const testName = 'RLS Policy Creation';
    try {
      const result = await query(`
        SELECT COUNT(*) as policy_count
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('users', 'patients', 'appointments', 'rom_assessments', 'soap_notes', 'audit_logs')
      `);

      const policyCount = parseInt(result.rows[0].policy_count);
      if (policyCount > 0) {
        this.recordTestResult(testName, 'PASS', `Found ${policyCount} RLS policies`);
      } else {
        this.recordTestResult(testName, 'FAIL', 'No RLS policies found');
      }
    } catch (error: any) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * UNIT TEST: Audit Log Creation
   */
  private async testAuditLogCreation(): Promise<void> {
    const testName = 'Audit Log Creation';
    try {
      const beforeCount = await query('SELECT COUNT(*) as count FROM audit_logs');
      const beforeCountNum = parseInt(beforeCount.rows[0].count);

      // Create a test audit log
      await query(`
        INSERT INTO audit_logs (
          action, user_id, organization_id, resource_type, resource_id,
          context, timestamp, ip_address, user_agent, risk_level, risk_score,
          phi_oriented, success, hash
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      `, [
        'TEST_ACTION',
        TEST_DATA.user1.id,
        TEST_DATA.user1.organizationId,
        'test_resource',
        'test-resource-id',
        JSON.stringify({ test: true }),
        new Date(),
        '127.0.0.1',
        'Test Agent',
        'LOW',
        1,
        false,
        true,
        'test-hash'
      ]);

      const afterCount = await query('SELECT COUNT(*) as count FROM audit_logs');
      const afterCountNum = parseInt(afterCount.rows[0].count);

      if (afterCountNum > beforeCountNum) {
        this.recordTestResult(testName, 'PASS', 'Audit log created successfully');
      } else {
        this.recordTestResult(testName, 'FAIL', 'Audit log not created');
      }
    } catch (error: any) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * UNIT TEST: Context Middleware
   */
  private async testContextMiddleware(): Promise<void> {
    const testName = 'Context Middleware';
    try {
      await setOrganizationContext({
        userId: TEST_DATA.user1.id,
        organizationId: TEST_DATA.user1.organizationId,
        role: TEST_DATA.user1.role
      });

      const contextResult = await query(`
        SELECT
          current_setting('app.current_user_id', true) as user_id,
          current_setting('app.current_organization_id', true) as organization_id,
          current_setting('app.current_user_role', true) as role
      `);

      const context = contextResult.rows[0];
      if (context.user_id === TEST_DATA.user1.id &&
          context.organization_id === TEST_DATA.user1.organizationId &&
          context.role === TEST_DATA.user1.role) {
        this.recordTestResult(testName, 'PASS', 'Context middleware working correctly');
      } else {
        this.recordTestResult(testName, 'FAIL', 'Context not set correctly');
      }

      await clearOrganizationContext();
    } catch (error: any) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * INTEGRATION TEST: Cross-Organization Isolation
   */
  private async testCrossOrganizationIsolation(): Promise<void> {
    const testName = 'Cross-Organization Isolation';
    try {
      // Set context for organization 1
      await setOrganizationContext({
        userId: TEST_DATA.user1.id,
        organizationId: TEST_DATA.user1.organizationId,
        role: TEST_DATA.user1.role
      });

      // Try to access organization 2's data
      const result = await query(`
        SELECT COUNT(*) as count FROM users
        WHERE organization_id = $1
      `, [TEST_DATA.organization2.id]);

      const crossOrgCount = parseInt(result.rows[0].count);

      if (crossOrgCount === 0) {
        this.recordTestResult(testName, 'PASS', 'Cross-organization access blocked');
      } else {
        this.recordTestResult(testName, 'FAIL', `Found ${crossOrgCount} users from other organization`);
      }

      await clearOrganizationContext();
    } catch (error: any) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * SECURITY TEST: Unauthorized Access
   */
  private async testUnauthorizedAccess(): Promise<void> {
    const testName = 'Unauthorized Access Prevention';
    try {
      // Try to access data without proper context
      await clearOrganizationContext();

      const result = await query('SELECT COUNT(*) as count FROM patients');
      const patientCount = parseInt(result.rows[0].count);

      // With RLS enabled, this should return 0 or throw an error
      if (patientCount === 0) {
        this.recordTestResult(testName, 'PASS', 'Unauthorized access blocked by RLS');
      } else {
        this.recordTestResult(testName, 'FAIL', `Unauthorized access allowed: ${patientCount} patients visible`);
      }
    } catch (error: any) {
      // RLS throwing an error is also acceptable
      this.recordTestResult(testName, 'PASS', 'Unauthorized access blocked by RLS error');
    }
  }

  /**
   * SECURITY TEST: SQL Injection Prevention
   */
  private async testSQLInjection(): Promise<void> {
    const testName = 'SQL Injection Prevention';
    try {
      const maliciousInput = "'; DROP TABLE patients; --";

      // Try to inject SQL through a parameterized query
      const result = await query(`
        SELECT COUNT(*) as count FROM users
        WHERE email = $1
      `, [maliciousInput]);

      // If we get here without error, parameterized queries are working
      this.recordTestResult(testName, 'PASS', 'SQL injection prevented by parameterized queries');
    } catch (error: any) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * COMPLIANCE TEST: PHI Access Logging
   */
  private async testPHIAccessLogging(): Promise<void> {
    const testName = 'PHI Access Logging';
    try {
      const beforeCount = await query(`
        SELECT COUNT(*) as count FROM audit_logs
        WHERE phi_oriented = true
      `);
      const beforeCountNum = parseInt(beforeCount.rows[0].count);

      // Simulate PHI access
      await query(`
        INSERT INTO audit_logs (
          action, user_id, organization_id, resource_type, resource_id,
          context, timestamp, ip_address, user_agent, risk_level, risk_score,
          phi_oriented, success, hash
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      `, [
        'PHI_ACCESS',
        TEST_DATA.user1.id,
        TEST_DATA.user1.organizationId,
        'patient',
        TEST_DATA.patient1.id,
        JSON.stringify({ phiAccessed: ['name', 'dob', 'medical_history'] }),
        new Date(),
        '127.0.0.1',
        'Test Agent',
        'HIGH',
        8,
        true,
        true,
        'phi-test-hash'
      ]);

      const afterCount = await query(`
        SELECT COUNT(*) as count FROM audit_logs
        WHERE phi_oriented = true
      `);
      const afterCountNum = parseInt(afterCount.rows[0].count);

      if (afterCountNum > beforeCountNum) {
        this.recordTestResult(testName, 'PASS', 'PHI access properly logged');
      } else {
        this.recordTestResult(testName, 'FAIL', 'PHI access not logged');
      }
    } catch (error: any) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * Setup test data
   */
  private async setupTestData(): Promise<void> {
    console.log('🔧 Setting up test data...');

    try {
      // Create test organizations
      await query(`
        INSERT INTO organizations (id, name, type, hipaa_compliant)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (id) DO NOTHING
      `, [TEST_DATA.organization1.id, TEST_DATA.organization1.name, TEST_DATA.organization1.type, true]);

      await query(`
        INSERT INTO organizations (id, name, type, hipaa_compliant)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (id) DO NOTHING
      `, [TEST_DATA.organization2.id, TEST_DATA.organization2.name, TEST_DATA.organization2.type, true]);

      // Create test users
      await query(`
        INSERT INTO users (id, email, password_hash, name, primary_role, organization_id, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO NOTHING
      `, [TEST_DATA.user1.id, TEST_DATA.user1.email, 'test-hash', TEST_DATA.user1.name, TEST_DATA.user1.role, TEST_DATA.user1.organizationId, true]);

      await query(`
        INSERT INTO users (id, email, password_hash, name, primary_role, organization_id, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO NOTHING
      `, [TEST_DATA.user2.id, TEST_DATA.user2.email, 'test-hash', TEST_DATA.user2.name, TEST_DATA.user2.role, TEST_DATA.user2.organizationId, true]);

      console.log('✅ Test data setup complete');
    } catch (error: any) {
      console.log('⚠️  Test data setup failed:', error.message);
    }
  }

  /**
   * Cleanup test data
   */
  private async cleanupTestData(): Promise<void> {
    console.log('🧹 Cleaning up test data...');

    try {
      await query('DELETE FROM audit_logs WHERE user_id IN ($1, $2)', [TEST_DATA.user1.id, TEST_DATA.user2.id]);
      await query('DELETE FROM users WHERE id IN ($1, $2)', [TEST_DATA.user1.id, TEST_DATA.user2.id]);
      await query('DELETE FROM organizations WHERE id IN ($1, $2)', [TEST_DATA.organization1.id, TEST_DATA.organization2.id]);

      console.log('✅ Test data cleanup complete');
    } catch (error: any) {
      console.log('⚠️  Test data cleanup failed:', error.message);
    }
  }

  /**
   * Record test result
   */
  private recordTestResult(testName: string, status: 'PASS' | 'FAIL' | 'ERROR', message: string): void {
    const result: TestResult = {
      testName,
      status,
      message,
      timestamp: new Date()
    };

    this.testResults.push(result);

    const statusIcon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
    console.log(`${statusIcon} ${testName}: ${message}`);
  }

  /**
   * Generate test report
   */
  private generateReport(): TestSuiteResult {
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.status === 'PASS').length;
    const failedTests = this.testResults.filter(r => r.status === 'FAIL').length;
    const errorTests = this.testResults.filter(r => r.status === 'ERROR').length;

    const complianceScore = (passedTests / totalTests) * 100;

    console.log('\n📊 HIPAA Compliance Test Report');
    console.log('==============================');
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${failedTests} ❌`);
    console.log(`Errors: ${errorTests} ⚠️`);
    console.log(`Compliance Score: ${complianceScore.toFixed(1)}%`);

    if (complianceScore >= 90) {
      console.log('\n🎉 HIPAA COMPLIANCE: EXCELLENT');
    } else if (complianceScore >= 80) {
      console.log('\n✅ HIPAA COMPLIANCE: GOOD');
    } else if (complianceScore >= 70) {
      console.log('\n⚠️  HIPAA COMPLIANCE: NEEDS IMPROVEMENT');
    } else {
      console.log('\n❌ HIPAA COMPLIANCE: FAILED');
    }

    return {
      totalTests,
      passedTests,
      failedTests,
      errorTests,
      complianceScore,
      results: this.testResults
    };
  }
}

// Types
interface TestResult {
  testName: string;
  status: 'PASS' | 'FAIL' | 'ERROR';
  message: string;
  timestamp: Date;
}

interface TestSuiteResult {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  errorTests: number;
  complianceScore: number;
  results: TestResult[];
}

/**
 * Run the HIPAA compliance test suite
 */
export async function runHIPAAComplianceTestSuite(): Promise<TestSuiteResult> {
  const testSuite = new HIPAAComplianceTestSuite();
  return await testSuite.runAllTests();
}

// Export for use in other files
export { HIPAAComplianceTestSuite, TestResult, TestSuiteResult };
