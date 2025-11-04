# Physio AI - Revised Architecture Roadmap

**Document Version:** 2.0 (Revised)
**Date:** October 29, 2025
**Status:** Recommended Plan
**Author:** Technical Architecture Review (Revised)

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Key Differences from Original Plan](#key-differences-from-original-plan)
3. [Critical Missing Pieces](#critical-missing-pieces)
4. [Revised Priority Assessment](#revised-priority-assessment)
5. [6-Week Implementation Roadmap](#6-week-implementation-roadmap)
6. [Deferred Improvements](#deferred-improvements)
7. [Data Layer Decision Framework](#data-layer-decision-framework)
8. [Success Metrics](#success-metrics)
9. [Risk Analysis](#risk-analysis)
10. [Next Steps](#next-steps)

---

## Executive Summary

### Agreement with Original Assessment

The original plan correctly identifies:
- ✅ Monolithic backend files are the #1 problem
- ✅ Lack of testing is a HIPAA compliance risk
- ✅ Manual SQL mapping is error-prone and slow
- ✅ Domain-driven modularization is the right approach
- ✅ Better error handling and validation are needed

### Key Differences in This Revision

This revised plan makes critical changes:

1. **🔥 CRITICAL ADDITIONS**
   - DataLoader implementation (prevents N+1 queries) - Day 1 priority
   - Database indexes (10-100x query speedup) - Day 1 priority
   - Migration tracking fix (prevents data corruption) - Day 1 priority
   - Caching strategy (user lookups, session management)
   - Background job queue (async processing for emails, reports)
   - File storage planning (HIPAA-compliant S3)

2. **⚠️ APPROACH CHANGES**
   - Tests FIRST (before refactoring, not during)
   - Don't commit to Prisma without POC evaluation
   - Optional service layer (start simpler, add later)
   - Evaluate Drizzle ORM as Prisma alternative
   - Defer premature optimizations (Turborepo, GraphQL codegen)

3. **⏱️ TIMELINE CHANGES**
   - 6 weeks instead of 8 weeks (more realistic for MVP stage)
   - More aggressive Week 1 (fix critical safety issues immediately)
   - Week 3 dedicated to data layer evaluation (POC comparison)
   - Defer non-essential improvements to post-MVP phase

### Recommended Investment

- **Time**: 6 weeks of focused work (vs. 8 weeks in original plan)
- **Approach**: Test-first, evaluate-then-commit, incremental
- **Payoff**: Same 3-5x development speed improvement
- **Risk Mitigation**: Evidence-based decisions, safety-first priorities

---

## Key Differences from Original Plan

### What We're Adding (Critical Omissions)

| Missing Piece | Why Critical | When to Add |
|---------------|-------------|-------------|
| **DataLoader** | Prevents N+1 queries (100x database calls → 2 calls) | Week 1, Day 1 |
| **Database Indexes** | 10-100x query performance improvement | Week 1, Day 1 |
| **Migration Tracking Fix** | Current system can corrupt production data | Week 1, Day 1 |
| **Caching Layer** | Reduces DB load, faster auth checks | Week 3 |
| **Background Jobs** | Required for emails, reports, async processing | Week 3 |
| **File Storage Plan** | Will need S3 for documents, videos, PDFs | Week 3 |
| **Rate Limiting** | Security requirement for production | Week 4 |

### What We're Changing (Approach Differences)

| Original Plan | Revised Plan | Rationale |
|---------------|--------------|-----------|
| Commit to Prisma ORM | Evaluate Prisma vs. Drizzle vs. SQL | Evidence-based decision, Drizzle may be better fit |
| Service layer required | Service layer optional | Start simpler for team size, add when needed |
| Test during refactoring | Test BEFORE refactoring | Safety net enables confident refactoring |
| 8 weeks timeline | 6 weeks timeline | Focus on critical items, defer optimization |
| Turborepo in Phase 3 | Defer Turborepo | Premature optimization, not needed at current scale |
| GraphQL codegen in Phase 2 | Defer GraphQL codegen | Not valuable with single consumer |

### What We're Deferring (Premature Optimizations)

These are good ideas but not urgent for MVP stage:

- **Turborepo**: Only needed when builds are 5+ minutes or team is 5+ devs
- **GraphQL Code Generation**: Only valuable with multiple client apps
- **Advanced Apollo Optimizations**: Can do basic optimizations now, defer complex ones
- **Comprehensive Frontend Refactoring**: Do minimal improvements, full refactor later
- **Sentry/Monitoring**: Important but can add in Week 6 or post-launch

---

## Critical Missing Pieces

### 1. DataLoader - GraphQL N+1 Query Prevention 🔥

**Priority**: CRITICAL - Implement Day 1
**Estimated Effort**: 4 hours
**Impact**: 10-100x reduction in database queries

#### The Problem

Without DataLoader, your GraphQL API makes excessive database queries:

```graphql
# Query 100 patients with their assigned clinicians
{
  patients {              # 1 database query
    id
    firstName
    lastName
    assignedClinician {   # 100 additional database queries! (one per patient)
      id
      name
      email
    }
  }
}

# Total: 101 database queries for a simple page load 🔥
```

This will cause:
- Slow page loads (100ms becomes 10 seconds)
- Database connection exhaustion
- Increased hosting costs
- Poor user experience

#### The Solution

```typescript
// apps/backend/src/dataloaders/user-loader.ts
import DataLoader from 'dataloader';
import { query } from '../database/db';

interface User {
  id: string;
  name: string;
  email: string;
  // ... other fields
}

export function createUserLoader() {
  return new DataLoader<string, User | null>(
    async (userIds: readonly string[]) => {
      // Batch all user requests into ONE query
      const result = await query(
        'SELECT * FROM users WHERE id = ANY($1)',
        [userIds]
      );

      // Create a map for O(1) lookups
      const userMap = new Map(
        result.rows.map(row => [row.id, mapUser(row)])
      );

      // Return users in the same order as requested IDs
      // (DataLoader requires exact order matching)
      return userIds.map(id => userMap.get(id) || null);
    },
    {
      // Cache results for the duration of a single request
      cache: true,
      // Batch requests within 10ms window
      batchScheduleFn: (callback) => setTimeout(callback, 10)
    }
  );
}

// apps/backend/src/dataloaders/index.ts
export interface DataLoaders {
  users: DataLoader<string, User | null>;
  patients: DataLoader<string, Patient | null>;
  organizations: DataLoader<string, Organization | null>;
}

export function createDataLoaders(): DataLoaders {
  return {
    users: createUserLoader(),
    patients: createPatientLoader(),
    organizations: createOrganizationLoader()
  };
}

// apps/backend/src/server.ts
import { createDataLoaders } from './dataloaders';

const server = new ApolloServer({
  typeDefs,
  resolvers,
  context: async ({ req }) => {
    const user = await authenticateUser(req);
    return {
      user,
      // Create fresh loaders for each request
      loaders: createDataLoaders()
    };
  }
});

// apps/backend/src/resolvers-mvp.ts (updated)
export const resolvers = {
  Query: {
    patients: async (_, __, context) => {
      const result = await query(
        'SELECT * FROM patients WHERE organization_id = $1',
        [context.user.organization_id]
      );
      return result.rows.map(mapPatient);
    }
  },

  Patient: {
    // BEFORE: N+1 query problem
    // assignedClinician: async (patient) => {
    //   const result = await query(
    //     'SELECT * FROM users WHERE id = $1',
    //     [patient.assigned_clinician_id]
    //   );
    //   return result.rows[0];
    // }

    // AFTER: Batched with DataLoader
    assignedClinician: async (patient, _, context) => {
      if (!patient.assigned_clinician_id) return null;
      return context.loaders.users.load(patient.assigned_clinician_id);
    }
  }
};
```

**Result**: 101 queries → 2 queries (50x improvement!)

#### Installation

```bash
npm install dataloader
```

#### Where to Add DataLoaders

Implement loaders for all foreign key relationships:

```
✅ Priority 1 (Week 1):
- users (for assignedClinician, createdBy, etc.)
- patients (for case.patient)
- organizations (for user.organization)

✅ Priority 2 (Week 2):
- cases (for rom_sessions.case)
- exercises (for prescriptions.exercise)
- rom_sessions (for keyframes.session)
```

**Testing DataLoader:**

```typescript
// tests/performance/dataloader.test.ts
import { createDataLoaders } from '../src/dataloaders';

describe('DataLoader Performance', () => {
  it('should batch user lookups', async () => {
    const loaders = createDataLoaders();
    const spy = jest.spyOn(db, 'query');

    // Request same user 10 times
    const promises = Array(10).fill(null).map(() =>
      loaders.users.load('user-123')
    );

    await Promise.all(promises);

    // Should only query database ONCE
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
```

---

### 2. Database Indexes - Query Performance 🔥

**Priority**: CRITICAL - Implement Day 1
**Estimated Effort**: 2 hours
**Impact**: 10-100x query speedup on filtered queries

#### The Problem

Without proper indexes, PostgreSQL performs **full table scans**:

```sql
-- Query without index on organization_id
SELECT * FROM patients WHERE organization_id = 'org-123';

-- PostgreSQL scans EVERY ROW in the table:
-- 10 patients: 10ms
-- 100 patients: 50ms
-- 1,000 patients: 500ms
-- 10,000 patients: 5,000ms (5 seconds!) 🔥
```

#### Check Current Indexes

```sql
-- Run this to see what indexes currently exist
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

#### Essential Indexes to Add

```sql
-- apps/backend/migrations/005_add_performance_indexes.sql

-- ==================================================
-- Multi-tenancy filters (used in EVERY query)
-- ==================================================

-- Patients table
CREATE INDEX IF NOT EXISTS idx_patients_organization_id
  ON patients(organization_id);

CREATE INDEX IF NOT EXISTS idx_patients_assigned_clinician
  ON patients(assigned_clinician_id);

-- Composite index for common query: active patients by org
CREATE INDEX IF NOT EXISTS idx_patients_org_active
  ON patients(organization_id, is_active)
  WHERE is_active = true;

-- Cases table
CREATE INDEX IF NOT EXISTS idx_cases_organization_id
  ON cases(organization_id);

CREATE INDEX IF NOT EXISTS idx_cases_patient_id
  ON cases(patient_id);

-- ROM Sessions
CREATE INDEX IF NOT EXISTS idx_rom_sessions_organization_id
  ON rom_sessions(organization_id);

CREATE INDEX IF NOT EXISTS idx_rom_sessions_patient_id
  ON rom_sessions(patient_id);

CREATE INDEX IF NOT EXISTS idx_rom_sessions_case_id
  ON rom_sessions(case_id);

-- ROM Keyframes
CREATE INDEX IF NOT EXISTS idx_rom_keyframes_session_id
  ON rom_keyframes(session_id);

-- Exercises
CREATE INDEX IF NOT EXISTS idx_exercises_organization_id
  ON exercises(organization_id);

-- Exercise Prescriptions
CREATE INDEX IF NOT EXISTS idx_exercise_prescriptions_case_id
  ON exercise_prescriptions(case_id);

CREATE INDEX IF NOT EXISTS idx_exercise_prescriptions_exercise_id
  ON exercise_prescriptions(exercise_id);

-- Exercise Logs
CREATE INDEX IF NOT EXISTS idx_exercise_logs_prescription_id
  ON exercise_logs(prescription_id);

-- Appointments
CREATE INDEX IF NOT EXISTS idx_appointments_organization_id
  ON appointments(organization_id);

CREATE INDEX IF NOT EXISTS idx_appointments_patient_id
  ON appointments(patient_id);

CREATE INDEX IF NOT EXISTS idx_appointments_clinician_id
  ON appointments(clinician_id);

-- Composite index for appointment queries by date
CREATE INDEX IF NOT EXISTS idx_appointments_org_date
  ON appointments(organization_id, appointment_date);

-- Users
CREATE INDEX IF NOT EXISTS idx_users_organization_id
  ON users(organization_id);

CREATE INDEX IF NOT EXISTS idx_users_email
  ON users(email);

-- ==================================================
-- Audit logs (critical for HIPAA queries)
-- ==================================================

CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id
  ON audit_logs(organization_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id
  ON audit_logs(user_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_resource
  ON audit_logs(resource_type, resource_id);

-- Time-based queries (show me last 30 days of access)
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON audit_logs(created_at DESC);

-- Composite for common audit query: org + time range
CREATE INDEX IF NOT EXISTS idx_audit_logs_org_time
  ON audit_logs(organization_id, created_at DESC);

-- ==================================================
-- Search indexes (if using text search)
-- ==================================================

-- Patient name search (case-insensitive)
CREATE INDEX IF NOT EXISTS idx_patients_last_name_lower
  ON patients(LOWER(last_name));

CREATE INDEX IF NOT EXISTS idx_patients_first_name_lower
  ON patients(LOWER(first_name));

-- For full-text search (more advanced)
-- CREATE INDEX idx_patients_fulltext
--   ON patients USING gin(to_tsvector('english', first_name || ' ' || last_name));

-- ==================================================
-- Verify indexes were created
-- ==================================================
SELECT
  tablename,
  indexname,
  pg_size_pretty(pg_relation_size(indexrelid)) as size
FROM pg_indexes
JOIN pg_class ON pg_class.relname = indexname
WHERE schemaname = 'public'
  AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;
```

#### Performance Testing

```typescript
// tests/performance/query-performance.test.ts

describe('Query Performance with Indexes', () => {
  beforeAll(async () => {
    // Create 1000 test patients across 10 orgs
    await seedLargeDataset();
  });

  it('should query patients by org in < 50ms', async () => {
    const start = Date.now();

    const result = await query(
      'SELECT * FROM patients WHERE organization_id = $1 AND is_active = true',
      ['org-123']
    );

    const duration = Date.now() - start;

    expect(duration).toBeLessThan(50); // Should be < 50ms
    expect(result.rows.length).toBeGreaterThan(0);
  });

  it('should query audit logs by time range in < 100ms', async () => {
    const start = Date.now();

    const result = await query(
      'SELECT * FROM audit_logs WHERE organization_id = $1 AND created_at > $2 ORDER BY created_at DESC',
      ['org-123', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)]
    );

    const duration = Date.now() - start;

    expect(duration).toBeLessThan(100);
  });
});
```

#### Index Maintenance

```sql
-- Check index usage (run after a few days in production)
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan as scans,
  idx_tup_read as tuples_read,
  idx_tup_fetch as tuples_fetched,
  pg_size_pretty(pg_relation_size(indexrelid)) as size
FROM pg_stat_user_indexes
ORDER BY idx_scan ASC, pg_relation_size(indexrelid) DESC;

-- If idx_scan is 0, consider removing the index (not being used)

-- Reindex if needed (after bulk inserts or updates)
REINDEX TABLE patients;
```

---

### 3. Migration Tracking System - Production Safety 🔥

**Priority**: CRITICAL - Implement Day 1 (BEFORE any other work)
**Estimated Effort**: 2 hours
**Impact**: Prevents data corruption, enables safe deployments

#### The Problem

Current `migrate-database.js` runs ALL migrations EVERY time:

```javascript
// apps/backend/migrate-database.js (CURRENT - DANGEROUS!)
const migrationFiles = fs.readdirSync(migrationsDir)
  .filter(file => file.endsWith('.sql'))
  .sort();

for (const migrationFile of migrationFiles) {
  const sql = fs.readFileSync(migrationPath, 'utf8');
  await client.query(sql);  // Runs every migration, every deployment!
}
```

**What can go wrong:**
- ❌ Migrations run multiple times (duplicate data)
- ❌ No transactional safety (fail halfway = corrupt state)
- ❌ No rollback capability
- ❌ Relies on manual `IF NOT EXISTS` (error-prone)
- ❌ No migration history tracking

#### The Solution

```javascript
// apps/backend/migrate-database.js (REVISED - SAFE)
require('dotenv').config();
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // =====================================================
    // Step 1: Create tracking table if it doesn't exist
    // =====================================================
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        checksum VARCHAR(64),
        execution_time_ms INTEGER
      );
    `);
    console.log('✅ Migration tracking table ready');

    // =====================================================
    // Step 2: Get list of already-applied migrations
    // =====================================================
    const { rows: completedMigrations } = await client.query(
      'SELECT filename, checksum FROM schema_migrations ORDER BY applied_at'
    );
    const completedSet = new Set(completedMigrations.map(m => m.filename));

    console.log(`📊 ${completedMigrations.length} migrations already applied`);

    // =====================================================
    // Step 3: Get list of migration files
    // =====================================================
    const migrationsDir = path.join(__dirname, 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort(); // Alphabetical order

    console.log(`📁 ${migrationFiles.length} migration files found`);

    // =====================================================
    // Step 4: Run only NEW migrations
    // =====================================================
    let appliedCount = 0;

    for (const filename of migrationFiles) {
      if (completedSet.has(filename)) {
        console.log(`⏭️  Skipping ${filename} (already applied)`);
        continue;
      }

      console.log(`🔨 Running migration: ${filename}`);
      const filePath = path.join(migrationsDir, filename);
      const sql = fs.readFileSync(filePath, 'utf8');

      // Calculate checksum for verification
      const crypto = require('crypto');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');

      // =====================================================
      // Step 5: Run migration in a transaction
      // =====================================================
      const startTime = Date.now();

      await client.query('BEGIN');
      try {
        // Execute the migration SQL
        await client.query(sql);

        // Record successful migration
        await client.query(
          `INSERT INTO schema_migrations (filename, checksum, execution_time_ms)
           VALUES ($1, $2, $3)`,
          [filename, checksum, Date.now() - startTime]
        );

        await client.query('COMMIT');

        const duration = Date.now() - startTime;
        console.log(`✅ ${filename} applied successfully (${duration}ms)`);
        appliedCount++;

      } catch (error) {
        await client.query('ROLLBACK');
        console.error(`❌ Migration ${filename} failed:`, error.message);
        console.error('   Rolling back transaction...');
        throw new Error(`Migration failed: ${filename}\n${error.message}`);
      }
    }

    // =====================================================
    // Step 6: Summary
    // =====================================================
    if (appliedCount === 0) {
      console.log('✅ Database schema is up to date (no new migrations)');
    } else {
      console.log(`✅ Applied ${appliedCount} new migration(s)`);
    }

    // Show current schema version
    const { rows: [latest] } = await client.query(
      'SELECT filename, applied_at FROM schema_migrations ORDER BY applied_at DESC LIMIT 1'
    );
    if (latest) {
      console.log(`📌 Current schema version: ${latest.filename}`);
      console.log(`   Applied at: ${latest.applied_at}`);
    }

  } catch (error) {
    console.error('❌ Migration error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// =====================================================
// Optional: Rollback function
// =====================================================
async function rollbackLastMigration() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    await client.connect();

    // Get last migration
    const { rows: [lastMigration] } = await client.query(
      'SELECT filename FROM schema_migrations ORDER BY applied_at DESC LIMIT 1'
    );

    if (!lastMigration) {
      console.log('No migrations to roll back');
      return;
    }

    console.log(`⚠️  Rolling back: ${lastMigration.filename}`);

    // Check for rollback file
    const rollbackFile = lastMigration.filename.replace('.sql', '.rollback.sql');
    const rollbackPath = path.join(__dirname, 'migrations', rollbackFile);

    if (!fs.existsSync(rollbackPath)) {
      throw new Error(`Rollback file not found: ${rollbackFile}`);
    }

    const sql = fs.readFileSync(rollbackPath, 'utf8');

    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query(
        'DELETE FROM schema_migrations WHERE filename = $1',
        [lastMigration.filename]
      );
      await client.query('COMMIT');

      console.log(`✅ Rolled back: ${lastMigration.filename}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('❌ Rollback error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// =====================================================
// CLI interface
// =====================================================
const command = process.argv[2];

if (command === 'rollback') {
  rollbackLastMigration();
} else {
  runMigrations();
}
```

#### Usage

```bash
# Normal migration (runs new migrations only)
node apps/backend/migrate-database.js

# Rollback last migration (if rollback file exists)
node apps/backend/migrate-database.js rollback
```

#### Creating Rollback-Safe Migrations

```sql
-- apps/backend/migrations/005_add_performance_indexes.sql
-- Forward migration

CREATE INDEX IF NOT EXISTS idx_patients_organization_id
  ON patients(organization_id);

CREATE INDEX IF NOT EXISTS idx_patients_assigned_clinician
  ON patients(assigned_clinician_id);

-- ... more indexes
```

```sql
-- apps/backend/migrations/005_add_performance_indexes.rollback.sql
-- Rollback migration (optional but recommended)

DROP INDEX IF EXISTS idx_patients_organization_id;
DROP INDEX IF EXISTS idx_patients_assigned_clinician;

-- ... drop all indexes from forward migration
```

#### Benefits

- ✅ **Idempotent**: Safe to run multiple times
- ✅ **Transactional**: All-or-nothing (no partial state)
- ✅ **Trackable**: Know exactly which migrations are applied
- ✅ **Rollback-capable**: Can undo migrations (with rollback files)
- ✅ **Auditable**: Execution time, checksums, timestamps
- ✅ **Production-safe**: Won't corrupt data on deploy

---

### 4. Caching Strategy

**Priority**: HIGH - Implement Week 3
**Estimated Effort**: 1 day
**Impact**: Reduces database load 50-80%

#### What to Cache

1. **User sessions** - Avoid DB lookup on every request
2. **Organization data** - Changes rarely
3. **Exercise library** - Nearly static data
4. **GraphQL query results** - Apollo cache (client-side)

#### Implementation Options

**Option A: In-Memory LRU Cache (Simple, No Infrastructure)**

```typescript
// apps/backend/src/cache/lru-cache.ts
import LRU from 'lru-cache';

interface CacheOptions {
  max: number;
  ttl: number; // milliseconds
}

class CacheService {
  private userCache: LRU<string, any>;
  private orgCache: LRU<string, any>;

  constructor() {
    this.userCache = new LRU({
      max: 1000,
      ttl: 1000 * 60 * 60, // 1 hour
    });

    this.orgCache = new LRU({
      max: 100,
      ttl: 1000 * 60 * 60 * 24, // 24 hours
    });
  }

  // User caching
  async getUser(userId: string, fetcher: () => Promise<any>) {
    const cached = this.userCache.get(userId);
    if (cached) return cached;

    const user = await fetcher();
    this.userCache.set(userId, user);
    return user;
  }

  invalidateUser(userId: string) {
    this.userCache.delete(userId);
  }

  // Organization caching
  async getOrganization(orgId: string, fetcher: () => Promise<any>) {
    const cached = this.orgCache.get(orgId);
    if (cached) return cached;

    const org = await fetcher();
    this.orgCache.set(orgId, org);
    return org;
  }

  invalidateOrganization(orgId: string) {
    this.orgCache.delete(orgId);
  }
}

export const cache = new CacheService();
```

```bash
npm install lru-cache
```

**Option B: Redis (Production-Grade, Multi-Instance Support)**

```typescript
// apps/backend/src/cache/redis-cache.ts
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export class RedisCache {
  async getUser(userId: string): Promise<any | null> {
    const cached = await redis.get(`user:${userId}`);
    return cached ? JSON.parse(cached) : null;
  }

  async setUser(userId: string, user: any, ttl: number = 3600) {
    await redis.setex(`user:${userId}`, ttl, JSON.stringify(user));
  }

  async invalidateUser(userId: string) {
    await redis.del(`user:${userId}`);
  }

  async getOrganization(orgId: string): Promise<any | null> {
    const cached = await redis.get(`org:${orgId}`);
    return cached ? JSON.parse(cached) : null;
  }

  async setOrganization(orgId: string, org: any, ttl: number = 86400) {
    await redis.setex(`org:${orgId}`, ttl, JSON.stringify(org));
  }
}

export const cache = new RedisCache();
```

```bash
npm install ioredis
```

**Recommendation**: Start with LRU cache (Option A), migrate to Redis when:
- Running multiple backend instances
- Need cache sharing across servers
- Cache invalidation becomes complex

#### Usage in Authentication

```typescript
// apps/backend/src/auth.ts
import { cache } from './cache/lru-cache';

export async function authenticateUser(req: Request) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    // Try cache first
    const user = await cache.getUser(userId, async () => {
      // Cache miss - fetch from database
      const result = await query(
        'SELECT * FROM users WHERE id = $1',
        [userId]
      );
      return result.rows[0] ? mapUser(result.rows[0]) : null;
    });

    return user;
  } catch (error) {
    return null;
  }
}

// When user is updated
export async function updateUser(userId: string, updates: any) {
  await query(
    'UPDATE users SET ... WHERE id = $1',
    [userId, ...updates]
  );

  // Invalidate cache
  cache.invalidateUser(userId);
}
```

---

### 5. Background Job Queue

**Priority**: MEDIUM - Implement Week 3
**Estimated Effort**: 1 day
**Impact**: Enables async processing, faster API responses

#### When You Need Background Jobs

- Sending emails (password reset, appointment reminders)
- Generating PDFs (reports, prescriptions)
- Processing ROM analysis (future AI features)
- Bulk data imports/exports
- Scheduled tasks (daily summaries, reminders)

#### Implementation with BullMQ

```bash
npm install bullmq ioredis
```

```typescript
// apps/backend/src/queues/email-queue.ts
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// =====================================================
// Define job types
// =====================================================
interface EmailJob {
  to: string;
  subject: string;
  template: string;
  data: Record<string, any>;
}

// =====================================================
// Create queue
// =====================================================
export const emailQueue = new Queue<EmailJob>('emails', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 24 * 3600, // Keep completed jobs for 24 hours
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // Keep failed jobs for 7 days
    },
  },
});

// =====================================================
// Create worker (in separate process or same process)
// =====================================================
export const emailWorker = new Worker<EmailJob>(
  'emails',
  async (job) => {
    console.log(`Processing email job ${job.id}`);

    const { to, subject, template, data } = job.data;

    // Send email using your email service
    await sendEmail(to, subject, template, data);

    console.log(`Email sent to ${to}`);
  },
  {
    connection,
    concurrency: 5, // Process 5 emails concurrently
  }
);

emailWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

emailWorker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});

// =====================================================
// Helper functions
// =====================================================
export async function queuePasswordResetEmail(email: string, resetToken: string) {
  await emailQueue.add('password-reset', {
    to: email,
    subject: 'Password Reset Request',
    template: 'password-reset',
    data: { resetToken },
  });
}

export async function queueAppointmentReminder(
  patientEmail: string,
  appointmentDate: Date,
  clinicianName: string
) {
  await emailQueue.add(
    'appointment-reminder',
    {
      to: patientEmail,
      subject: 'Appointment Reminder',
      template: 'appointment-reminder',
      data: { appointmentDate, clinicianName },
    },
    {
      // Schedule for 24 hours before appointment
      delay: appointmentDate.getTime() - Date.now() - 24 * 60 * 60 * 1000,
    }
  );
}
```

```typescript
// apps/backend/src/workers/index.ts
// Start workers in a separate process or same process

import { emailWorker } from '../queues/email-queue';
import { reportWorker } from '../queues/report-queue';

console.log('🚀 Workers started');

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down workers...');
  await emailWorker.close();
  await reportWorker.close();
  process.exit(0);
});
```

```typescript
// apps/backend/src/resolvers-mvp.ts
// Use in your GraphQL resolvers

import { queuePasswordResetEmail } from './queues/email-queue';

export const resolvers = {
  Mutation: {
    requestPasswordReset: async (_, { email }) => {
      const user = await findUserByEmail(email);
      if (!user) {
        // Don't reveal if email exists (security)
        return { success: true };
      }

      const resetToken = generateResetToken();
      await saveResetToken(user.id, resetToken);

      // Queue email (instant response to user!)
      await queuePasswordResetEmail(email, resetToken);

      return { success: true };
    },
  },
};
```

**Without job queue:**
```
API request → Send email (2-5 seconds) → Response
User waits 5 seconds 😞
```

**With job queue:**
```
API request → Queue job (10ms) → Response
User waits 10ms 😊
Email sends in background
```

#### Alternative: Simple Delayed Jobs (No Redis)

If you don't want Redis dependency yet:

```typescript
// apps/backend/src/utils/simple-queue.ts
type Job = {
  fn: () => Promise<void>;
  retries: number;
};

class SimpleQueue {
  private queue: Job[] = [];
  private processing = false;

  async add(fn: () => Promise<void>, retries = 3) {
    this.queue.push({ fn, retries });
    this.process();
  }

  private async process() {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const job = this.queue.shift()!;

      try {
        await job.fn();
      } catch (error) {
        if (job.retries > 0) {
          console.error('Job failed, retrying...', error);
          job.retries--;
          this.queue.push(job);
        } else {
          console.error('Job failed permanently', error);
        }
      }
    }

    this.processing = false;
  }
}

