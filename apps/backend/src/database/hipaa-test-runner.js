#!/usr/bin/env node

/**
 * HIPAA Compliance Test Runner
 *
 * This script demonstrates industry-standard HIPAA compliance testing
 * Run with: node hipaa-test-runner.js
 */

import { runHIPAAComplianceTestSuite } from './hipaa-test-suite.js';

async function main() {
  console.log('🏥 HIPAA Compliance Test Runner');
  console.log('================================\n');

  try {
    const result = await runHIPAAComplianceTestSuite();

    console.log('\n📋 Test Execution Summary:');
    console.log(`Total Tests Executed: ${result.totalTests}`);
    console.log(`Tests Passed: ${result.passedTests}`);
    console.log(`Tests Failed: ${result.failedTests}`);
    console.log(`Tests with Errors: ${result.errorTests}`);
    console.log(`Compliance Score: ${result.complianceScore.toFixed(1)}%`);

    if (result.failedTests > 0 || result.errorTests > 0) {
      console.log('\n❌ Failed Tests:');
      result.results
        .filter(r => r.status === 'FAIL' || r.status === 'ERROR')
        .forEach(r => {
          console.log(`  - ${r.testName}: ${r.message}`);
        });
    }

    // Exit with appropriate code
    if (result.complianceScore >= 90) {
      console.log('\n🎉 HIPAA Compliance: EXCELLENT');
      process.exit(0);
    } else if (result.complianceScore >= 80) {
      console.log('\n✅ HIPAA Compliance: GOOD');
      process.exit(0);
    } else {
      console.log('\n❌ HIPAA Compliance: FAILED');
      process.exit(1);
    }

  } catch (error: any) {
    console.error('\n💥 Test suite execution failed:', error.message);
    process.exit(1);
  }
}

// Run the test suite
main();
