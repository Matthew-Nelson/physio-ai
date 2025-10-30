/**
 * Migration System Tests
 * Tests for the transaction-based migration tracking system
 */

import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { getTestClient } from '../setup';

describe('Migration System', () => {
  let client: Client;

  beforeAll(() => {
    client = getTestClient();
  });

  describe('schema_migrations table', () => {
    it('should have schema_migrations tracking table', async () => {
      const result = await client.query(`
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public' AND tablename = 'schema_migrations'
      `);

      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].tablename).toBe('schema_migrations');
    });

    it('should have required columns in schema_migrations', async () => {
      const result = await client.query(`
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_name = 'schema_migrations'
        ORDER BY ordinal_position
      `);

      const columns = result.rows.map(r => r.column_name);
      expect(columns).toContain('id');
      expect(columns).toContain('filename');
      expect(columns).toContain('checksum');
      expect(columns).toContain('applied_at');
      expect(columns).toContain('execution_time_ms');
      expect(columns).toContain('applied_by');
    });

    it('should have unique constraint on filename', async () => {
      const result = await client.query(`
        SELECT constraint_name, constraint_type
        FROM information_schema.table_constraints
        WHERE table_name = 'schema_migrations'
        AND constraint_type = 'UNIQUE'
      `);

      expect(result.rows.length).toBeGreaterThan(0);
    });
  });

  describe('migration tracking', () => {
    it('should record all applied migrations', async () => {
      const result = await client.query(`
        SELECT filename, execution_time_ms
        FROM schema_migrations
        ORDER BY applied_at
      `);

      // Should have 5 migrations from Week 1
      expect(result.rows.length).toBeGreaterThanOrEqual(5);

      const filenames = result.rows.map(r => r.filename);
      expect(filenames).toContain('001_fresh_mvp_schema.sql');
      expect(filenames).toContain('002_add_cases_table.sql');
      expect(filenames).toContain('003_add_rom_keyframes.sql');
      expect(filenames).toContain('004_add_exercise_prescription.sql');
      expect(filenames).toContain('005_add_performance_indexes.sql');
    });

    it('should have execution time for all migrations', async () => {
      const result = await client.query(`
        SELECT filename, execution_time_ms
        FROM schema_migrations
      `);

      for (const row of result.rows) {
        expect(row.execution_time_ms).toBeGreaterThan(0);
      }
    });

    it('should have checksums for all migrations', async () => {
      const result = await client.query(`
        SELECT filename, checksum
        FROM schema_migrations
      `);

      for (const row of result.rows) {
        expect(row.checksum).toBeTruthy();
        expect(row.checksum).toHaveLength(64); // SHA-256 hex length
      }
    });
  });

  describe('idempotency', () => {
    it('should not re-run already applied migrations', async () => {
      const beforeCount = await client.query(
        'SELECT COUNT(*) as count FROM schema_migrations'
      );

      // Run migrations again (via direct import)
      const { migrateDatabase } = require('../../migrate-database.js');
      await migrateDatabase();

      const afterCount = await client.query(
        'SELECT COUNT(*) as count FROM schema_migrations'
      );

      // Count should be the same (no new migrations applied)
      expect(afterCount.rows[0].count).toBe(beforeCount.rows[0].count);
    });
  });
});
