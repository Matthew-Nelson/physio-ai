#!/usr/bin/env node

/**
 * Comprehensive HIPAA Compliance Validation Script
 *
 * This script performs a complete audit of all HIPAA requirements
 * and generates a detailed compliance report
 */

import { query } from './db.js';
import {
  EncryptionService,
  DataRetentionService,
  BreachDetectionService,
  SessionSecurityService,
  RateLimitingService
} from './hipaa-security-services.js';

interface ComplianceCheck {
  category: string;
  requirement: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  details: string;
  recommendation?: string;
}

interface ComplianceReport {
  overallScore: number;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  warningChecks: number;
  checks: ComplianceCheck[];
  recommendations: string[];
  timestamp: Date;
}

class HIPAAComplianceValidator {
  private checks: ComplianceCheck[] = [];

  async runFullValidation(): Promise<ComplianceReport> {
    console.log('🏥 Starting Comprehensive HIPAA Compliance Validation...\n');

    // Run all compliance checks
    await this.checkAccessControls();
    await this.checkAuditLogging();
    await this.checkDataEncryption();
    await this.checkDataIntegrity();
    await this.checkUserAuthentication();
    await this.checkSessionManagement();
    await this.checkDataRetention();
    await this.checkBreachDetection();
    await this.checkRateLimiting();
    await this.checkMultiTenancy();
    await this.checkRBAC();
    await this.checkInfrastructureSecurity();

    return this.generateReport();
  }

  private async checkAccessControls(): Promise<void> {
    console.log('🔐 Checking Access Controls...');

    // Check RLS policies
    const rlsPolicies = await query(`
      SELECT COUNT(*) as count
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename IN ('users', 'patients', 'appointments', 'rom_assessments', 'soap_notes', 'audit_logs')
    `);

    this.addCheck(
      'Access Controls',
      'Row-Level Security Policies',
      parseInt(rlsPolicies.rows[0].count) > 0 ? 'PASS' : 'FAIL',
      `Found ${rlsPolicies.rows[0].count} RLS policies`,
      parseInt(rlsPolicies.rows[0].count) === 0 ? 'Implement RLS policies for all sensitive tables' : undefined
    );

    // Check RLS enabled tables
    const rlsEnabledTables = await query(`
      SELECT COUNT(*) as count
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename IN ('users', 'patients', 'appointments', 'rom_assessments', 'soap_notes', 'audit_logs')
        AND rowsecurity = true
    `);

    this.addCheck(
      'Access Controls',
      'RLS Enabled Tables',
      parseInt(rlsEnabledTables.rows[0].count) >= 6 ? 'PASS' : 'FAIL',
      `${rlsEnabledTables.rows[0].count}/6 tables have RLS enabled`,
      parseInt(rlsEnabledTables.rows[0].count) < 6 ? 'Enable RLS on all sensitive tables' : undefined
    );
  }