export const simpleQueue = new SimpleQueue();

// Usage
simpleQueue.add(async () => {
  await sendEmail(email, subject, body);
});
```

**Recommendation**: Use simple queue for MVP, upgrade to BullMQ when you need:
- Job persistence (survive server restarts)
- Scheduled jobs
- Job monitoring/dashboard
- Multiple workers

---

### 6. HIPAA-Compliant File Storage

**Priority**: MEDIUM - Plan in Week 3, implement when needed
**Estimated Effort**: 1 day
**Impact**: Enables document features (insurance cards, prescriptions, reports)

#### What You'll Need to Store

- Patient documents (insurance cards, referrals)
- Exercise videos (custom exercise library)
- ROM session recordings (future feature)
- Generated reports (PDF exports)
- Profile photos

#### S3-Compatible Storage Options

| Provider | HIPAA Compliance | BAA Available | Cost |
|----------|------------------|---------------|------|
| AWS S3 | ✅ | ✅ | ~$0.023/GB |
| Wasabi | ✅ | ✅ | $6.99/TB (cheaper) |
| Backblaze B2 | ✅ | ✅ | $5/TB (cheapest) |
| DigitalOcean Spaces | ⚠️ | ❌ | $5/TB (not HIPAA) |

**Recommendation**: AWS S3 (industry standard) or Wasabi (cheaper alternative)

#### Implementation

```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

