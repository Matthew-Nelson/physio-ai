// Test setup for HIPAA compliance testing
// This file is run before each test file

import { Pool } from 'pg';

// Test database configuration
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://matthewnelson@localhost:5432/physio_ai_hipaa';

// Global test setup
beforeAll(async () => {
  // Set up test database connection
  global.testPool = new Pool({ connectionString: TEST_DATABASE_URL });

  // Verify database connection
  try {
    await global.testPool.query('SELECT 1');
    console.log('✅ Test database connection established');
  } catch (error) {
    console.error('❌ Test database connection failed:', error);
    throw error;
  }
});

// Global test teardown
afterAll(async () => {
  if (global.testPool) {
    await global.testPool.end();
    console.log('✅ Test database connection closed');
  }
});

// Test timeout
jest.setTimeout(30000);