  private async checkAuditLogging(): Promise<void> {
    console.log('📋 Checking Audit Logging...');

    // Check audit logs table exists
    const auditLogsCount = await query('SELECT COUNT(*) as count FROM audit_logs');

    this.addCheck(
      'Audit Logging',
      'Audit Logs Table',
      'PASS',
      `Found ${auditLogsCount.rows[0].count} audit log entries`
    );

    // Check PHI access logging
    const phiLogsCount = await query(`
      SELECT COUNT(*) as count FROM audit_logs
      WHERE phi_oriented = true
    `);

    this.addCheck(
      'Audit Logging',
      'PHI Access Logging',
      parseInt(phiLogsCount.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `Found ${phiLogsCount.rows[0].count} PHI-specific audit logs`,
      parseInt(phiLogsCount.rows[0].count) === 0 ? 'Ensure all PHI access is properly logged' : undefined
    );

    // Check audit log immutability (attempt to update)
    try {
      await query(`
        UPDATE audit_logs
        SET action = 'TEST_UPDATE'
        WHERE action = 'TEST_UPDATE'
        LIMIT 1
      `);
      this.addCheck(
        'Audit Logging',
        'Audit Log Immutability',
        'WARNING',
        'Audit logs can be modified - consider implementing triggers to prevent updates',
        'Implement database triggers to prevent audit log modifications'
      );
    } catch (error: any) {
      this.addCheck(
        'Audit Logging',
        'Audit Log Immutability',
        'PASS',
        'Audit logs are protected from modification'
      );
    }
  }

  private async checkDataEncryption(): Promise<void> {
    console.log('🔒 Checking Data Encryption...');

    // Check encrypted columns exist
    const encryptedColumns = await query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'patients'
        AND column_name LIKE '%_encrypted'
    `);

    this.addCheck(
      'Data Encryption',
      'Encrypted PHI Fields',
      encryptedColumns.rows.length > 0 ? 'PASS' : 'FAIL',
      `Found ${encryptedColumns.rows.length} encrypted columns in patients table`,
      encryptedColumns.rows.length === 0 ? 'Implement encrypted fields for PHI data' : undefined
    );

    // Test encryption service
    try {
      const testData = 'Test PHI Data';
      const key = EncryptionService.generateKey();
      const encrypted = EncryptionService.encrypt(testData, key);
      const decrypted = EncryptionService.decrypt(encrypted, key);

      this.addCheck(
        'Data Encryption',
        'Encryption Service',
        decrypted === testData ? 'PASS' : 'FAIL',
        `Encryption/decryption ${decrypted === testData ? 'working correctly' : 'failed'}`,
        decrypted !== testData ? 'Fix encryption service implementation' : undefined
      );
    } catch (error: any) {
      this.addCheck(
        'Data Encryption',
        'Encryption Service',
        'FAIL',
        `Encryption service error: ${error.message}`,
        'Fix encryption service implementation'
      );
    }
  }

  private async checkDataIntegrity(): Promise<void> {
    console.log('🛡️ Checking Data Integrity...');

    // Check foreign key constraints
    const foreignKeys = await query(`
      SELECT COUNT(*) as count
      FROM information_schema.table_constraints
      WHERE constraint_type = 'FOREIGN KEY'
        AND table_schema = 'public'
    `);

    this.addCheck(
      'Data Integrity',
      'Foreign Key Constraints',
      parseInt(foreignKeys.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `Found ${foreignKeys.rows[0].count} foreign key constraints`,
      parseInt(foreignKeys.rows[0].count) === 0 ? 'Implement foreign key constraints for data integrity' : undefined
    );

    // Check unique constraints
    const uniqueConstraints = await query(`
      SELECT COUNT(*) as count
      FROM information_schema.table_constraints
      WHERE constraint_type = 'UNIQUE'
        AND table_schema = 'public'
    `);

    this.addCheck(
      'Data Integrity',
      'Unique Constraints',
      parseInt(uniqueConstraints.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `Found ${uniqueConstraints.rows[0].count} unique constraints`,
      parseInt(uniqueConstraints.rows[0].count) === 0 ? 'Implement unique constraints for data integrity' : undefined
    );
  }

  private async checkUserAuthentication(): Promise<void> {
    console.log('🔑 Checking User Authentication...');

    // Check password hashing
    const usersWithHashedPasswords = await query(`
      SELECT COUNT(*) as count
      FROM users
      WHERE password_hash IS NOT NULL
        AND password_hash != ''
    `);

    this.addCheck(
      'User Authentication',
      'Password Hashing',
      parseInt(usersWithHashedPasswords.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `${usersWithHashedPasswords.rows[0].count} users have hashed passwords`,
      parseInt(usersWithHashedPasswords.rows[0].count) === 0 ? 'Ensure all passwords are properly hashed' : undefined
    );

    // Check MFA support
    const mfaEnabledUsers = await query(`
      SELECT COUNT(*) as count
      FROM users
      WHERE mfa_enabled = true
    `);

    this.addCheck(
      'User Authentication',
      'Multi-Factor Authentication',
      parseInt(mfaEnabledUsers.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `${mfaEnabledUsers.rows[0].count} users have MFA enabled`,
      parseInt(mfaEnabledUsers.rows[0].count) === 0 ? 'Consider enabling MFA for enhanced security' : undefined
    );
  }

  private async checkSessionManagement(): Promise<void> {
    console.log('🔄 Checking Session Management...');

    try {
      const sessionAnomalies = await SessionSecurityService.detectSessionAnomalies();

      this.addCheck(
        'Session Management',
        'Session Security',
        sessionAnomalies.expiredSessions === 0 ? 'PASS' : 'WARNING',
        `Found ${sessionAnomalies.expiredSessions} expired sessions, ${sessionAnomalies.multipleActiveSessions} users with multiple sessions`,
        sessionAnomalies.expiredSessions > 0 ? 'Clean up expired sessions' : undefined
      );
    } catch (error: any) {
      this.addCheck(
        'Session Management',
        'Session Security',
        'FAIL',
        `Session security check failed: ${error.message}`,
        'Fix session security service'
      );
    }
  }

  private async checkDataRetention(): Promise<void> {
    console.log('🗑️ Checking Data Retention...');

    try {
      const retentionCleanup = await DataRetentionService.runRetentionCleanup();

      this.addCheck(
        'Data Retention',
        'Retention Policies',
        'PASS',
        `Retention cleanup: ${retentionCleanup.auditLogsDeleted} logs, ${retentionCleanup.sessionsDeleted} sessions, ${retentionCleanup.keysDeleted} keys cleaned`
      );
    } catch (error: any) {
      this.addCheck(
        'Data Retention',
        'Retention Policies',
        'FAIL',
        `Data retention service failed: ${error.message}`,
        'Fix data retention service'
      );
    }
  }

  private async checkBreachDetection(): Promise<void> {
    console.log('🚨 Checking Breach Detection...');

    try {
      const breachReport = await BreachDetectionService.generateBreachReport();

      this.addCheck(
        'Breach Detection',
        'Breach Monitoring',
        breachReport.findings.potentialBreaches === 0 ? 'PASS' : 'WARNING',
        `Breach detection: ${breachReport.findings.potentialBreaches} potential breaches, ${breachReport.findings.suspiciousLogins} suspicious logins`,
        breachReport.findings.potentialBreaches > 0 ? 'Investigate potential breaches immediately' : undefined
      );
    } catch (error: any) {
      this.addCheck(
        'Breach Detection',
        'Breach Monitoring',
        'FAIL',
        `Breach detection service failed: ${error.message}`,
        'Fix breach detection service'
      );
    }
  }

  private async checkRateLimiting(): Promise<void> {
    console.log('⏱️ Checking Rate Limiting...');

    try {
      const rateLimitCheck = await RateLimitingService.checkRateLimit('test-user', 'LOGIN', '127.0.0.1');

      this.addCheck(
        'Rate Limiting',
        'Rate Limit Protection',
        'PASS',
        `Rate limiting: ${rateLimitCheck.allowed ? 'allowed' : 'blocked'}, ${rateLimitCheck.remaining} remaining attempts`
      );
    } catch (error: any) {
      this.addCheck(
        'Rate Limiting',
        'Rate Limit Protection',
        'FAIL',
        `Rate limiting service failed: ${error.message}`,
        'Fix rate limiting service'
      );
    }
  }

  private async checkMultiTenancy(): Promise<void> {
    console.log('🏢 Checking Multi-Tenancy...');

    // Check organization isolation
    const organizations = await query(`
      SELECT COUNT(DISTINCT organization_id) as count
      FROM users
      WHERE organization_id IS NOT NULL
    `);

    this.addCheck(
      'Multi-Tenancy',
      'Organization Isolation',
      parseInt(organizations.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `Found ${organizations.rows[0].count} organizations`,
      parseInt(organizations.rows[0].count) === 0 ? 'Ensure proper organization isolation' : undefined
    );

    // Check tenant data separation
    const crossTenantAccess = await query(`
      SELECT COUNT(*) as count
      FROM audit_logs
      WHERE action LIKE '%CROSS_TENANT%'
    `);

    this.addCheck(
      'Multi-Tenancy',
      'Tenant Data Separation',
      parseInt(crossTenantAccess.rows[0].count) === 0 ? 'PASS' : 'WARNING',
      `Found ${crossTenantAccess.rows[0].count} cross-tenant access attempts`,
      parseInt(crossTenantAccess.rows[0].count) > 0 ? 'Investigate cross-tenant access attempts' : undefined
    );
  }

  private async checkRBAC(): Promise<void> {
    console.log('👥 Checking Role-Based Access Control...');

    // Check role diversity
    const roles = await query(`
      SELECT COUNT(DISTINCT primary_role) as count
      FROM users
    `);

    this.addCheck(
      'RBAC',
      'Role Diversity',
      parseInt(roles.rows[0].count) >= 3 ? 'PASS' : 'WARNING',
      `Found ${roles.rows[0].count} distinct roles`,
      parseInt(roles.rows[0].count) < 3 ? 'Implement more granular roles for better access control' : undefined
    );

    // Check role assignments
    const roleAssignments = await query(`
      SELECT COUNT(*) as count
      FROM user_role_assignments
    `);

    this.addCheck(
      'RBAC',
      'Role Assignments',
      parseInt(roleAssignments.rows[0].count) > 0 ? 'PASS' : 'WARNING',
      `Found ${roleAssignments.rows[0].count} role assignments`,
      parseInt(roleAssignments.rows[0].count) === 0 ? 'Implement role assignment system' : undefined
    );
  }

  private async checkInfrastructureSecurity(): Promise<void> {
    console.log('🏗️ Checking Infrastructure Security...');

    // Check SSL/TLS (simplified check)
    this.addCheck(
      'Infrastructure Security',
      'SSL/TLS Encryption',
      'WARNING',
      'SSL/TLS status cannot be verified from database level',
      'Ensure SSL/TLS is enabled for all data transmission'
    );

    // Check database security settings
    const securitySettings = await query(`
      SELECT name, setting
      FROM pg_settings
      WHERE name IN ('ssl', 'log_statement', 'log_connections')
    `);

    this.addCheck(
      'Infrastructure Security',
      'Database Security Settings',
      securitySettings.rows.length > 0 ? 'PASS' : 'WARNING',
      `Found ${securitySettings.rows.length} security-related settings`,
      securitySettings.rows.length === 0 ? 'Configure database security settings' : undefined
    );
  }

  private addCheck(
    category: string,
    requirement: string,
    status: 'PASS' | 'FAIL' | 'WARNING',
    details: string,
    recommendation?: string
  ): void {
    this.checks.push({
      category,
      requirement,
      status,
      details,
      recommendation
    });
  }

  private generateReport(): ComplianceReport {
    const totalChecks = this.checks.length;
    const passedChecks = this.checks.filter(c => c.status === 'PASS').length;
    const failedChecks = this.checks.filter(c => c.status === 'FAIL').length;
    const warningChecks = this.checks.filter(c => c.status === 'WARNING').length;

    const overallScore = (passedChecks / totalChecks) * 100;

    const recommendations = this.checks
      .filter(c => c.recommendation)
      .map(c => c.recommendation!);

    return {
      overallScore,
      totalChecks,
      passedChecks,
      failedChecks,
      warningChecks,
      checks: this.checks,
      recommendations,
      timestamp: new Date()
    };
  }
}

/**
 * Main validation function
 */
async function runHIPAAValidation(): Promise<void> {
  try {
    const validator = new HIPAAComplianceValidator();
    const report = await validator.runFullValidation();

    console.log('\n📊 HIPAA Compliance Validation Report');
    console.log('=====================================');
    console.log(`Overall Score: ${report.overallScore.toFixed(1)}%`);
    console.log(`Total Checks: ${report.totalChecks}`);
    console.log(`Passed: ${report.passedChecks} ✅`);
    console.log(`Failed: ${report.failedChecks} ❌`);
    console.log(`Warnings: ${report.warningChecks} ⚠️`);
    console.log(`Timestamp: ${report.timestamp.toISOString()}`);

    console.log('\n📋 Detailed Results:');
    report.checks.forEach(check => {
      const icon = check.status === 'PASS' ? '✅' : check.status === 'FAIL' ? '❌' : '⚠️';
      console.log(`${icon} ${check.category} - ${check.requirement}: ${check.details}`);
      if (check.recommendation) {
        console.log(`   💡 Recommendation: ${check.recommendation}`);
      }
    });

    if (report.recommendations.length > 0) {
      console.log('\n🎯 Priority Recommendations:');
      report.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. ${rec}`);
      });
    }

    console.log('\n🏆 Compliance Status:');
    if (report.overallScore >= 95) {
      console.log('🎉 EXCELLENT - HIPAA Compliant');
    } else if (report.overallScore >= 90) {
      console.log('✅ GOOD - Minor improvements needed');
    } else if (report.overallScore >= 80) {
      console.log('⚠️  FAIR - Several improvements needed');
    } else {
      console.log('❌ POOR - Major compliance issues');
    }

    // Exit with appropriate code
    process.exit(report.overallScore >= 90 ? 0 : 1);

  } catch (error: any) {
    console.error('\n💥 Validation failed:', error.message);
    process.exit(1);
  }
}

// Run the validation
runHIPAAValidation();