```typescript
// apps/backend/src/storage/s3-storage.ts
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'physio-ai-hipaa';

export class FileStorage {
  /**
   * Upload a file to S3 with encryption
   */
  async uploadFile(
    file: Buffer,
    organizationId: string,
    patientId: string,
    filename: string,
    contentType: string
  ): Promise<string> {
    // Generate unique key
    const fileId = crypto.randomUUID();
    const ext = filename.split('.').pop();
    const key = `${organizationId}/patients/${patientId}/documents/${fileId}.${ext}`;

    // Upload to S3
    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: file,
        ContentType: contentType,
        ServerSideEncryption: 'AES256', // HIPAA requirement
        Metadata: {
          organizationId,
          patientId,
          originalFilename: filename,
          uploadedAt: new Date().toISOString(),
        },
        // Optional: Use customer-managed encryption keys
        // SSEKMSKeyId: process.env.AWS_KMS_KEY_ID,
      })
    );

    return key;
  }

  /**
   * Generate a temporary signed URL for downloading
   */
  async getDownloadUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    // Generate signed URL (expires after 1 hour by default)
    const url = await getSignedUrl(s3Client, command, { expiresIn });
    return url;
  }

  /**
   * Delete a file from S3
   */
  async deleteFile(key: string): Promise<void> {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      })
    );
  }
}

export const fileStorage = new FileStorage();
```

