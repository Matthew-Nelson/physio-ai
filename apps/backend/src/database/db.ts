import { Pool } from 'pg';

/**
 * Database Connection Pool
 *
 * A "pool" is like a waiting room of database connections.
 * Instead of opening/closing a connection for each query (slow),
 * we keep several connections ready to use (fast).
 */

// Get database URL from environment variable or use HIPAA database default
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:[PASSWORD]@localhost:5432/physio_ai_hipaa';

// Create connection pool
export const pool = new Pool({
  connectionString: DATABASE_URL,
  // Maximum number of connections in the pool
  max: 20,
  // Close idle connections after 30 seconds
  idleTimeoutMillis: 30000,
  // Return an error after 2 seconds if connection can't be acquired
  connectionTimeoutMillis: 2000,
  // SSL configuration for production databases (required by Render, etc.)
  ssl: DATABASE_URL.includes('localhost') ? false : {
    rejectUnauthorized: false
  }
});

/**
 * Test database connection
 */
export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('✅ Database connected:', result.rows[0].now);
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}

/**
 * Helper function to run queries
 * This makes it easier to query the database from resolvers
 */
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

/**
 * Close all connections (useful for graceful shutdown)
 */
export async function closePool(): Promise<void> {
  await pool.end();
  console.log('Database pool closed');
}