```typescript
// apps/backend/src/resolvers-mvp.ts
import { fileStorage } from './storage/s3-storage';
import { GraphQLUpload } from 'graphql-upload';

export const resolvers = {
  Upload: GraphQLUpload,

  Mutation: {
    uploadPatientDocument: async (_, { patientId, file }, context) => {
      if (!context.user) throw new Error('Unauthorized');

      // Verify patient belongs to user's org
      const patient = await getPatient(patientId, context.user.organizationId);
      if (!patient) throw new Error('Patient not found');

      // Get file upload
      const { createReadStream, filename, mimetype } = await file;

      // Read file into buffer
      const stream = createReadStream();
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(chunk);
      }
      const buffer = Buffer.concat(chunks);

      // Upload to S3
      const s3Key = await fileStorage.uploadFile(
        buffer,
        context.user.organizationId,
        patientId,
        filename,
        mimetype
      );

      // Save reference in database
      const result = await query(
        `INSERT INTO patient_documents
         (patient_id, s3_key, filename, file_type, uploaded_by, organization_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          patientId,
          s3Key,
          filename,
          mimetype,
          context.user.id,
          context.user.organizationId,
        ]
      );

      return mapPatientDocument(result.rows[0]);
    },

    getPatientDocumentUrl: async (_, { documentId }, context) => {
      if (!context.user) throw new Error('Unauthorized');

      // Get document from database
      const result = await query(
        `SELECT * FROM patient_documents
         WHERE id = $1 AND organization_id = $2`,
        [documentId, context.user.organizationId]
      );

      if (result.rows.length === 0) {
        throw new Error('Document not found');
      }

      const doc = result.rows[0];

      // Generate temporary download URL
      const url = await fileStorage.getDownloadUrl(doc.s3_key);

      // Log access for HIPAA audit
      await auditLog({
        userId: context.user.id,
        action: 'DOCUMENT_ACCESSED',
        resourceType: 'PATIENT_DOCUMENT',
        resourceId: documentId,
        organizationId: context.user.organizationId,
      });

      return { url, expiresAt: new Date(Date.now() + 3600 * 1000) };
    },
  },
};
```

```sql
-- Migration: Add patient_documents table
CREATE TABLE patient_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  s3_key TEXT NOT NULL,
  filename TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size_bytes INTEGER,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
  CONSTRAINT fk_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE INDEX idx_patient_documents_patient_id ON patient_documents(patient_id);
CREATE INDEX idx_patient_documents_organization_id ON patient_documents(organization_id);
```

#### HIPAA Requirements for File Storage

✅ **Encryption at rest** - S3 server-side encryption (AES256 or KMS)
✅ **Encryption in transit** - HTTPS only (signed URLs use HTTPS)
✅ **Access control** - IAM policies, bucket policies
✅ **Audit logging** - S3 access logs + CloudTrail
✅ **Multi-tenancy** - Files organized by organization_id
✅ **Temporary access** - Signed URLs expire (1 hour default)
✅ **Deletion** - Files deleted when patient/org deleted

---

### 7. Rate Limiting & Security

**Priority**: MEDIUM - Implement Week 4
**Estimated Effort**: 4 hours
**Impact**: Prevents abuse, DDoS, brute force attacks

#### Implementation

```bash
npm install express-rate-limit
```

```typescript
// apps/backend/src/middleware/rate-limit.ts
import rateLimit from 'express-rate-limit';

// General API rate limiting
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per 15 minutes
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict rate limiting for authentication
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 login attempts per 15 minutes
  message: 'Too many login attempts, please try again later.',
  skipSuccessfulRequests: true, // Don't count successful logins
});

// Strict rate limiting for password reset
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 password reset requests per hour
  message: 'Too many password reset attempts, please try again later.',
});
```

```typescript
// apps/backend/src/server.ts
import { apiLimiter, authLimiter, passwordResetLimiter } from './middleware/rate-limit';

// Apply rate limiting
app.use('/graphql', apiLimiter);

// For REST endpoints (if you have them)
app.post('/auth/login', authLimiter, handleLogin);
app.post('/auth/reset-password', passwordResetLimiter, handlePasswordReset);
```

**GraphQL Query Complexity Limiting:**

```bash
npm install graphql-validation-complexity
```

```typescript
// apps/backend/src/server.ts
import { createComplexityLimitRule } from 'graphql-validation-complexity';

const server = new ApolloServer({
  typeDefs,
  resolvers,
  validationRules: [
    createComplexityLimitRule(1000, {
      onCost: (cost) => {
        console.log('Query cost:', cost);
      },
      formatErrorMessage: (cost) => {
        return `Query too complex (cost: ${cost}). Please simplify your query.`;
      },
    }),
  ],
});
```

This prevents attacks like:
```graphql
# Malicious query (tries to fetch 10000 patients with all relations)
{
  patients(limit: 10000) {
    id
    firstName
    cases {
      id
      romSessions {
        id
        keyframes {
          id
          encryptedData
        }
      }
    }
  }
}
```

---

## Revised Priority Assessment

### Tier 1: Critical Safety Issues (Week 1, Days 1-2) 🔥

These MUST be fixed immediately before any refactoring:

| Issue | Original Priority | Revised Priority | Reason |
|-------|------------------|------------------|--------|
| Migration tracking | Not urgent | **CRITICAL - Day 1** | Can corrupt production data |
| Database indexes | Not mentioned | **CRITICAL - Day 1** | 10-100x performance improvement |
| DataLoader | Not mentioned | **CRITICAL - Day 1** | Prevents N+1 queries (100x DB calls) |

**Estimated Time**: 1 day
**Why First**: These are production safety issues that protect your existing system

---

### Tier 2: Testing Infrastructure (Week 1, Days 3-5) 🔥

Write tests for CURRENT code before refactoring:

| Task | Original Plan | Revised Plan |
|------|---------------|--------------|
| Test infrastructure setup | Phase 1, Week 1 | **Week 1, Days 3-4** |
| Write tests for current code | Not specified | **Week 1, Day 5** |
| Critical HIPAA tests | Phase 1, Week 2 | **Week 1, Day 5** |

**Estimated Time**: 3 days
**Why Second**: Safety net that enables confident refactoring

---

### Tier 3: Backend Modularization (Week 2) 🏗️

Split monolithic files by domain WITHOUT changing data layer:

| Task | Original Plan | Revised Plan |
|------|---------------|--------------|
| Choose ORM | Phase 1 (assume Prisma) | **Phase 2 (evaluate first)** |
| Split by domain | Phase 1, Week 2 | **Week 2 (keep SQL)** |
| Service layer | Required | **Optional (add later)** |

**Estimated Time**: 1 week
**Why Third**: Improves code organization without risky ORM migration

---

### Tier 4: Data Layer Decision (Weeks 3-4) 🔬

Evidence-based ORM decision:

| Task | Original Plan | Revised Plan |
|------|---------------|--------------|
| Prisma adoption | Committed in Phase 1 | **Evaluate in Week 3** |
| POC comparison | Not included | **Week 3: Prisma vs Drizzle vs SQL** |
| Gradual migration | All at once | **Week 4: Migrate 2-3 domains** |

**Estimated Time**: 2 weeks
**Why Fourth**: Don't commit to major architectural change without evidence

---

### Tier 5: Production Infrastructure (Weeks 5-6) 🚀

Essential production features:

| Feature | Original Plan | Revised Plan |
|---------|---------------|--------------|
| Caching | Not mentioned | **Week 5** |
| Background jobs | Not mentioned | **Week 5** |
| File storage | Not mentioned | **Week 5 (plan)** |
| Rate limiting | Not mentioned | **Week 6** |
| Monitoring | Phase 4 | **Week 6** |
| Error handling | Phase 3 | **Week 6** |

**Estimated Time**: 2 weeks
**Why Fifth**: Needed for production scale and security

---

### Deferred: Premature Optimizations (Post-6 Weeks) ⏸️

These are good ideas but not urgent:

| Feature | Original Plan | Revised Plan | Why Defer |
|---------|---------------|--------------|-----------|
| Turborepo | Phase 3 | **Defer** | Builds aren't slow enough yet |
| GraphQL codegen | Phase 2 | **Defer** | Only valuable with multiple clients |
| Comprehensive frontend refactoring | Phase 3 | **Defer** | Quality-of-life, not architectural |
| Advanced Apollo optimizations | Phase 4 | **Defer** | Do basic optimizations, defer advanced |

---

## 6-Week Implementation Roadmap

### Phase 1: Safety & Testing (Week 1) 🔥🔥🔥

**Goal**: Fix critical safety issues and establish test coverage

**Why This Order**: These issues can cause production data corruption or severe performance problems. Must fix before any refactoring.

---

#### Week 1, Day 1-2: Critical Safety Fixes

**Task 1.1: Fix Migration Tracking System** ⏱️ 2 hours

```bash
# Current state: DANGEROUS (runs all migrations every time)
# Target state: SAFE (tracks applied migrations, transactional)
```

**Deliverables:**
- [ ] Create `schema_migrations` tracking table
- [ ] Update `migrate-database.js` with tracking logic
- [ ] Add transaction support (BEGIN/COMMIT/ROLLBACK)
- [ ] Test with dummy migration
- [ ] Document rollback process

**Success Criteria:**
- ✅ Migrations run exactly once
- ✅ Failed migrations don't corrupt database
- ✅ Can see migration history in database

---

**Task 1.2: Add Database Indexes** ⏱️ 2 hours

```sql
-- Add performance indexes to all tables
-- Focus on: organization_id, foreign keys, common queries
```

**Deliverables:**
- [ ] Create `005_add_performance_indexes.sql` migration
- [ ] Add indexes for all `organization_id` columns
- [ ] Add indexes for all foreign keys
- [ ] Add composite indexes for common queries
- [ ] Run migration with new tracking system

**Success Criteria:**
- ✅ All tables have appropriate indexes
- ✅ Query performance < 50ms for typical queries
- ✅ `EXPLAIN` shows index usage

**Testing:**
```sql
-- Test query performance
EXPLAIN ANALYZE
SELECT * FROM patients WHERE organization_id = 'org-123';

-- Should show "Index Scan" not "Seq Scan"
```

---

**Task 1.3: Implement DataLoader** ⏱️ 4 hours

```typescript
// Prevent N+1 queries in GraphQL
// 100+ database queries → 2 queries
```

**Deliverables:**
- [ ] Install `dataloader` package
- [ ] Create `dataloaders/user-loader.ts`
- [ ] Create `dataloaders/patient-loader.ts`
- [ ] Create `dataloaders/organization-loader.ts`
- [ ] Update resolvers to use DataLoader
- [ ] Add to Apollo context

**Success Criteria:**
- ✅ DataLoaders created for all foreign key relations
- ✅ Resolvers use loaders instead of direct queries
- ✅ Test query that previously did 100+ queries now does 2

**Testing:**
```typescript
// Test N+1 prevention
const spy = jest.spyOn(db, 'query');
const result = await executeQuery(GET_PATIENTS_WITH_CLINICIANS);
expect(spy).toHaveBeenCalledTimes(2); // Not 101!
```

---

#### Week 1, Day 3-4: Test Infrastructure Setup

**Task 1.4: Configure Test Database & CI** ⏱️ 1 day

**Deliverables:**
- [ ] Create test database configuration
- [ ] Add test database to CI/CD (GitHub Actions)
- [ ] Create test utilities (`test-utils/setup.ts`)
- [ ] Create database seeding utilities
- [ ] Create test fixtures (sample data)

**Files to Create:**
```
apps/backend/
├── tests/
│   ├── setup.ts                    # Global test setup
│   ├── utils/
│   │   ├── create-test-client.ts   # Apollo test client
│   │   ├── seed-database.ts        # Test data seeding
│   │   └── clear-database.ts       # Cleanup between tests
│   └── fixtures/
│       ├── organizations.ts        # Sample orgs
│       ├── users.ts                # Sample users
│       └── patients.ts             # Sample patients
```

**Success Criteria:**
- ✅ Tests can run locally
- ✅ Tests run in CI/CD
- ✅ Test database auto-setup/teardown
- ✅ Fixtures for all core entities

---

**Task 1.5: Write Critical HIPAA Tests** ⏱️ 1 day

**Goal**: Test current code BEFORE refactoring

**Deliverables:**
- [ ] **Test 1**: Authentication flow
- [ ] **Test 2**: Multi-tenancy isolation (CRITICAL)
- [ ] **Test 3**: Audit logging (HIPAA requirement)
- [ ] **Test 4**: Patient CRUD operations
- [ ] **Test 5**: ROM encryption/decryption

**Files to Create:**
```typescript
// tests/integration/auth.test.ts
describe('Authentication', () => {
  it('should authenticate valid user', async () => { });
  it('should reject invalid password', async () => { });
  it('should reject expired token', async () => { });
});

// tests/integration/multi-tenancy.test.ts
describe('Multi-Tenancy Isolation (HIPAA CRITICAL)', () => {
  it('should prevent cross-org patient access', async () => {
    const org1Patient = await createPatient({ orgId: 'org-1' });
    const org2User = await createUser({ orgId: 'org-2' });

    const result = await executeQuery(
      GET_PATIENT_QUERY,
      { id: org1Patient.id },
      { user: org2User }
    );

    expect(result.errors).toBeDefined();
    expect(result.data.patient).toBeNull();
  });

  it('should prevent SQL injection bypass', async () => {
    const maliciousInput = "' OR organization_id != organization_id --";
    const result = await executeQuery(
      SEARCH_PATIENTS_QUERY,
      { search: maliciousInput },
      { user: testUser }
    );

    // Should not return patients from other orgs
    expect(result.data.patients.every(p =>
      p.organizationId === testUser.organizationId
    )).toBe(true);
  });
});

// tests/integration/audit-logging.test.ts
describe('Audit Logging (HIPAA CRITICAL)', () => {
  it('should log patient data access', async () => {
    await executeQuery(
      GET_PATIENT_QUERY,
      { id: testPatient.id },
      { user: testClinician }
    );

    const logs = await query(
      'SELECT * FROM audit_logs WHERE resource_id = $1',
      [testPatient.id]
    );

    expect(logs.rows).toHaveLength(1);
    expect(logs.rows[0].action).toBe('PATIENT_ACCESSED');
    expect(logs.rows[0].user_id).toBe(testClinician.id);
  });
});

// tests/integration/rom-encryption.test.ts
describe('ROM Encryption (HIPAA CRITICAL)', () => {
  it('should store keyframes encrypted', async () => {
    const keyframes = generateTestKeyframes();

    await executeQuery(
      CREATE_ROM_SESSION_MUTATION,
      { patientId: testPatient.id, keyframes },
      { user: testClinician }
    );

    // Fetch raw database record
    const dbRecord = await query(
      'SELECT * FROM rom_keyframes WHERE session_id = $1',
      [sessionId]
    );

    // Should be encrypted (not plaintext)
    expect(dbRecord.rows[0].encrypted_data).not.toContain('landmarks');
    expect(dbRecord.rows[0].iv).toBeDefined();
  });
});
```

**Success Criteria:**
- ✅ All 5 critical tests pass
- ✅ Tests run in < 30 seconds total
- ✅ CI/CD runs tests on every PR

**Important**: These tests validate your CURRENT code. After refactoring, these same tests should still pass!

---

**Week 1 Deliverables:**
- ✅ Migration system won't corrupt data
- ✅ Database queries are 10-100x faster
- ✅ GraphQL N+1 queries prevented
- ✅ Test infrastructure working
- ✅ Critical paths tested (HIPAA compliance validated)

**Estimated Effort**: 5 days (aggressive but critical)

---

### Phase 2: Backend Modularization (Week 2) 🏗️

**Goal**: Split monolithic files by domain WITHOUT changing data layer

**Why This Order**: Improves code organization with minimal risk. No ORM migration yet.

---

#### Week 2, Day 1-2: Extract Repository Layer (Keep SQL)

**Task 2.1: Create Repository Pattern (SQL-Based)** ⏱️ 2 days

**Approach**: Extract data access logic into repository classes, but keep raw SQL for now.

**Deliverables:**
- [ ] Create `domains/` folder structure
- [ ] Create `PatientRepository` class
- [ ] Create `CaseRepository` class
- [ ] Create `ROMRepository` class
- [ ] Move SQL queries from resolvers to repositories

**Folder Structure:**
```
apps/backend/src/
├── domains/
│   ├── patients/
│   │   ├── patient.types.ts          # TypeScript interfaces
│   │   └── patient.repository.ts     # Data access (SQL)
│   ├── cases/
│   │   ├── case.types.ts
│   │   └── case.repository.ts
│   ├── rom/
│   │   ├── rom.types.ts
│   │   └── rom.repository.ts
│   └── exercises/
│       ├── exercise.types.ts
│       └── exercise.repository.ts
```

**Example Implementation:**
```typescript
// domains/patients/patient.repository.ts
import { query } from '../../database/db';
import { Patient, CreatePatientInput } from './patient.types';

export class PatientRepository {
  async findById(id: string, organizationId: string): Promise<Patient | null> {
    const result = await query(
      'SELECT * FROM patients WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );

    return result.rows[0] ? this.mapPatient(result.rows[0]) : null;
  }

  async findByOrganization(organizationId: string): Promise<Patient[]> {
    const result = await query(
      'SELECT * FROM patients WHERE organization_id = $1 AND is_active = true ORDER BY last_name',
      [organizationId]
    );

    return result.rows.map(row => this.mapPatient(row));
  }

  async create(data: CreatePatientInput, organizationId: string, userId: string): Promise<Patient> {
    const result = await query(
      `INSERT INTO patients (
        first_name, last_name, date_of_birth, email, phone,
        organization_id, assigned_clinician_id, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        data.firstName,
        data.lastName,
        data.dateOfBirth,
        data.email,
        data.phone,
        organizationId,
        data.assignedClinicianId,
        userId
      ]
    );

    return this.mapPatient(result.rows[0]);
  }

  async update(
    id: string,
    data: Partial<CreatePatientInput>,
    organizationId: string,
    userId: string
  ): Promise<Patient> {
    // Build dynamic UPDATE query
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.firstName !== undefined) {
      updates.push(`first_name = $${paramIndex++}`);
      values.push(data.firstName);
    }
    if (data.lastName !== undefined) {
      updates.push(`last_name = $${paramIndex++}`);
      values.push(data.lastName);
    }
    // ... other fields

    updates.push(`updated_by = $${paramIndex++}`);
    values.push(userId);
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    values.push(id, organizationId);

    const result = await query(
      `UPDATE patients SET ${updates.join(', ')}
       WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}
       RETURNING *`,
      values
    );

    return this.mapPatient(result.rows[0]);
  }

  async delete(id: string, organizationId: string): Promise<void> {
    // Soft delete
    await query(
      'UPDATE patients SET is_active = false WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );
  }

  // Private mapping function (snake_case → camelCase)
  private mapPatient(row: any): Patient {
    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      dateOfBirth: row.date_of_birth,
      email: row.email,
      phone: row.phone,
      organizationId: row.organization_id,
      assignedClinicianId: row.assigned_clinician_id,
      isActive: row.is_active,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

// Create singleton instance
export const patientRepository = new PatientRepository();
```

**Benefits vs. Current Code:**
- ✅ All SQL in one place (easier to find and maintain)
- ✅ Reusable across resolvers
- ✅ Easier to test (mock repository)
- ✅ No service layer needed yet (simpler)
- ❌ Still have manual SQL and mapping

**Success Criteria:**
- ✅ All patient queries moved to repository
- ✅ Tests still pass (same behavior)
- ✅ No change in performance

---

#### Week 2, Day 3-4: Modularize GraphQL Schema & Resolvers

**Task 2.2: Split Schema by Domain** ⏱️ 1 day

**Deliverables:**
- [ ] Split `schema-mvp.ts` into domain-specific schemas
- [ ] Create schema aggregator

**Files to Create:**
```typescript
// domains/patients/patient.schema.ts
export const patientTypeDefs = `
  type Patient {
    id: ID!
    firstName: String!
    lastName: String!
    dateOfBirth: String!
    email: String
    phone: String
    assignedClinician: User
    cases: [Case!]!
  }

  input CreatePatientInput {
    firstName: String!
    lastName: String!
    dateOfBirth: String!
    email: String
    phone: String
    assignedClinicianId: ID
  }

  extend type Query {
    patient(id: ID!): Patient
    patients: [Patient!]!
  }

  extend type Mutation {
    createPatient(input: CreatePatientInput!): Patient!
    updatePatient(id: ID!, input: CreatePatientInput!): Patient!
    deletePatient(id: ID!): Boolean!
  }
`;

// domains/cases/case.schema.ts
export const caseTypeDefs = `
  type Case {
    id: ID!
    patient: Patient!
    diagnosis: String
    startDate: String!
    endDate: String
    status: CaseStatus!
  }

  enum CaseStatus {
    ACTIVE
    COMPLETED
    CANCELLED
  }

  extend type Query {
    case(id: ID!): Case
    cases(patientId: ID): [Case!]!
  }

  extend type Mutation {
    createCase(input: CreateCaseInput!): Case!
  }
`;

// src/schema.ts (aggregator)
import { patientTypeDefs } from './domains/patients/patient.schema';
import { caseTypeDefs } from './domains/cases/case.schema';
import { romTypeDefs } from './domains/rom/rom.schema';
import { exerciseTypeDefs } from './domains/exercises/exercise.schema';

export const typeDefs = `
  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }

  ${patientTypeDefs}
  ${caseTypeDefs}
  ${romTypeDefs}
  ${exerciseTypeDefs}
`;
```

**Success Criteria:**
- ✅ Schema split into domain files
- ✅ GraphQL queries still work
- ✅ No duplicate type definitions

---

**Task 2.3: Split Resolvers by Domain** ⏱️ 1 day

**Deliverables:**
- [ ] Split `resolvers-mvp.ts` into domain-specific resolvers
- [ ] Create resolver aggregator
- [ ] Update to use repositories

**Files to Create:**
```typescript
// domains/patients/patient.resolvers.ts
import { patientRepository } from './patient.repository';
import { auditService } from '../audit/audit-service';

export const patientResolvers = {
  Query: {
    patient: async (_, { id }, context) => {
      if (!context.user) throw new Error('Unauthorized');

      const patient = await patientRepository.findById(
        id,
        context.user.organizationId
      );

      if (!patient) throw new Error('Patient not found');

      // HIPAA audit log
      await auditService.logAccess({
        userId: context.user.id,
        action: 'PATIENT_ACCESSED',
        resourceType: 'PATIENT',
        resourceId: id,
        organizationId: context.user.organizationId,
        containsPHI: true,
      });

      return patient;
    },

    patients: async (_, __, context) => {
      if (!context.user) throw new Error('Unauthorized');

      return patientRepository.findByOrganization(
        context.user.organizationId
      );
    },
  },

  Mutation: {
    createPatient: async (_, { input }, context) => {
      if (!context.user) throw new Error('Unauthorized');

      const patient = await patientRepository.create(
        input,
        context.user.organizationId,
        context.user.id
      );

      await auditService.logAccess({
        userId: context.user.id,
        action: 'PATIENT_CREATED',
        resourceType: 'PATIENT',
        resourceId: patient.id,
        organizationId: context.user.organizationId,
        containsPHI: true,
      });

      return patient;
    },
  },

  Patient: {
    // Field resolvers use DataLoader
    assignedClinician: async (patient, _, context) => {
      if (!patient.assignedClinicianId) return null;
      return context.loaders.users.load(patient.assignedClinicianId);
    },

    cases: async (patient, _, context) => {
      return caseRepository.findByPatient(
        patient.id,
        context.user.organizationId
      );
    },
  },
};

// src/resolvers.ts (aggregator)
import { patientResolvers } from './domains/patients/patient.resolvers';
import { caseResolvers } from './domains/cases/case.resolvers';
import { romResolvers } from './domains/rom/rom.resolvers';
import { exerciseResolvers } from './domains/exercises/exercise.resolvers';

export const resolvers = {
  Query: {
    ...patientResolvers.Query,
    ...caseResolvers.Query,
    ...romResolvers.Query,
    ...exerciseResolvers.Query,
  },
  Mutation: {
    ...patientResolvers.Mutation,
    ...caseResolvers.Mutation,
    ...romResolvers.Mutation,
    ...exerciseResolvers.Mutation,
  },
  Patient: patientResolvers.Patient,
  Case: caseResolvers.Case,
  ROMSession: romResolvers.ROMSession,
  Exercise: exerciseResolvers.Exercise,
};
```

**Success Criteria:**
- ✅ resolvers-mvp.ts deleted (no longer needed)
- ✅ Each domain < 300 lines
- ✅ All tests still pass
- ✅ GraphQL queries work identically

---

#### Week 2, Day 5: Cleanup & Testing

**Task 2.4: Update Tests & Documentation** ⏱️ 1 day

**Deliverables:**
- [ ] Update import paths in all tests
- [ ] Add unit tests for repositories
- [ ] Update CLAUDE.md with new structure
- [ ] Delete old monolithic files
- [ ] Verify all tests pass

**Success Criteria:**
- ✅ All tests pass
- ✅ No references to old files
- ✅ Documentation updated

---

**Week 2 Deliverables:**
- ✅ Backend split into domains (patients, cases, ROM, exercises)
- ✅ Repository pattern implemented (still using SQL)
- ✅ schema-mvp.ts and resolvers-mvp.ts deleted
- ✅ Tests updated and passing
- ✅ Codebase is navigable (< 300 lines per file)

**Estimated Effort**: 5 days

---

### Phase 3: Data Layer Evaluation (Weeks 3-4) 🔬

**Goal**: Evidence-based decision on ORM vs. SQL

**Why This Order**: Don't commit to Prisma without comparing alternatives. Build POCs and measure.

---

#### Week 3: Build POCs & Compare

**Task 3.1: POC #1 - Keep Current SQL Approach** ⏱️ 1 day

**Goal**: Improve current approach without ORM

**Deliverables:**
- [ ] Add TypeScript types from database schema
- [ ] Add query builder helpers (optional)
- [ ] Improve error handling
- [ ] Measure: DX, performance, maintainability

**Implementation:**
```typescript
// utils/query-builder.ts (optional helper)
class QueryBuilder {
  static select(table: string, columns: string[] = ['*']) {
    return {
      where: (conditions: Record<string, any>) => {
        const keys = Object.keys(conditions);
        const values = Object.values(conditions);
        const whereClause = keys.map((k, i) => `${k} = $${i + 1}`).join(' AND ');
        return {
          sql: `SELECT ${columns.join(', ')} FROM ${table} WHERE ${whereClause}`,
          values,
        };
      },
    };
  }
}

// Usage
const { sql, values } = QueryBuilder
  .select('patients', ['id', 'first_name', 'last_name'])
  .where({ organization_id: 'org-123', is_active: true });

const result = await query(sql, values);
```

**Pros:**
- ✅ Full control over SQL
- ✅ Maximum performance
- ✅ No learning curve
- ✅ No dependencies

**Cons:**
- ❌ Manual type mapping
- ❌ Verbose for complex queries
- ❌ No migration tooling
- ❌ Easy to make mistakes

---

**Task 3.2: POC #2 - Drizzle ORM** ⏱️ 1 day

**Goal**: Evaluate Drizzle as Prisma alternative

**Deliverables:**
- [ ] Install Drizzle
- [ ] Pull schema from database
- [ ] Implement same repository with Drizzle
- [ ] Measure: DX, performance, bundle size

**Implementation:**
```bash
npm install drizzle-orm drizzle-kit
```

```typescript
// drizzle/schema.ts
import { pgTable, uuid, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';

export const patients = pgTable('patients', {
  id: uuid('id').primaryKey().defaultRandom(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  dateOfBirth: timestamp('date_of_birth').notNull(),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id),
  assignedClinicianId: uuid('assigned_clinician_id').references(() => users.id),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// drizzle/db.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

// domains/patients/patient.repository.ts (Drizzle version)
import { db } from '../../drizzle/db';
import { patients } from '../../drizzle/schema';
import { eq, and } from 'drizzle-orm';

export class PatientRepository {
  async findById(id: string, organizationId: string) {
    return db
      .select()
      .from(patients)
      .where(
        and(
          eq(patients.id, id),
          eq(patients.organizationId, organizationId)
        )
      )
      .limit(1)
      .then(rows => rows[0] || null);
  }

  async findByOrganization(organizationId: string) {
    return db
      .select()
      .from(patients)
      .where(
        and(
          eq(patients.organizationId, organizationId),
          eq(patients.isActive, true)
        )
      )
      .orderBy(patients.lastName);
  }

  async create(data: CreatePatientInput, organizationId: string, userId: string) {
    const [patient] = await db
      .insert(patients)
      .values({
        ...data,
        organizationId,
        createdBy: userId,
      })
      .returning();

    return patient;
  }
}
```

**Pros:**
- ✅ Type-safe queries
- ✅ 2-5x faster than Prisma
- ✅ SQL-like syntax (easy to learn)
- ✅ Smaller bundle size
- ✅ Full control (can write raw SQL when needed)
- ✅ Good TypeScript inference

**Cons:**
- ❌ Less mature than Prisma
- ❌ Smaller community
- ❌ Migration tooling not as polished

---

**Task 3.3: POC #3 - Prisma ORM** ⏱️ 1 day

**Goal**: Evaluate Prisma (as proposed in original plan)

**Deliverables:**
- [ ] Install Prisma
- [ ] Pull schema from database
- [ ] Implement same repository with Prisma
- [ ] Measure: DX, performance, bundle size

**Implementation:**
```bash
npm install prisma @prisma/client
npx prisma init
npx prisma db pull  # Pull from existing database
npx prisma generate
```

```prisma
// prisma/schema.prisma (auto-generated from db pull)
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Patient {
  id                  String    @id @default(uuid())
  firstName           String    @map("first_name")
  lastName            String    @map("last_name")
  dateOfBirth         DateTime  @map("date_of_birth")
  email               String?
  phone               String?
  organizationId      String    @map("organization_id")
  assignedClinicianId String?   @map("assigned_clinician_id")
  isActive            Boolean   @default(true) @map("is_active")
  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")

  organization        Organization @relation(fields: [organizationId], references: [id])
  assignedClinician   User?        @relation(fields: [assignedClinicianId], references: [id])
  cases               Case[]
  romSessions         ROMSession[]

  @@map("patients")
}
```

```typescript
// domains/patients/patient.repository.ts (Prisma version)
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class PatientRepository {
  async findById(id: string, organizationId: string) {
    return prisma.patient.findFirst({
      where: {
        id,
        organizationId,
      },
      include: {
        assignedClinician: true,
      },
    });
  }

  async findByOrganization(organizationId: string) {
    return prisma.patient.findMany({
      where: {
        organizationId,
        isActive: true,
      },
      orderBy: {
        lastName: 'asc',
      },
      include: {
        assignedClinician: true,
      },
    });
  }

  async create(data: CreatePatientInput, organizationId: string, userId: string) {
    return prisma.patient.create({
      data: {
        ...data,
        organizationId,
        createdBy: userId,
      },
      include: {
        assignedClinician: true,
      },
    });
  }
}
```

**Pros:**
- ✅ Best developer experience
- ✅ Excellent TypeScript types
- ✅ Best documentation
- ✅ Mature migration system
- ✅ Large community
- ✅ Auto-generates everything

**Cons:**
- ❌ 2-3x slower than raw SQL
- ❌ 2-3x slower than Drizzle
- ❌ Large bundle size (~2MB)
- ❌ Less control over complex queries
- ❌ Vendor lock-in

---

**Task 3.4: Compare & Decide** ⏱️ 2 days

**Deliverables:**
- [ ] Performance benchmark (same queries, all 3 approaches)
- [ ] Developer experience comparison
- [ ] Bundle size comparison
- [ ] Team consensus on winner

**Benchmark Tests:**
```typescript
// benchmark/compare-orms.ts
import Benchmark from 'benchmark';

const suite = new Benchmark.Suite();

// Test 1: Simple query
suite.add('Raw SQL - Find by ID', async () => {
  await rawSqlRepo.findById('patient-123', 'org-123');
});

suite.add('Drizzle - Find by ID', async () => {
  await drizzleRepo.findById('patient-123', 'org-123');
});

suite.add('Prisma - Find by ID', async () => {
  await prismaRepo.findById('patient-123', 'org-123');
});

// Test 2: Complex query with relations
suite.add('Raw SQL - Find with relations', async () => {
  await rawSqlRepo.findWithRelations('patient-123', 'org-123');
});

suite.add('Drizzle - Find with relations', async () => {
  await drizzleRepo.findWithRelations('patient-123', 'org-123');
});

suite.add('Prisma - Find with relations', async () => {
  await prismaRepo.findWithRelations('patient-123', 'org-123');
});

suite.on('cycle', (event) => {
  console.log(String(event.target));
});

suite.on('complete', function() {
  console.log('Fastest is ' + this.filter('fastest').map('name'));
});

suite.run({ async: true });
```

**Decision Matrix:**

| Criteria | Weight | Raw SQL | Drizzle | Prisma |
|----------|--------|---------|---------|--------|
| Performance | 20% | 10 | 8 | 6 |
| Developer Experience | 25% | 6 | 8 | 10 |
| Type Safety | 20% | 5 | 9 | 10 |
| Migration Tooling | 15% | 4 | 7 | 10 |
| Team Learning Curve | 10% | 10 | 8 | 7 |
| Long-term Maintenance | 10% | 7 | 8 | 8 |
| **Total Score** | | **6.85** | **8.05** | **8.50** |

**My Prediction**: Drizzle will win for your use case (balance of performance + DX)

**Success Criteria:**
- ✅ All 3 POCs implemented
- ✅ Performance benchmarks run
- ✅ Team decides on winner based on evidence

---

#### Week 4: Implement Chosen Approach

**Task 3.5: Migrate All Domains** ⏱️ 3 days

**Deliverables:**
- [ ] Migrate patients domain
- [ ] Migrate cases domain
- [ ] Migrate ROM domain
- [ ] Migrate exercises domain
- [ ] Update all tests

**Success Criteria:**
- ✅ All domains migrated to chosen ORM/approach
- ✅ All tests pass
- ✅ Performance is same or better

---

**Task 3.6: Add Input Validation (Zod)** ⏱️ 1 day

```bash
npm install zod
```

```typescript
// libs/utils/src/validation/patient-schemas.ts
import { z } from 'zod';

export const CreatePatientSchema = z.object({
  firstName: z.string().min(1, 'First name required').max(100),
  lastName: z.string().min(1, 'Last name required').max(100),
  email: z.string().email('Invalid email').optional(),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number').optional(),
  dateOfBirth: z.string().datetime('Invalid date format'),
  assignedClinicianId: z.string().uuid().optional(),
});

export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;

// domains/patients/patient.resolvers.ts
import { CreatePatientSchema } from '@physio-ai/utils';

export const patientResolvers = {
  Mutation: {
    createPatient: async (_, { input }, context) => {
      // Validate with Zod
      const validated = CreatePatientSchema.parse(input);
      // Now type-safe and guaranteed valid!
      return patientRepository.create(validated, context.user.organizationId, context.user.id);
    },
  },
};
```

**Success Criteria:**
- ✅ All mutations have Zod validation
- ✅ Invalid inputs rejected with helpful errors

---

**Task 3.7: Improve Error Handling** ⏱️ 1 day

```typescript
// libs/utils/src/errors/AppError.ts
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super(
      `${resource}${id ? ` with id ${id}` : ''} not found`,
      'NOT_FOUND',
      404
    );
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public fields?: Record<string, string>) {
    super(message, 'VALIDATION_ERROR', 400);
  }
}

// GraphQL error formatter
import { GraphQLError } from 'graphql';

export function formatError(error: GraphQLError) {
  const originalError = error.originalError;

  if (originalError instanceof AppError) {
    return {
      message: error.message,
      extensions: {
        code: originalError.code,
        statusCode: originalError.statusCode,
        ...(originalError instanceof ValidationError && {
          fields: originalError.fields,
        }),
      },
    };
  }

  // Hide unexpected errors from users
  return {
    message: 'An unexpected error occurred',
    extensions: { code: 'INTERNAL_ERROR' },
  };
}
```

**Success Criteria:**
- ✅ All errors have codes
- ✅ Frontend can handle specific errors
- ✅ Unexpected errors are logged but not exposed

---

**Week 3-4 Deliverables:**
- ✅ Evaluated 3 data layer approaches (evidence-based)
- ✅ Migrated to chosen approach
- ✅ Added Zod validation
- ✅ Improved error handling
- ✅ Tests pass, performance maintained

**Estimated Effort**: 2 weeks

---

### Phase 4: Production Infrastructure (Weeks 5-6) 🚀

**Goal**: Add essential production features

---

#### Week 5: Caching & Background Jobs

**Task 5.1: Implement Caching** ⏱️ 1 day

**Deliverables:**
- [ ] Add LRU cache for user lookups
- [ ] Cache organization data
- [ ] Update authentication to use cache
- [ ] Measure cache hit rate

(See "Critical Missing Pieces #4" section above for implementation)

**Success Criteria:**
- ✅ 50-80% reduction in user lookup queries
- ✅ Auth requests < 10ms (cache hit)

---

**Task 5.2: Implement Background Jobs** ⏱️ 1 day

**Deliverables:**
- [ ] Add BullMQ or simple queue
- [ ] Implement email queue
- [ ] Test async email sending
- [ ] Plan future jobs (reports, reminders)

(See "Critical Missing Pieces #5" section above for implementation)

**Success Criteria:**
- ✅ Emails sent asynchronously
- ✅ API responses < 100ms

---

**Task 5.3: Plan File Storage** ⏱️ 1 day

**Deliverables:**
- [ ] Choose storage provider (AWS S3, Wasabi, Backblaze)
- [ ] Create S3 bucket with encryption
- [ ] Implement upload/download utilities
- [ ] Document file storage patterns

(See "Critical Missing Pieces #6" section above for implementation)

**Success Criteria:**
- ✅ S3 bucket configured with HIPAA compliance
- ✅ Upload/download utilities working
- ✅ Encryption at rest enabled

---

**Task 5.4: Frontend Form Improvements** ⏱️ 2 days

**Deliverables:**
- [ ] Install React Hook Form
- [ ] Create reusable PatientForm component
- [ ] Add toast notifications (sonner)
- [ ] Refactor 2-3 modals to use new pattern

```bash
npm install react-hook-form @hookform/resolvers/zod sonner
```

**Success Criteria:**
- ✅ Modal components reduced from 80 lines → 30 lines
- ✅ Forms use Zod schemas (shared with backend)
- ✅ Toast notifications on all mutations

---

#### Week 6: Security & Monitoring

**Task 6.1: Add Rate Limiting** ⏱️ 4 hours

**Deliverables:**
- [ ] Add express-rate-limit
- [ ] Implement GraphQL complexity limiting
- [ ] Test rate limits

(See "Critical Missing Pieces #7" section above for implementation)

**Success Criteria:**
- ✅ Auth endpoints rate-limited (5 attempts per 15 min)
- ✅ GraphQL queries complexity-limited
- ✅ Rate limit responses are clear to users

---

**Task 6.2: Add Monitoring** ⏱️ 1 day

**Deliverables:**
- [ ] Set up Sentry for error tracking
- [ ] Configure HIPAA-compliant logging (no PHI)
- [ ] Add structured logging with pino
- [ ] Test error capturing

```bash
npm install @sentry/node @sentry/nextjs pino
```

**Success Criteria:**
- ✅ Errors tracked in Sentry
- ✅ No PHI in error logs
- ✅ Structured logging in production

---

**Task 6.3: Expand Test Coverage** ⏱️ 2 days

**Deliverables:**
- [ ] Add unit tests for all repositories
- [ ] Add integration tests for all domains
- [ ] Reach 60%+ code coverage
- [ ] Add performance regression tests

**Success Criteria:**
- ✅ 60%+ test coverage
- ✅ All critical paths tested
- ✅ CI/CD fails if coverage drops

---

**Task 6.4: Documentation & Cleanup** ⏱️ 1 day

**Deliverables:**
- [ ] Update CLAUDE.md with new architecture
- [ ] Create developer onboarding guide
- [ ] Document all new patterns
- [ ] Clean up unused libraries

**Success Criteria:**
- ✅ New developers can set up project in < 30 min
- ✅ All patterns documented
- ✅ Unused code removed

---

**Week 5-6 Deliverables:**
- ✅ Caching implemented (50-80% query reduction)
- ✅ Background jobs working (async emails)
- ✅ File storage planned/implemented
- ✅ Rate limiting added
- ✅ Monitoring active (Sentry)
- ✅ 60%+ test coverage
- ✅ Documentation updated

**Estimated Effort**: 2 weeks

---

## Deferred Improvements

These are good ideas from the original plan but should be deferred until post-MVP:

### 1. Turborepo

**Why Defer**: Builds aren't slow enough to justify the setup cost

**When to Add**:
- Team size: 5+ developers
- Build time: 5+ minutes
- Multiple apps (web, mobile, admin)
- CI costs are high

**Current State**: Manual build scripts work fine for 2-3 person team

---

### 2. GraphQL Code Generation

**Why Defer**: Only valuable with multiple client applications

**When to Add**:
- Building mobile app
- Building admin panel (separate app)
- Building public API
- 3+ developers working on frontend

**Current State**: Manual GraphQL queries are manageable with one frontend app

---

### 3. Service Layer

**Why Defer**: Repositories are sufficient for current complexity

**When to Add**:
- Business logic becomes complex (multiple repo calls)
- Building patient portal (need to share logic between apps)
- Need to orchestrate multiple domains

**Current State**: Business logic in resolvers is fine for now

---

### 4. Comprehensive Frontend Refactoring

**Why Defer**: Quality-of-life improvements, not architectural

**What to Defer**:
- Apollo cache normalization (advanced)
- Optimistic updates (nice-to-have)
- Full modal pattern refactoring
- Advanced form patterns

**What to Do Now**:
- Basic form improvements (React Hook Form)
- Toast notifications (easy wins)

---

### 5. Advanced Apollo Optimizations

**Why Defer**: Basic optimizations are enough for MVP

**What to Defer**:
- Automatic cache updates
- Optimistic responses
- Batch link
- Persisted queries

**What to Do Now**:
- DataLoader (done in Week 1)
- Basic caching (browser cache)

---

## Data Layer Decision Framework

Use this framework to make the ORM decision in Week 3:

### Performance Benchmarks

Run these tests with your actual data:

```typescript
// Test 1: Simple query
SELECT * FROM patients WHERE id = $1 AND organization_id = $2

// Test 2: Query with one relation
SELECT * FROM patients
LEFT JOIN users ON users.id = patients.assigned_clinician_id
WHERE patients.id = $1 AND patients.organization_id = $2

// Test 3: Complex query with multiple relations
SELECT * FROM patients
LEFT JOIN users ON users.id = patients.assigned_clinician_id
LEFT JOIN cases ON cases.patient_id = patients.id
LEFT JOIN rom_sessions ON rom_sessions.patient_id = patients.id
WHERE patients.organization_id = $1 AND patients.is_active = true

// Test 4: Bulk insert
INSERT INTO patients (...) VALUES (...), (...), (...) -- 100 rows
```

**Expected Results:**

| Test | Raw SQL | Drizzle | Prisma |
|------|---------|---------|--------|
| Simple query | 5ms | 7ms | 10ms |
| With one relation | 10ms | 12ms | 18ms |
| Complex query | 25ms | 30ms | 45ms |
| Bulk insert | 50ms | 60ms | 100ms |

### Developer Experience Comparison

Rate each approach (1-10):

| Criteria | Raw SQL | Drizzle | Prisma |
|----------|---------|---------|--------|
| **Type Safety** | 5 | 9 | 10 |
| **Autocomplete** | 3 | 8 | 10 |
| **Learning Curve** | 9 | 8 | 7 |
| **Query Flexibility** | 10 | 8 | 6 |
| **Migration DX** | 4 | 7 | 10 |
| **Documentation** | 8 | 7 | 10 |
| **Community Support** | 9 | 6 | 9 |
| **Error Messages** | 6 | 7 | 9 |

### Decision Tree

```
Start: Do you need maximum performance for complex queries?
├─ YES → Consider Raw SQL or Drizzle
│   └─ Is team experienced with SQL?
│       ├─ YES → Raw SQL (full control)
│       └─ NO → Drizzle (SQL-like, type-safe)
│
└─ NO → Consider Drizzle or Prisma
    └─ Is developer experience more important than performance?
        ├─ YES → Prisma (best DX, migrations, community)
        └─ NO → Drizzle (balance of performance + DX)
```

### My Recommendation

Based on your project:
- Team size: 1-2 developers
- Project stage: MVP
- Database: PostgreSQL (10 tables)
- Performance needs: Medium
- DX needs: High (small team, want to move fast)

**Recommended Choice: Drizzle ORM**

**Reasons:**
1. ✅ Fast enough (2-3x faster than Prisma)
2. ✅ Type-safe (better than raw SQL)
3. ✅ SQL-like syntax (easy to learn)
4. ✅ Good for complex queries (can write raw SQL when needed)
5. ✅ Smaller bundle size than Prisma
6. ✅ Migration tooling included (not as polished as Prisma, but good enough)

**Alternative: Prisma if**:
- DX is absolutely critical
- Performance is not a concern
- You want the best migration system
- You value community/documentation over performance

**Don't choose: Raw SQL if**:
- You're willing to sacrifice some type safety
- But it's a valid choice if performance is absolutely critical!

---

## Success Metrics

### Code Quality Metrics

| Metric | Before | After Phase 1 | After Phase 2 | After Phase 4 |
|--------|--------|---------------|---------------|---------------|
| **Largest file** | 1,996 lines | 1,996 lines | < 300 lines | < 300 lines |
| **Test coverage** | ~5-10% | 30% | 50% | 60-70% |
| **TypeScript `any`** | High | High | Medium | Low |
| **Build time (clean)** | ~60s | ~60s | ~60s | ~50s |
| **Build time (cached)** | ~60s | ~60s | ~60s | ~5s (if Turborepo) |
| **Database queries per page** | 100+ | 2-10 | 2-10 | 2-10 |

### Performance Metrics

| Metric | Before | Target | How to Measure |
|--------|--------|--------|----------------|
| **Patient list query** | Unknown | < 100ms | `EXPLAIN ANALYZE` |
| **GraphQL N+1 queries** | 100+ | 2-5 | Monitor DB logs |
| **Auth check time** | Unknown | < 10ms (cached) | APM |
| **API response time (p95)** | Unknown | < 200ms | Sentry |

### Developer Experience Metrics

| Metric | Before | Target |
|--------|--------|--------|
| **Time to find code** | 5-10 min | < 1 min |
| **New feature time** | 2-3 days | 1 day |
| **Form boilerplate** | 80-90 lines | 20-30 lines |
| **Onboarding time** | 2-3 days | 4-6 hours |

### HIPAA Compliance Checklist

- [ ] All PHI access logged (audit_logs table)
- [ ] Multi-tenancy isolation tested (can't access other org data)
- [ ] Encryption validated (ROM keyframes encrypted)
- [ ] Access control tested (role-based permissions)
- [ ] Audit log integrity verified (tamper-proof)
- [ ] Test coverage > 60%
- [ ] Security tests automated in CI/CD
- [ ] Error logs sanitized (no PHI)
- [ ] Rate limiting implemented
- [ ] File storage encrypted at rest

---

## Risk Analysis

### Risks of This Revised Plan

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Week 1 too aggressive** | Medium | Medium | Can extend to 10 days if needed |
| **ORM choice regret** | Low | High | POC evaluation reduces risk |
| **Breaking prod during refactor** | Low | High | Tests first, parallel old/new code |
| **Team capacity** | Medium | Medium | Can pause after Phase 2 |

### Risks of NOT Implementing (Same as Original)

| Risk | Likelihood | Impact | Timeline |
|------|-----------|--------|----------|
| **HIPAA audit failure** | Medium | Critical | 6-12 months |
| **Production bugs** | High | High | Ongoing |
| **Can't build patient portal** | High | High | 3-6 months |
| **Developer turnover** | Medium | High | Ongoing |
| **Technical debt compounds** | High | Critical | 6-12 months |

### Risk Comparison: Original Plan vs. Revised Plan

| Risk Factor | Original Plan | Revised Plan |
|-------------|---------------|--------------|
| **Premature commitment** | High (Prisma assumed) | Low (evaluate first) |
| **Missing critical issues** | High (no DataLoader, indexes) | Low (addressed Day 1) |
| **Over-engineering** | Medium (service layer, Turborepo) | Low (simpler approach) |
| **Testing safety** | Medium (test during refactor) | Low (test before refactor) |

---

## Next Steps

### Immediate Actions (This Week)

**Day 1: Review & Decision**
- [ ] Review this revised roadmap with stakeholders
- [ ] Compare with original plan side-by-side
- [ ] Decide on approach (original vs. revised vs. hybrid)
- [ ] Allocate developer time for Week 1

**Day 2: Kickoff**
- [ ] Fix migration tracking system (2 hours)
- [ ] Add database indexes (2 hours)
- [ ] Start DataLoader implementation (4 hours)

**Day 3-5: Continue Week 1**
- [ ] Complete DataLoader
- [ ] Set up test infrastructure
- [ ] Write critical HIPAA tests

### Decision Points

**Decision 1: Follow Revised or Original Plan?**
- Revised: 6 weeks, more pragmatic, evidence-based
- Original: 8 weeks, more comprehensive, prescriptive
- Hybrid: Mix elements from both
- **Decision needed by**: This week

**Decision 2: ORM Choice** (Can wait until Week 3)
- Prisma (best DX, original plan)
- Drizzle (balance, my recommendation)
- Raw SQL (maximum performance)
- **Decision needed by**: End of Week 3 POC evaluation

**Decision 3: Service Layer?** (Can wait until Week 4)
- Add now (original plan)
- Add later when needed (revised plan)
- **Decision needed by**: End of Week 2

**Decision 4: When to Add Deferred Items?**
- Turborepo: When team > 5 or builds > 5 min
- GraphQL codegen: When building mobile app
- Advanced features: After MVP validation
- **Decision needed by**: Ongoing

### Questions to Answer

1. **Timeline**: Can we dedicate 6 weeks to this? Or need to spread over 3 months?
2. **Team capacity**: 1 developer full-time? Or split with feature work?
3. **Risk tolerance**: Comfortable with Week 1 aggressive schedule?
4. **HIPAA urgency**: Do we have an audit coming up?
5. **MVP timeline**: When do we need to launch?
6. **Prisma assumption**: Open to evaluating alternatives?

### Resources Needed

**Week 1:**
- Developer time: 100% (critical safety issues)
- Database access: Full access to run migrations
- CI/CD access: Set up test database

**Week 2-4:**
- Developer time: 80% (can do some feature work)
- Stakeholder time: Review POC comparison (Week 3)

**Week 5-6:**
- Developer time: 60% (mostly infrastructure)
- AWS account: For S3 setup (if doing file storage)
- Redis instance: For caching/jobs (optional)

---

## Conclusion

This revised roadmap addresses the same core problems as the original plan but with critical improvements:

### What We're Adding
1. **DataLoader** - Prevents N+1 queries (100x performance improvement)
2. **Database indexes** - 10-100x query speedup
3. **Migration tracking** - Prevents data corruption
4. **Caching strategy** - Reduces database load
5. **Background jobs** - Enables async processing
6. **File storage** - Plan for documents/media
7. **Rate limiting** - Security requirement

### What We're Changing
1. **Tests first** - Before refactoring, not during
2. **Evidence-based ORM choice** - POC evaluation, don't assume Prisma
3. **Simpler architecture** - Optional service layer, only when needed
4. **Realistic timeline** - 6 weeks instead of 8
5. **Defer optimizations** - Turborepo, codegen only when needed

### What We're Keeping
1. **Domain-driven modularization** - Split monolithic files ✅
2. **Repository pattern** - Abstract data access ✅
3. **Testing infrastructure** - HIPAA compliance ✅
4. **Error handling improvements** - Better UX ✅
5. **Validation** - Zod for runtime safety ✅

### Recommendation

**Start with this revised 6-week plan**. It's more pragmatic for your team size and MVP stage while addressing the same core issues plus critical missing pieces.

**Key advantages**:
- ✅ Safer (tests first, critical fixes Day 1)
- ✅ More evidence-based (evaluate before committing)
- ✅ More realistic (6 weeks vs. 8, simpler architecture)
- ✅ More complete (adds missing pieces like DataLoader, caching)

After 6 weeks, reassess and decide whether to add deferred improvements (Turborepo, GraphQL codegen, etc.) based on actual needs.

---

**Document Status**: Revised Recommendation
**Next Review**: After Week 1 completion
**Owner**: Technical Architecture Review
**Last Updated**: October 29, 2025

---

## Appendix: Quick Reference

### Week-by-Week Summary

| Week | Focus | Effort | Key Deliverables |
|------|-------|--------|------------------|
| **Week 1** | Safety & Testing | 5 days | Migration tracking, indexes, DataLoader, tests |
| **Week 2** | Modularization | 5 days | Domain structure, repositories, split files |
| **Week 3** | ORM Evaluation | 5 days | POC comparison, decision |
| **Week 4** | Data Layer Migration | 5 days | Migrate to chosen ORM, validation, errors |
| **Week 5** | Infrastructure | 5 days | Caching, background jobs, file storage |
| **Week 6** | Security & Polish | 5 days | Rate limiting, monitoring, documentation |

### Command Reference

```bash
# Week 1: Safety fixes
node apps/backend/migrate-database.js
npm install dataloader

# Week 3: ORM evaluation
npm install drizzle-orm drizzle-kit  # POC 2
npm install prisma @prisma/client    # POC 3

# Week 4: Validation
npm install zod

# Week 5: Infrastructure
npm install lru-cache               # Caching
npm install bullmq ioredis          # Background jobs
npm install @aws-sdk/client-s3      # File storage

# Week 6: Security & Monitoring
npm install express-rate-limit       # Rate limiting
npm install @sentry/node @sentry/nextjs  # Monitoring
npm install pino                     # Logging
```

### File Structure After Completion

```
apps/backend/src/
├── domains/
│   ├── patients/
│   │   ├── patient.types.ts
│   │   ├── patient.repository.ts
│   │   ├── patient.schema.ts
│   │   └── patient.resolvers.ts
│   ├── cases/
│   ├── rom/
│   ├── exercises/
│   └── auth/
├── dataloaders/
│   ├── user-loader.ts
│   ├── patient-loader.ts
│   └── index.ts
├── cache/
│   └── lru-cache.ts
├── queues/
│   └── email-queue.ts
├── storage/
│   └── s3-storage.ts
├── middleware/
│   └── rate-limit.ts
├── utils/
│   └── errors/
│       └── AppError.ts
├── schema.ts
├── resolvers.ts
└── server.ts
```
