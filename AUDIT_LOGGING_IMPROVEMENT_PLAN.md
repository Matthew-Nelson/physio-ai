# HIPAA Audit Logging Security Audit & Improvement Plan

> **⚠️ IMPLEMENTATION STATUS: PLANNING PHASE - NOT YET IMPLEMENTED ⚠️**
>
> This document is a **comprehensive plan** for improving audit logging.
> **NONE of the fixes described here have been implemented yet.**
>
> This plan was created during a security audit to identify gaps and provide
> a roadmap for future implementation. It should be converted to an epic with
> individual stories before implementation begins.

**Date**: 2025-11-15
**Project**: Physio AI Platform
**Author**: Security Audit (Claude Code)
**Status**: 📋 **PLANNED - NOT IMPLEMENTED**
**Estimated Effort**: 57 hours (3 weeks)
**Next Steps**: Create epic and break into implementation stories

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Background & Context](#background--context)
3. [Critical Issues](#critical-issues)
4. [Medium Priority Issues](#medium-priority-issues)
5. [Low Priority Issues](#low-priority-issues)
6. [Implementation Plan](#implementation-plan)
7. [Detailed Implementation Steps](#detailed-implementation-steps)
8. [Testing & Verification](#testing--verification)
9. [Acceptance Criteria](#acceptance-criteria)
10. [Appendix: Code Examples](#appendix-code-examples)

---

## Executive Summary

### Audit Scope
Comprehensive security audit of HIPAA audit logging implementation across the Physio AI backend, covering:
- 14 resolver files
- 22 mutations (create/update/delete operations)
- 14 query operations
- Authentication and authorization flows
- Database schema and implementation

### Key Findings

**Current Status:**
- ✅ **77% mutation coverage** (17/22 mutations logging)
- ✅ **100% query coverage** (14/14 queries logging)
- ✅ **Solid database schema** with tamper detection (hash chain)
- ✅ **Good foundational patterns** (BaseRepository, AuditLogger utility)

**Critical Gaps:**
- ❌ **Authorization failures NOT logged** (can't detect attacks)
- ❌ **IP addresses NOT captured** (HIPAA compliance gap)
- ❌ **Validation errors NOT logged** (can't detect malicious input)
- ❌ **Auth service inconsistency** (different audit interface)
- ❌ **Hash chain race condition** (tamper detection vulnerability)

### Impact Assessment

| Issue | HIPAA Risk | Security Risk | Business Risk |
|-------|-----------|---------------|---------------|
| Authorization failures not logged | HIGH | CRITICAL | HIGH |
| IP addresses not captured | HIGH | HIGH | MEDIUM |
| Validation errors not logged | MEDIUM | HIGH | LOW |
| Auth service inconsistency | LOW | MEDIUM | LOW |
| Hash chain race condition | MEDIUM | MEDIUM | LOW |

### Estimated Effort

| Priority | Issues | Estimated Hours | Timeline |
|----------|--------|----------------|----------|
| **Critical** | 5 issues | 32 hours | Week 1-2 |
| **Medium** | 5 issues | 19 hours | Week 3 |
| **Low** | 3 issues | 6 hours | Backlog |
| **TOTAL** | 13 issues | **57 hours** | **3 weeks** |

---

## Background & Context

### What is HIPAA Audit Logging?

HIPAA (Health Insurance Portability and Accountability Act) requires healthcare applications to maintain comprehensive audit trails of all Protected Health Information (PHI) access and modifications.

**Required Information (The 5 W's):**
1. **Who**: User ID, role, email (preserved even if user deleted)
2. **What**: Action performed (VIEW, CREATE, UPDATE, DELETE, LIST, SEARCH)
3. **When**: Timestamp (timezone-aware)
4. **Where**: IP address, user agent, endpoint
5. **Why**: Context, reason, details (filters, changes made, etc.)

### Current Implementation Overview

**Architecture:**
```
GraphQL Resolvers
    ↓
AuditLogger (domain/shared/audit-logger.ts)
    ↓
AuditService (database/auth-repositories.ts)
    ↓
audit_logs table (PostgreSQL)
```

**Key Files:**
- `apps/backend/src/domains/shared/audit-logger.ts` - High-level audit logging API
- `apps/backend/src/database/auth-repositories.ts` - Low-level audit service
- `apps/backend/src/domains/shared/organization-guard.ts` - Auth guards
- `apps/backend/migrations/001_uscdi_v3_complete_baseline.sql` - Database schema

**Database Schema:**
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  user_id UUID,
  user_role VARCHAR(50),        -- Denormalized
  user_email VARCHAR(255),      -- Denormalized
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(100) NOT NULL,
  resource_id UUID,             -- Nullable for list operations
  contains_phi BOOLEAN DEFAULT true,
  risk_level VARCHAR(50) DEFAULT 'medium',
  ip_address VARCHAR(50),       -- ❌ Currently always NULL
  user_agent TEXT,              -- ❌ Currently always NULL
  endpoint VARCHAR(255),        -- ❌ Currently always NULL
  status VARCHAR(50) NOT NULL,
  error_message TEXT,
  previous_log_hash VARCHAR(64),
  log_hash VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Recent Fix: List Operation Logging

**Problem Identified**: List operations were passing invalid strings like `'LIST'`, `'MY_PATIENTS'` as `resourceId` parameter, causing UUID type errors.

**Solution Implemented**: Created separate `AuditLogger.logList()` method that doesn't require `resourceId`, making the API type-safe.

**Files Modified** (2025-11-15):
- `audit-logger.ts` - Added `logList()` method
- 8 resolver files - Fixed 20 incorrect list operation calls

**Status**: ✅ Complete - All tests passing

---

## Critical Issues

These issues represent **security vulnerabilities** or **HIPAA compliance gaps** that must be fixed immediately.

---

### CRITICAL #1: Authorization Failures NOT Logged

**Severity**: 🔴 **CRITICAL**
**HIPAA Risk**: HIGH
**Security Risk**: CRITICAL
**Effort**: 2 hours

#### Problem Description

When users are denied access (authentication failure, wrong role, permission denied), we throw errors but **do not log these failed attempts** to the audit log.

**Current Code** (`organization-guard.ts`):
```typescript
export function requireAuth(context: GuardContext): GuardUser {
  if (!context.user) {
    throw new AuthenticationError('Authentication required');  // ❌ No audit log
  }
  return context.user;
}

export function requireStaff(context: GuardContext): GuardUser {
  const user = requireAuth(context);
  if (user.role === 'PATIENT') {
    throw new AuthorizationError('Staff access required');  // ❌ No audit log
  }
  return user;
}
```

#### Impact

**Security Risks:**
- Cannot detect brute force attacks (repeated auth failures)
- Cannot detect privilege escalation attempts (unauthorized access patterns)
- Cannot identify compromised accounts (unusual access patterns)
- Cannot track insider threat behavior (staff trying to access restricted data)

**HIPAA Compliance:**
- **VIOLATION**: HIPAA requires logging all access attempts, including denials
- Audit trail incomplete for compliance reporting
- Cannot prove security controls are working during audits

**Real-World Scenarios:**
1. **Brute Force Attack**: Attacker tries 1000 passwords for admin account → No logs, attack undetected
2. **Insider Threat**: Receptionist tries to access patient records 50 times → No logs, no alert
3. **Compliance Audit**: "Show us denied access attempts for last year" → Cannot provide data

#### Files to Modify

1. `apps/backend/src/domains/shared/organization-guard.ts` (lines 30-70)
2. `apps/backend/src/domains/shared/audit-logger.ts` (verify `logFailure()` method exists)

#### Implementation Steps

**Step 1**: Update `requireAuth()` to log authentication failures

```typescript
export function requireAuth(context: GuardContext): GuardUser {
  if (!context.user) {
    // Log authentication failure
    void AuditLogger.logFailure(
      null,  // No user available
      AuditAction.VIEW,
      'UNKNOWN',
      '',
      'Authentication required - no token provided'
    ).catch(err => console.error('Audit logging failed:', err));

    throw new AuthenticationError('Authentication required');
  }
  return context.user;
}
```

**Step 2**: Update `requireStaff()` to log authorization failures

```typescript
export function requireStaff(context: GuardContext): GuardUser {
  const user = requireAuth(context);

  if (user.role === 'PATIENT') {
    // Log authorization failure
    void AuditLogger.logFailure(
      user,
      AuditAction.VIEW,
      'STAFF_RESOURCE',  // Generic - will be overridden by resolver if needed
      '',
      `Staff access required - user has role: ${user.role}`
    ).catch(err => console.error('Audit logging failed:', err));

    throw new AuthorizationError('Staff access required');
  }

  return user;
}
```

**Step 3**: Update `requireAdmin()` to log authorization failures

```typescript
export function requireAdmin(context: GuardContext): GuardUser {
  const user = requireAuth(context);

  if (user.role !== 'CLINIC_ADMIN') {
    // Log authorization failure
    void AuditLogger.logFailure(
      user,
      AuditAction.VIEW,
      'ADMIN_RESOURCE',
      '',
      `Admin access required - user has role: ${user.role}`
    ).catch(err => console.error('Audit logging failed:', err));

    throw new AuthorizationError('Admin access required');
  }

  return user;
}
```

**Step 4**: Verify `logFailure()` method exists in `audit-logger.ts`

Check if this method exists (it should, based on previous code review). If not, add it:

```typescript
/**
 * Log failed access attempt
 */
static async logFailure(
  user: GuardUser | null,
  action: AuditAction | string,
  resourceType: ResourceType | string,
  resourceId: string,
  errorMessage: string
): Promise<void> {
  // If no user, create a system user for auditing
  const systemUser: GuardUser = user || {
    id: 'system',
    email: 'system@internal',
    role: 'SYSTEM',
    organization_id: 'unknown',
  };

  await this.log({
    user: systemUser,
    action,
    resourceType,
    resourceId,
    containsPHI: true,
    riskLevel: RiskLevel.HIGH,  // Failed access attempts are high risk
    status: 'FAILURE',
    errorMessage,
  });
}
```

#### Testing

1. **Test authentication failure**:
   ```bash
   # Make GraphQL request without Authorization header
   curl -X POST http://localhost:4000/graphql \
     -H "Content-Type: application/json" \
     -d '{"query":"{ patients { id } }"}'

   # Expected: 401 error + audit log entry with status=FAILURE
   ```

2. **Test authorization failure**:
   ```bash
   # Login as PATIENT user, try to access staff-only query
   # Expected: 403 error + audit log entry with status=FAILURE
   ```

3. **Verify audit logs**:
   ```sql
   SELECT * FROM audit_logs
   WHERE status = 'FAILURE'
   ORDER BY created_at DESC
   LIMIT 10;

   -- Should see entries with:
   -- status = 'FAILURE'
   -- error_message = 'Authentication required...' or 'Staff access required...'
   -- risk_level = 'high'
   ```

#### Acceptance Criteria

- [ ] `requireAuth()` logs authentication failures before throwing error
- [ ] `requireStaff()` logs authorization failures before throwing error
- [ ] `requireAdmin()` logs authorization failures before throwing error
- [ ] Failed login attempts appear in audit_logs with `status='FAILURE'`
- [ ] Authorization failures appear in audit_logs with `status='FAILURE'`
- [ ] All failure logs have `risk_level='high'`
- [ ] All tests still pass (`npm run test:all`)
- [ ] TypeScript compiles without errors (`npm run build:backend`)

---

### CRITICAL #2: IP Addresses NOT Captured

**Severity**: 🔴 **CRITICAL**
**HIPAA Risk**: HIGH
**Security Risk**: HIGH
**Effort**: 8 hours

#### Problem Description

The GraphQL context does not include request metadata (IP address, User Agent, endpoint). The `audit_logs` table has columns for this data, but they are **always NULL**.

**Current State:**
```typescript
// main.ts - Apollo Server context
context: async ({ req }) => ({
  user: req.user,  // From JWT middleware
  // ❌ No ipAddress
  // ❌ No userAgent
  // ❌ No endpoint
}),
```

**Database Columns (always NULL):**
```sql
ip_address VARCHAR(50),   -- ❌ Always NULL
user_agent TEXT,          -- ❌ Always NULL
endpoint VARCHAR(255),    -- ❌ Always NULL
```

#### Impact

**HIPAA Compliance:**
- **VIOLATION**: HIPAA requires capturing "Where" (IP address) for all PHI access
- Cannot answer: "Show all access from this IP address"
- Incomplete audit trail for compliance reporting

**Security Risks:**
- Cannot detect suspicious access patterns by IP (e.g., access from foreign countries)
- Cannot identify bot attacks vs human access
- Cannot correlate access attempts across users from same IP
- Cannot block malicious IPs after detecting attacks

**Real-World Scenarios:**
1. **Data Breach**: "Which patient records were accessed from IP 1.2.3.4?" → Cannot answer
2. **Insider Threat**: Employee accesses data from home vs office → Cannot distinguish
3. **Bot Attack**: 10,000 login attempts from same IP → Cannot detect pattern
4. **Compliance Audit**: "Prove you track WHERE access occurs" → Cannot provide evidence

#### Files to Modify

1. `apps/backend/src/main.ts` (Apollo Server context)
2. `apps/backend/src/domains/shared/organization-guard.ts` (GuardContext interface)
3. `apps/backend/src/domains/shared/audit-logger.ts` (AuditLogParams interface)
4. All resolver files that call `AuditLogger` (8 files)

#### Implementation Steps

**Step 1**: Update Apollo Server context in `main.ts`

```typescript
// apps/backend/src/main.ts
const server = new ApolloServer({
  typeDefs,
  resolvers,
  context: async ({ req }) => {
    // Extract JWT token from Authorization header
    const token = req.headers.authorization?.replace('Bearer ', '');
    let user = null;

    if (token) {
      try {
        const payload = await HIPAAAuthService.verifyToken(token);
        user = {
          id: payload.userId,
          email: payload.email,
          role: payload.role,
          organization_id: payload.organizationId,
        };
      } catch (error) {
        // Invalid token - user will be null
      }
    }

    // ✅ Add request metadata to context
    return {
      user,
      ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
      endpoint: req.url || req.path || 'unknown',
    };
  },
});
```

**Step 2**: Update `GuardContext` interface in `organization-guard.ts`

```typescript
// apps/backend/src/domains/shared/organization-guard.ts

export interface GuardContext {
  user?: GuardUser;
  ipAddress?: string;     // ✅ Added
  userAgent?: string;     // ✅ Added
  endpoint?: string;      // ✅ Added
}
```

**Step 3**: Update `AuditLogParams` interface in `audit-logger.ts`

```typescript
// apps/backend/src/domains/shared/audit-logger.ts

export interface AuditLogParams {
  user: GuardUser;
  action: AuditAction | string;
  resourceType: ResourceType | string;
  resourceId?: string;
  details?: Record<string, any>;
  containsPHI?: boolean;
  riskLevel?: RiskLevel | string;
  status?: 'SUCCESS' | 'FAILURE';
  errorMessage?: string;
  ipAddress?: string;      // ✅ Added
  userAgent?: string;      // ✅ Added
}
```

**Step 4**: Update `AuditLogger.log()` method to pass IP/UserAgent to service

```typescript
// apps/backend/src/domains/shared/audit-logger.ts

static async log(params: AuditLogParams): Promise<void> {
  try {
    const details = {
      ...(params.details || {}),
      resourceId: params.resourceId,
      organizationId: params.user.organization_id,
      containsPHI: params.containsPHI ?? true,
      riskLevel: params.riskLevel || 'MEDIUM',
      status: params.status || 'SUCCESS',
      ipAddress: params.ipAddress || 'unknown',      // ✅ Added
      userAgent: params.userAgent || 'unknown',      // ✅ Added
    };

    await auditService.logAccess(
      params.user.id,
      params.resourceType,
      params.action as string,
      details
    );
  } catch (error) {
    console.error('Audit logging failed:', error);
  }
}
```

**Step 5**: Update `AuditService.logAccess()` to extract and insert IP/UserAgent

```typescript
// apps/backend/src/database/auth-repositories.ts (around line 387)

async logAccess(
  userId: string,
  resource: string,
  action: string,
  details?: any
): Promise<void> {
  // Get user info
  const user = await this.findById(userId);
  if (!user) {
    throw new Error('User not found for audit logging');
  }

  // Get previous hash
  const prevHashResult = await query(
    'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
    [user.organization_id]
  );
  const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

  // Calculate hash
  const eventData = JSON.stringify({ userId, action, resource, timestamp: new Date() });
  const currentHash = crypto.createHash('sha256').update(eventData + previousHash).digest('hex');

  await query(
    `INSERT INTO audit_logs (
      user_id, user_role, user_email, action, resource_type, resource_id,
      organization_id, contains_phi, status, ip_address, user_agent,
      log_hash, previous_log_hash, risk_level
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      userId,
      user.role,
      user.email,
      action,
      resource,
      details?.resourceId || null,
      user.organization_id,
      details?.containsPHI || false,
      details?.status || 'SUCCESS',
      details?.ipAddress || null,     // ✅ Extract from details
      details?.userAgent || null,     // ✅ Extract from details
      currentHash,
      previousHash,
      details?.riskLevel || 'LOW'
    ]
  );
}
```

**Step 6**: Update ALL resolver audit logging calls to pass context metadata

**Pattern to follow:**

```typescript
// BEFORE
await AuditLogger.logAccess(user, ResourceType.PATIENT, id, AuditAction.VIEW);

// AFTER
await AuditLogger.logAccess(
  user,
  ResourceType.PATIENT,
  id,
  AuditAction.VIEW,
  { ipAddress: context.ipAddress, userAgent: context.userAgent }  // ✅ Added
);
```

**Files to update** (8 files):
1. `apps/backend/src/domains/patients/patient.resolvers.ts`
2. `apps/backend/src/domains/cases/case.resolvers.ts`
3. `apps/backend/src/domains/appointments/appointment.resolvers.ts`
4. `apps/backend/src/domains/exercises/exercise.resolvers.ts`
5. `apps/backend/src/domains/allergy-intolerances/allergy-intolerances.resolvers.ts`
6. `apps/backend/src/domains/medications/medication.resolvers.ts`
7. `apps/backend/src/domains/locations/location.resolvers.ts`
8. `apps/backend/src/domains/organizations/organization.resolvers.ts`

**Example update for `patient.resolvers.ts`:**

```typescript
// Query: patient
patient: async (_parent, { id }, context: GuardContext) => {
  const user = requireAuth(context);
  const orgId = getOrganizationId(context);

  const patient = await patientRepository.findById(id, orgId);

  if (patient && user) {
    await AuditLogger.logAccess(
      user,
      ResourceType.PATIENT,
      id,
      AuditAction.VIEW,
      { ipAddress: context.ipAddress, userAgent: context.userAgent }  // ✅ Added
    );
  }

  return patient;
},

// Mutation: createPatient
createPatient: async (_parent, { input }, context: GuardContext) => {
  requireStaff(context);
  const orgId = getOrganizationId(context);
  const userId = getUserId(context);
  const user = context.user;

  const validatedInput = CreatePatientSchema.parse(input);
  const patient = await patientRepository.create(validatedInput, orgId, userId);

  if (user) {
    await AuditLogger.logCreate(
      user,
      ResourceType.PATIENT,
      patient.id,
      {
        firstName: validatedInput.firstName,
        lastName: validatedInput.lastName,
        ipAddress: context.ipAddress,      // ✅ Added
        userAgent: context.userAgent,      // ✅ Added
      }
    );
  }

  return patient;
},
```

**Step 7**: Update helper methods to accept context parameters

```typescript
// apps/backend/src/domains/shared/audit-logger.ts

static async logAccess(
  user: GuardUser,
  resourceType: ResourceType | string,
  resourceId: string,
  action: AuditAction | string = AuditAction.VIEW,
  details?: Record<string, any>  // ✅ IP/UserAgent passed via details
): Promise<void> {
  await this.log({
    user,
    action,
    resourceType,
    resourceId,
    details,
    containsPHI: true,
    riskLevel: RiskLevel.LOW,
    status: 'SUCCESS',
    ipAddress: details?.ipAddress,    // ✅ Extract from details
    userAgent: details?.userAgent,    // ✅ Extract from details
  });
}

static async logList(
  user: GuardUser,
  resourceType: ResourceType | string,
  action: AuditAction | string = AuditAction.LIST,
  details?: Record<string, any>  // ✅ IP/UserAgent passed via details
): Promise<void> {
  await this.log({
    user,
    action,
    resourceType,
    resourceId: undefined,
    details,
    containsPHI: true,
    riskLevel: RiskLevel.LOW,
    status: 'SUCCESS',
    ipAddress: details?.ipAddress,    // ✅ Extract from details
    userAgent: details?.userAgent,    // ✅ Extract from details
  });
}

static async logCreate(
  user: GuardUser,
  resourceType: ResourceType | string,
  resourceId: string,
  details?: Record<string, any>  // ✅ IP/UserAgent passed via details
): Promise<void> {
  await this.log({
    user,
    action: AuditAction.CREATE,
    resourceType,
    resourceId,
    details,
    containsPHI: true,
    riskLevel: RiskLevel.MEDIUM,
    status: 'SUCCESS',
    ipAddress: details?.ipAddress,    // ✅ Extract from details
    userAgent: details?.userAgent,    // ✅ Extract from details
  });
}

static async logUpdate(
  user: GuardUser,
  resourceType: ResourceType | string,
  resourceId: string,
  details?: Record<string, any>  // ✅ IP/UserAgent passed via details
): Promise<void> {
  await this.log({
    user,
    action: AuditAction.UPDATE,
    resourceType,
    resourceId,
    details,
    containsPHI: true,
    riskLevel: RiskLevel.MEDIUM,
    status: 'SUCCESS',
    ipAddress: details?.ipAddress,    // ✅ Extract from details
    userAgent: details?.userAgent,    // ✅ Extract from details
  });
}

static async logDelete(
  user: GuardUser,
  resourceType: ResourceType | string,
  resourceId: string
): Promise<void> {
  await this.log({
    user,
    action: AuditAction.DELETE,
    resourceType,
    resourceId,
    containsPHI: true,
    riskLevel: RiskLevel.HIGH,
    status: 'SUCCESS',
    // Note: No IP/UserAgent for logDelete - add details parameter if needed
  });
}
```

#### Testing

1. **Test IP address capture**:
   ```bash
   # Make authenticated GraphQL request
   curl -X POST http://localhost:4000/graphql \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -H "User-Agent: TestBot/1.0" \
     -d '{"query":"{ patient(id: \"...\") { id } }"}'
   ```

2. **Verify audit log entry**:
   ```sql
   SELECT
     user_email,
     action,
     resource_type,
     ip_address,
     user_agent,
     created_at
   FROM audit_logs
   ORDER BY created_at DESC
   LIMIT 1;

   -- Expected:
   -- ip_address = '127.0.0.1' (or actual client IP)
   -- user_agent = 'TestBot/1.0'
   ```

3. **Test all resolver types**:
   - Query (VIEW): Should capture IP
   - Mutation (CREATE): Should capture IP
   - List operation: Should capture IP
   - Failed auth: Should capture IP

#### Acceptance Criteria

- [ ] Apollo Server context includes `ipAddress`, `userAgent`, `endpoint`
- [ ] `GuardContext` interface updated with new fields
- [ ] All 8 resolver files updated to pass IP/UserAgent to `AuditLogger`
- [ ] `audit_logs` table entries have non-NULL `ip_address` and `user_agent`
- [ ] All tests still pass (`npm run test:all`)
- [ ] TypeScript compiles without errors (`npm run build:backend`)
- [ ] Manual testing confirms IP addresses are captured correctly

---

### CRITICAL #3: Validation Errors NOT Logged

**Severity**: 🔴 **CRITICAL**
**HIPAA Risk**: MEDIUM
**Security Risk**: HIGH
**Effort**: 4 hours

#### Problem Description

When Zod validation fails (invalid input data), we throw `ZodError` but **do not log the failed attempt** to the audit log. This prevents detection of malicious input attempts and data quality issues.

**Current Pattern:**
```typescript
// If Zod validation fails, it throws ZodError
const validatedInput = CreatePatientSchema.parse(args.input);  // ❌ No try/catch, no audit
```

#### Impact

**Security Risks:**
- Cannot detect SQL injection attempts (caught by validation)
- Cannot detect XSS attempts (caught by validation)
- Cannot identify automated attack scripts (repeated validation failures)
- Cannot track malicious users probing for vulnerabilities

**Data Quality:**
- No visibility into common input errors
- Cannot improve UI based on validation failure patterns
- Cannot identify problematic integrations (API clients sending bad data)

**Real-World Scenarios:**
1. **Automated Attack**: Bot tries 100 SQL injection payloads → All caught by Zod, but no logs
2. **Malicious User**: Staff member tries to input XSS scripts → Caught by validation, but no alert
3. **Data Quality**: UI bug causes invalid dates 1000 times → No visibility into issue

#### Files to Modify

All resolver files with Zod validation (8 files):
1. `apps/backend/src/domains/patients/patient.resolvers.ts`
2. `apps/backend/src/domains/cases/case.resolvers.ts`
3. `apps/backend/src/domains/appointments/appointment.resolvers.ts`
4. `apps/backend/src/domains/exercises/exercise.resolvers.ts`
5. `apps/backend/src/domains/allergy-intolerances/allergy-intolerances.resolvers.ts`
6. `apps/backend/src/domains/medications/medication.resolvers.ts`
7. `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.resolvers.ts`
8. `apps/backend/src/domains/organizations/organization.resolvers.ts`

#### Implementation Steps

**Step 1**: Add import for `ZodError` in each resolver file

```typescript
import { ZodError } from 'zod';
```

**Step 2**: Wrap Zod validation in try/catch for all mutations

**BEFORE:**
```typescript
createPatient: async (_parent, args, context: GuardContext) => {
  requireStaff(context);
  const orgId = getOrganizationId(context);
  const userId = getUserId(context);
  const user = context.user;

  const validatedInput = CreatePatientSchema.parse(args.input);  // ❌ No error handling

  const patient = await patientRepository.create(validatedInput, orgId, userId);

  if (user) {
    await AuditLogger.logCreate(user, ResourceType.PATIENT, patient.id, {
      firstName: validatedInput.firstName,
      lastName: validatedInput.lastName,
    });
  }

  return patient;
},
```

**AFTER:**
```typescript
createPatient: async (_parent, args, context: GuardContext) => {
  requireStaff(context);
  const orgId = getOrganizationId(context);
  const userId = getUserId(context);
  const user = context.user;

  try {
    // ✅ Wrapped in try/catch
    const validatedInput = CreatePatientSchema.parse(args.input);

    const patient = await patientRepository.create(validatedInput, orgId, userId);

    if (user) {
      await AuditLogger.logCreate(user, ResourceType.PATIENT, patient.id, {
        firstName: validatedInput.firstName,
        lastName: validatedInput.lastName,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });
    }

    return patient;
  } catch (error) {
    // ✅ Log validation failure
    if (error instanceof ZodError && user) {
      await AuditLogger.logFailure(
        user,
        AuditAction.CREATE,
        ResourceType.PATIENT,
        '',
        `Validation failed: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`
      );
    }

    throw error;  // Re-throw to return error to client
  }
},
```

**Step 3**: Apply pattern to ALL mutations with Zod validation

**Mutations to update** (approximate count: 22 mutations):

**Patient Domain:**
- `createPatient`
- `updatePatient`

**Case Domain:**
- `createCase`
- `updateCase`

**Appointment Domain:**
- `createAppointment`
- `updateAppointment`
- `cancelAppointment`

**Exercise Domain:**
- `createExercise`
- `updateExercise`
- `deleteExercise`

**Exercise Prescription Domain:**
- `createExercisePrescription`
- `updateExercisePrescription`
- `cancelExercisePrescription`
- `completeExercisePrescription`
- `deleteExercisePrescription`
- `addPrescribedExercise`
- `updatePrescribedExercise`
- `removePrescribedExercise`

**Allergy Intolerance Domain:**
- `createAllergy`
- `updateAllergy`
- `resolveAllergy`
- `deleteAllergy`

**Medication Domain:**
- `createMedication`
- `updateMedication`
- `stopMedication`

**Organization Domain:**
- `updateOrganization`

**Template for each mutation:**

```typescript
mutationName: async (_parent, args, context: GuardContext) => {
  // Auth checks
  const user = requireAuth(context);  // or requireStaff/requireAdmin
  const orgId = getOrganizationId(context);

  try {
    // Validation
    const validatedInput = SomeSchema.parse(args.input);

    // Business logic
    const result = await repository.someMethod(validatedInput, orgId);

    // Success audit log
    if (user) {
      await AuditLogger.logCreate(user, ResourceType.SOME_TYPE, result.id, {
        // relevant details
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });
    }

    return result;
  } catch (error) {
    // Log validation failure
    if (error instanceof ZodError && user) {
      await AuditLogger.logFailure(
        user,
        AuditAction.CREATE,  // or UPDATE, DELETE
        ResourceType.SOME_TYPE,
        '',
        `Validation failed: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`
      );
    }

    throw error;  // Re-throw for GraphQL error response
  }
},
```

#### Testing

1. **Test validation failure with invalid input**:
   ```graphql
   mutation {
     createPatient(input: {
       firstName: "",  # Invalid - required
       lastName: "Smith",
       dateOfBirth: "invalid-date",  # Invalid format
       email: "not-an-email"  # Invalid email
     }) {
       id
     }
   }
   ```

2. **Verify audit log entry**:
   ```sql
   SELECT
     user_email,
     action,
     resource_type,
     status,
     error_message,
     risk_level,
     created_at
   FROM audit_logs
   WHERE status = 'FAILURE'
   ORDER BY created_at DESC
   LIMIT 1;

   -- Expected:
   -- status = 'FAILURE'
   -- error_message contains validation details
   -- risk_level = 'high' (from logFailure)
   ```

3. **Test successful input still works**:
   ```graphql
   mutation {
     createPatient(input: {
       firstName: "John",
       lastName: "Smith",
       dateOfBirth: "1990-01-01",
       email: "john@example.com"
     }) {
       id
     }
   }
   # Should succeed and log with status='SUCCESS'
   ```

#### Acceptance Criteria

- [ ] All 22 mutations wrapped in try/catch for Zod validation
- [ ] Validation failures logged with `status='FAILURE'`
- [ ] Error messages include specific field validation errors
- [ ] Successful operations still log with `status='SUCCESS'`
- [ ] All tests still pass (`npm run test:all`)
- [ ] TypeScript compiles without errors (`npm run build:backend`)

---

### CRITICAL #4: Auth Service Inconsistency

**Severity**: 🔴 **CRITICAL**
**HIPAA Risk**: LOW
**Security Risk**: MEDIUM
**Effort**: 6 hours

#### Problem Description

Authentication-related audit logging uses a **different interface** (`HIPAAAuthService.logSecurityEvent()`) than domain operations (`AuditLogger.log()`), creating inconsistency in the audit trail.

**Current Auth Logging:**
```typescript
// HIPAAAuthService uses custom SecurityEvent interface
interface SecurityEvent {
  type: 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'MFA_FAILURE' | ...;
  userId?: string;
  email?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: any;
  timestamp: Date;
}

await this.auditService.logSecurityEvent({
  type: 'LOGIN_FAILURE',
  email,
  ipAddress,
  userAgent,
  details: { reason: 'Invalid password' },
  timestamp: new Date()
});
```

**Domain Logging:**
```typescript
await AuditLogger.logAccess(user, ResourceType.PATIENT, id, AuditAction.VIEW);
```

#### Impact

**Consistency Issues:**
- Different function signatures (hard to remember which to use)
- Different parameter names and formats
- Auth events use `resource_type = 'security_event'` (non-standard)
- Different risk level logic

**Query Complexity:**
- Must query differently for auth logs vs domain logs
- Audit reports must handle two formats
- Compliance reporting more complex

**Maintenance:**
- Two code paths to maintain
- Harder to add new audit features (must update both)

#### Files to Modify

1. `apps/backend/src/database/auth-repositories.ts` (HIPAAAuthService class)
2. `apps/backend/src/domains/auth/auth.resolvers.ts` (if exists)

#### Implementation Steps

**Step 1**: Migrate `HIPAAAuthService` authentication methods to use `AuditLogger`

**BEFORE:**
```typescript
// apps/backend/src/database/auth-repositories.ts

async authenticate(email: string, password: string): Promise<AuthResult> {
  // ... authentication logic ...

  // Old way
  await this.auditService.logSecurityEvent({
    type: 'LOGIN_SUCCESS',
    userId: user.id,
    email: user.email,
    ipAddress,
    userAgent,
    timestamp: new Date()
  });

  return { token, refreshToken, user };
}
```

**AFTER:**
```typescript
// apps/backend/src/database/auth-repositories.ts
import { AuditLogger, AuditAction, ResourceType, RiskLevel } from '../domains/shared/audit-logger';

async authenticate(email: string, password: string, ipAddress?: string, userAgent?: string): Promise<AuthResult> {
  try {
    // ... authentication logic ...

    // ✅ New way - use standard AuditLogger
    await AuditLogger.log({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organization_id: user.organization_id,
      },
      action: AuditAction.LOGIN,
      resourceType: ResourceType.USER,
      resourceId: user.id,
      details: { email: user.email },
      containsPHI: false,
      riskLevel: RiskLevel.LOW,
      status: 'SUCCESS',
      ipAddress,
      userAgent,
    });

    return { token, refreshToken, user };
  } catch (error) {
    // ✅ Log failed login attempt
    await AuditLogger.log({
      user: {
        id: 'unknown',
        email: email,
        role: 'UNKNOWN',
        organization_id: 'unknown',
      },
      action: AuditAction.LOGIN_FAILED,
      resourceType: ResourceType.USER,
      resourceId: undefined,
      details: { email, reason: error.message },
      containsPHI: false,
      riskLevel: RiskLevel.HIGH,  // Failed login = HIGH risk
      status: 'FAILURE',
      errorMessage: error.message,
      ipAddress,
      userAgent,
    });

    throw error;
  }
}
```

**Step 2**: Update `changePassword` method

```typescript
async changePassword(userId: string, oldPassword: string, newPassword: string, ipAddress?: string, userAgent?: string): Promise<void> {
  // ... password change logic ...

  // ✅ Use standard AuditLogger
  await AuditLogger.log({
    user: {
      id: userId,
      email: user.email,
      role: user.role,
      organization_id: user.organization_id,
    },
    action: AuditAction.PASSWORD_CHANGE,
    resourceType: ResourceType.USER,
    resourceId: userId,
    details: { email: user.email },
    containsPHI: false,
    riskLevel: RiskLevel.MEDIUM,
    status: 'SUCCESS',
    ipAddress,
    userAgent,
  });
}
```

**Step 3**: Remove `logSecurityEvent()` method (if no longer used)

```typescript
// Delete this method from HIPAAAuthService
async logSecurityEvent(event: SecurityEvent): Promise<void> {
  // ... OLD CODE TO REMOVE ...
}
```

**Step 4**: Update auth resolvers to pass IP/UserAgent to auth service

```typescript
// apps/backend/src/domains/auth/auth.resolvers.ts (if exists)

authenticate: async (_parent, { email, password }, context: GuardContext) => {
  const result = await authService.authenticate(
    email,
    password,
    context.ipAddress,    // ✅ Pass from context
    context.userAgent     // ✅ Pass from context
  );
  return result;
},

changePassword: async (_parent, { oldPassword, newPassword }, context: GuardContext) => {
  const user = requireAuth(context);
  await authService.changePassword(
    user.id,
    oldPassword,
    newPassword,
    context.ipAddress,    // ✅ Pass from context
    context.userAgent     // ✅ Pass from context
  );
  return { success: true };
},
```

#### Testing

1. **Test login success**:
   ```graphql
   mutation {
     authenticate(email: "test@example.com", password: "correct") {
       token
     }
   }
   ```
   Verify audit log: `action='LOGIN'`, `status='SUCCESS'`

2. **Test login failure**:
   ```graphql
   mutation {
     authenticate(email: "test@example.com", password: "wrong") {
       token
     }
   }
   ```
   Verify audit log: `action='LOGIN_FAILED'`, `status='FAILURE'`, `risk_level='high'`

3. **Test password change**:
   ```graphql
   mutation {
     changePassword(oldPassword: "old", newPassword: "new") {
       success
     }
   }
   ```
   Verify audit log: `action='PASSWORD_CHANGE'`, `status='SUCCESS'`

4. **Verify consistent format**:
   ```sql
   SELECT action, resource_type, status, risk_level
   FROM audit_logs
   WHERE action IN ('LOGIN', 'LOGIN_FAILED', 'PASSWORD_CHANGE')
   ORDER BY created_at DESC;

   -- Should have same format as domain logs
   -- resource_type should be 'USER', not 'security_event'
   ```

#### Acceptance Criteria

- [ ] `HIPAAAuthService.authenticate()` uses `AuditLogger.log()`
- [ ] `HIPAAAuthService.changePassword()` uses `AuditLogger.log()`
- [ ] `logSecurityEvent()` method removed (if unused elsewhere)
- [ ] Auth logs have same format as domain logs
- [ ] IP address and user agent captured for auth events
- [ ] All tests still pass (`npm run test:all`)
- [ ] TypeScript compiles without errors (`npm run build:backend`)

---

### CRITICAL #5: Hash Chain Race Condition

**Severity**: 🔴 **CRITICAL**
**HIPAA Risk**: MEDIUM
**Security Risk**: MEDIUM
**Effort**: 12 hours

#### Problem Description

The audit log hash chain implementation has a **race condition**: if two audit logs are created simultaneously, they could both read the same `previous_log_hash`, breaking the chain integrity.

**Current Implementation:**
```typescript
// Get previous hash
const prevHashResult = await query(
  'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
  [user.organization_id]
);
const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

// Calculate hash
const eventData = JSON.stringify({ userId, action, resource, timestamp: new Date() });
const currentHash = crypto.createHash('sha256').update(eventData + previousHash).digest('hex');

// Insert (RACE CONDITION: Another insert could happen between SELECT and INSERT)
await query(
  `INSERT INTO audit_logs (...) VALUES (...)`,
  [/* params */]
);
```

**Race Condition Scenario:**
```
Time    Thread A                        Thread B
----    --------                        --------
T1      SELECT prev hash (returns X)
T2                                      SELECT prev hash (returns X)
T3      Calculate hash (X + data_A)
T4                                      Calculate hash (X + data_B)
T5      INSERT with prev_hash = X
T6                                      INSERT with prev_hash = X  ← BROKEN CHAIN!

Result: Two logs with same previous_hash → chain fork
```

#### Impact

**Tamper Detection:**
- Chain integrity compromised
- Cannot reliably detect if logs were modified/deleted
- False positives when verifying chain

**Compliance:**
- Audit trail reliability questioned
- May not meet "tamper-evident" requirements

**Production Risk:**
- More likely under high load (concurrent users)
- Silent failure (no errors, just broken chain)

#### Files to Modify

1. `apps/backend/src/database/auth-repositories.ts` (AuditService.logAccess method)

#### Implementation Steps

**Step 1**: Use database transaction with table lock

**BEFORE (BROKEN):**
```typescript
async logAccess(
  userId: string,
  resource: string,
  action: string,
  details?: any
): Promise<void> {
  const user = await this.findById(userId);
  if (!user) {
    throw new Error('User not found for audit logging');
  }

  // Get previous hash (NO LOCK - RACE CONDITION)
  const prevHashResult = await query(
    'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
    [user.organization_id]
  );
  const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

  // Calculate hash
  const eventData = JSON.stringify({ userId, action, resource, timestamp: new Date() });
  const currentHash = crypto.createHash('sha256').update(eventData + previousHash).digest('hex');

  // Insert (RACE CONDITION)
  await query(
    `INSERT INTO audit_logs (...) VALUES (...)`,
    [/* params */]
  );
}
```

**AFTER (FIXED):**
```typescript
async logAccess(
  userId: string,
  resource: string,
  action: string,
  details?: any
): Promise<void> {
  const user = await this.findById(userId);
  if (!user) {
    throw new Error('User not found for audit logging');
  }

  // ✅ Use transaction with advisory lock
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ✅ Acquire advisory lock for this organization's audit chain
    // This ensures only one audit log can be inserted at a time per organization
    const lockId = hashStringToInt(user.organization_id);  // Convert UUID to integer
    await client.query('SELECT pg_advisory_xact_lock($1)', [lockId]);

    // Get previous hash (now protected by lock)
    const prevHashResult = await client.query(
      'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
      [user.organization_id]
    );
    const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

    // Calculate hash with fixed timestamp
    const timestamp = new Date().toISOString();
    const eventData = JSON.stringify({
      userId,
      userRole: user.role,
      userEmail: user.email,
      action,
      resourceType: resource,
      resourceId: details?.resourceId,
      organizationId: user.organization_id,
      timestamp,
      previousHash
    });
    const currentHash = crypto.createHash('sha256').update(eventData).digest('hex');

    // Insert with hash (protected by lock)
    await client.query(
      `INSERT INTO audit_logs (
        user_id, user_role, user_email, action, resource_type, resource_id,
        organization_id, contains_phi, status, ip_address, user_agent,
        log_hash, previous_log_hash, risk_level, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        userId,
        user.role,
        user.email,
        action,
        resource,
        details?.resourceId || null,
        user.organization_id,
        details?.containsPHI ?? true,
        details?.status || 'SUCCESS',
        details?.ipAddress || null,
        details?.userAgent || null,
        currentHash,
        previousHash,
        details?.riskLevel || 'MEDIUM',
        timestamp  // ✅ Use same timestamp as in hash
      ]
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();  // ✅ Release advisory lock
  }
}
```

**Step 2**: Add helper function to convert UUID to integer for advisory lock

```typescript
/**
 * Convert a string (UUID) to a 32-bit integer for pg_advisory_lock
 * Uses consistent hashing to ensure same UUID always gets same lock ID
 */
function hashStringToInt(str: string): number {
  const hash = crypto.createHash('md5').update(str).digest();
  // Take first 4 bytes and convert to signed 32-bit integer
  return hash.readInt32BE(0);
}
```

**Alternative: Use SERIALIZABLE isolation level** (simpler but slower):

```typescript
await client.query('BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE');
// ... rest of code ...
```

**Note**: Advisory locks are preferred because they're faster and more explicit about intent.

#### Testing

1. **Test single insert still works**:
   ```sql
   -- Insert should succeed
   -- Verify log_hash and previous_log_hash are set correctly
   ```

2. **Test concurrent inserts** (requires load testing):
   ```javascript
   // Load test script
   const promises = [];
   for (let i = 0; i < 100; i++) {
     promises.push(auditService.logAccess(userId, 'PATIENT', 'VIEW', {}));
   }
   await Promise.all(promises);

   // Verify: All 100 logs have unique log_hash
   // Verify: Chain is intact (each previous_log_hash matches previous log's log_hash)
   ```

3. **Verify chain integrity**:
   ```sql
   -- Query to verify hash chain integrity
   WITH chain AS (
     SELECT
       id,
       log_hash,
       previous_log_hash,
       LAG(log_hash) OVER (ORDER BY created_at) as expected_prev_hash,
       created_at
     FROM audit_logs
     WHERE organization_id = 'some-org-id'
     ORDER BY created_at
   )
   SELECT * FROM chain
   WHERE previous_log_hash != COALESCE(expected_prev_hash, 'GENESIS');

   -- Should return 0 rows (no broken chain)
   ```

#### Acceptance Criteria

- [ ] `logAccess()` uses database transaction with advisory lock
- [ ] Hash calculation includes all relevant fields
- [ ] Same timestamp used in hash and database insert
- [ ] Concurrent inserts don't break chain (verified with load test)
- [ ] Chain verification query returns 0 broken links
- [ ] All tests still pass (`npm run test:all`)
- [ ] Performance acceptable under load

---

## Medium Priority Issues

These issues impact **consistency, quality, and maintainability** but are not immediate security risks.

---

### MEDIUM #1: Action Type Inconsistencies

**Severity**: ⚠️ **MEDIUM**
**Impact**: Consistency, Query Complexity
**Effort**: 4 hours

#### Problem Description

The `AuditAction` enum defines both **generic actions** (CREATE, UPDATE, DELETE) and **specific actions** (PATIENT_CREATED, ROM_SESSION_CREATED), but:
- Most resolvers use **generic actions**
- Specific actions are **never used** in the codebase
- Creates confusion about which to use

**Current Enum:**
```typescript
export enum AuditAction {
  // Generic (USED)
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  VIEW = 'VIEW',
  LIST = 'LIST',
  SEARCH = 'SEARCH',

  // Specific (NEVER USED)
  PATIENT_CREATED = 'PATIENT_CREATED',
  PATIENT_ACCESSED = 'PATIENT_ACCESSED',
  PATIENT_UPDATED = 'PATIENT_UPDATED',
  ROM_SESSION_CREATED = 'ROM_SESSION_CREATED',
  CASE_CREATED = 'CASE_CREATED',
  // ... etc
}
```

#### Impact

- **Query Complexity**: Must search for both `CREATE` and `PATIENT_CREATED` to find all patient creations
- **Inconsistency**: Developers unsure which to use
- **Maintenance**: Unused enum values clutter codebase

#### Solution

**Option 1 (Recommended)**: Standardize on GENERIC actions
```typescript
export enum AuditAction {
  // Read operations
  VIEW = 'VIEW',
  LIST = 'LIST',
  SEARCH = 'SEARCH',
  EXPORT = 'EXPORT',

  // Write operations
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',

  // Auth operations
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  LOGIN_FAILED = 'LOGIN_FAILED',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  MFA_ENABLED = 'MFA_ENABLED',
  MFA_DISABLED = 'MFA_DISABLED',
}
```

**Usage:**
```typescript
// Query: "What did this user do?"
SELECT action, resource_type, resource_id FROM audit_logs WHERE user_id = '...';

// Results:
// CREATE, PATIENT, patient-123
// UPDATE, CASE, case-456
// DELETE, MEDICATION, med-789
```

**Implementation:**
1. Remove unused specific actions from `AuditAction` enum
2. Verify all resolvers use generic actions (they already do)
3. Update documentation

---

### MEDIUM #2: Risk Levels Not Contextual

**Severity**: ⚠️ **MEDIUM**
**Impact**: Compliance, Security Monitoring
**Effort**: 6 hours

#### Problem Description

Risk levels are currently **static** based on method used:
- `logAccess()` always uses `RiskLevel.LOW`
- `logCreate()/logUpdate()` always use `RiskLevel.MEDIUM`
- `logDelete()` always uses `RiskLevel.HIGH`

But **context matters**:
- Viewing 1 patient = LOW risk
- Listing 1000 patients = HIGH risk (bulk access)
- Creating normal allergy = MEDIUM risk
- Creating high-criticality allergy = HIGH risk

#### Solution

Create contextual risk assessment function:

```typescript
/**
 * Calculate risk level based on action, resource type, and context
 */
function calculateRiskLevel(
  action: AuditAction | string,
  resourceType: ResourceType | string,
  details?: Record<string, any>
): RiskLevel {
  // DELETE operations are always HIGH risk
  if (action === AuditAction.DELETE) {
    return RiskLevel.HIGH;
  }

  // EXPORT operations are always HIGH risk
  if (action === AuditAction.EXPORT) {
    return RiskLevel.HIGH;
  }

  // Bulk operations (> 100 records) are HIGH risk
  if (details?.count && details.count > 100) {
    return RiskLevel.HIGH;
  }

  // PHI resources
  const phiResources = [
    ResourceType.PATIENT,
    ResourceType.ALLERGY_INTOLERANCE,
    ResourceType.MEDICATION,
    ResourceType.CASE,
  ];

  if (phiResources.includes(resourceType as ResourceType)) {
    // High-criticality allergies = HIGH risk
    if (resourceType === ResourceType.ALLERGY_INTOLERANCE && details?.criticality === 'high') {
      return RiskLevel.HIGH;
    }

    // VIEW of PHI = MEDIUM risk (access tracking)
    if (action === AuditAction.VIEW) {
      return RiskLevel.MEDIUM;
    }

    // CREATE/UPDATE of PHI = MEDIUM risk
    if (action === AuditAction.CREATE || action === AuditAction.UPDATE) {
      return RiskLevel.MEDIUM;
    }
  }

  // Non-PHI resources (exercises, organizations)
  return RiskLevel.LOW;
}
```

**Implementation:**
1. Add `calculateRiskLevel()` function to `audit-logger.ts`
2. Update all `AuditLogger` methods to use it
3. Pass `count` in details for list operations
4. Pass `criticality` for allergy operations

---

### MEDIUM #3: Details Object Inconsistencies

**Severity**: ⚠️ **MEDIUM**
**Impact**: Audit Analysis, Reporting
**Effort**: 4 hours

#### Problem Description

The `details` object structure varies across resolvers, making audit log analysis harder.

**Current Inconsistencies:**
```typescript
// patients: Good - includes name
{ firstName: "John", lastName: "Doe" }

// medications: Redundant - includes resourceType
{ resourceType: 'MEDICATION', patientId: "...", medication: "..." }

// exercises: Minimal
{ action: 'deleted' }

// cases: Good - includes diagnosis
{ patientId: "...", diagnosis: "..." }
```

#### Solution

Define standard `AuditDetails` interface:

```typescript
interface AuditDetails {
  // List operations
  listType?: string;           // e.g., "myPatients", "activeAllergies"
  count?: number;              // Number of results
  filters?: Record<string, any>;  // Applied filters

  // Changes
  updatedFields?: string[];    // For UPDATE operations
  oldValue?: any;              // For critical changes
  newValue?: any;              // For critical changes

  // Related resources
  patientId?: string;
  clinicianId?: string;
  caseId?: string;

  // Resource-specific
  criticality?: string;        // For allergies
  diagnosis?: string;          // For cases
  reason?: string;             // For cancellations/deletions

  // Status changes
  action?: string;             // e.g., "closed", "stopped", "resolved"

  // Request metadata (added in Critical #2)
  ipAddress?: string;
  userAgent?: string;
}
```

**Implementation:**
1. Define `AuditDetails` interface in `audit-logger.ts`
2. Update all resolver calls to match interface
3. Document expected fields per action type

---

### MEDIUM #4: Exercise Delete Uses UPDATE

**Severity**: ⚠️ **MEDIUM**
**Impact**: Incorrect Risk Level, Misleading Audit Trail
**Effort**: 1 hour

#### Problem Description

The exercise `deleteExercise` mutation logs as UPDATE instead of DELETE:

```typescript
// exercise.resolvers.ts line 308
await AuditLogger.logUpdate(user, ResourceType.EXERCISE, id, { action: 'deleted' });
// Should be:
await AuditLogger.logDelete(user, ResourceType.EXERCISE, id);
```

#### Solution

**File**: `apps/backend/src/domains/exercises/exercise.resolvers.ts`

**Change:**
```typescript
// BEFORE
deleteExercise: async (_parent, { id }, context: GuardContext) => {
  requireStaff(context);
  const orgId = getOrganizationId(context);
  const user = context.user;

  await exerciseRepository.delete(id, orgId);

  if (user) {
    await AuditLogger.logUpdate(user, ResourceType.EXERCISE, id, { action: 'deleted' });
  }

  return { success: true };
},

// AFTER
deleteExercise: async (_parent, { id }, context: GuardContext) => {
  requireStaff(context);
  const orgId = getOrganizationId(context);
  const user = context.user;

  await exerciseRepository.delete(id, orgId);

  if (user) {
    await AuditLogger.logDelete(user, ResourceType.EXERCISE, id);  // ✅ Changed
  }

  return { success: true };
},
```

---

### MEDIUM #5: No SEARCH Action Logging

**Severity**: ⚠️ **MEDIUM**
**Impact**: Cannot Distinguish Search from List
**Effort**: 4 hours

#### Problem Description

Only `searchExercises` uses `AuditAction.SEARCH`. All other search/filter queries use `LIST`, making it impossible to distinguish:
- Listing all patients (normal workflow)
- Searching for specific patient by name (targeted access)

#### Solution

Identify all search operations and change from `LIST` to `SEARCH`:

**Pattern:**
```typescript
// If resolver has searchTerm, name filter, or other search criteria
// Use SEARCH instead of LIST

searchPatients: async (_parent, { searchTerm }, context: GuardContext) => {
  const user = requireAuth(context);
  const orgId = getOrganizationId(context);

  const patients = await patientRepository.searchByName(searchTerm, orgId);

  await AuditLogger.logList(
    user,
    ResourceType.PATIENT,
    AuditAction.SEARCH,  // ✅ Use SEARCH, not LIST
    {
      searchTerm,
      count: patients.length,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    }
  );

  return patients;
}
```

**Implementation:**
1. Identify all search operations (by name, filters, etc.)
2. Change from `AuditAction.LIST` to `AuditAction.SEARCH`
3. Include search criteria in details

---

## Low Priority Issues

These are **future enhancements** or **nice-to-haves** that can be deferred to backlog.

---

### LOW #1: No EXPORT Logging

**Severity**: ⚠️ **LOW**
**Impact**: Future Risk (No Export Features Yet)
**Effort**: 2 hours

#### Description

No data export functionality implemented yet. When added, must include audit logging.

#### Solution

When implementing export features:
```typescript
exportPatients: async (_parent, { format, filters }, context: GuardContext) => {
  const user = requireStaff(context);
  const orgId = getOrganizationId(context);

  const patients = await patientRepository.findByFilters(filters, orgId);
  const exportData = formatAs(patients, format);  // CSV, PDF, etc.

  // ✅ Log export with HIGH risk
  await AuditLogger.log({
    user,
    action: AuditAction.EXPORT,
    resourceType: ResourceType.PATIENT,
    resourceId: undefined,
    details: {
      format,
      filters,
      count: patients.length,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    },
    containsPHI: true,
    riskLevel: RiskLevel.HIGH,  // Export = HIGH risk
    status: 'SUCCESS',
  });

  return exportData;
}
```

---

### LOW #2: No Bulk Operation Logging

**Severity**: ⚠️ **LOW**
**Impact**: Future Risk (No Bulk Ops Yet)
**Effort**: 4 hours

#### Description

No bulk operations (batch delete, bulk update) implemented yet. When added, need special logging.

#### Solution

For bulk operations, log both summary and details:

```typescript
bulkDeleteMedications: async (_parent, { medicationIds }, context: GuardContext) => {
  const user = requireStaff(context);
  const orgId = getOrganizationId(context);

  // Delete all
  await medicationRepository.deleteMany(medicationIds, orgId);

  // ✅ Log summary (HIGH risk due to bulk)
  await AuditLogger.log({
    user,
    action: 'BULK_DELETE',
    resourceType: ResourceType.MEDICATION,
    resourceId: undefined,
    details: {
      count: medicationIds.length,
      medicationIds,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    },
    containsPHI: true,
    riskLevel: RiskLevel.HIGH,
    status: 'SUCCESS',
  });

  // ✅ Optional: Log each individual deletion (if feasible)
  for (const id of medicationIds) {
    await AuditLogger.logDelete(user, ResourceType.MEDICATION, id);
  }

  return { success: true, count: medicationIds.length };
}
```

---

### LOW #3: Auth Resolvers Don't Log

**Severity**: ⚠️ **LOW**
**Impact**: Acceptable (Delegated to Service Layer)
**Effort**: 0 hours

#### Description

Auth mutations (`authenticate`, `refreshToken`, `logout`, `changePassword`) don't log in resolvers, but delegate to `HIPAAAuthService` which has its own logging.

#### Assessment

**Acceptable pattern** - auth logging is centralized in service layer. After fixing Critical #4 (Auth Service Inconsistency), this becomes a non-issue.

---

## Implementation Plan

### Recommended Approach: Phased Implementation

Implement in priority order over 3 weeks, with testing and code review at each phase.

---

### Phase 1: Critical Security Gaps (Week 1)

**Goal**: Fix the 3 most critical HIPAA compliance and security issues

**Tasks:**
1. **CRITICAL #1**: Authorization Failures NOT Logged (2 hours)
2. **CRITICAL #2**: IP Addresses NOT Captured (8 hours)
3. **CRITICAL #3**: Validation Errors NOT Logged (4 hours)

**Deliverables:**
- Authorization failures logged to `audit_logs`
- IP addresses captured for all operations
- Validation errors logged for all mutations

**Testing:**
- Unit tests for auth guard logging
- Integration tests for IP capture
- Manual testing of validation logging

**Total Effort**: 14 hours (~2 days)

---

### Phase 2: Remaining Critical Issues (Week 2)

**Goal**: Fix auth consistency and hash chain integrity

**Tasks:**
1. **CRITICAL #4**: Auth Service Inconsistency (6 hours)
2. **CRITICAL #5**: Hash Chain Race Condition (12 hours)

**Deliverables:**
- Auth service uses standard `AuditLogger`
- Hash chain protected from race conditions

**Testing:**
- Auth flow integration tests
- Load testing for hash chain
- Chain verification script

**Total Effort**: 18 hours (~2.5 days)

---

### Phase 3: Medium Priority Improvements (Week 3)

**Goal**: Improve consistency and quality

**Tasks:**
1. **MEDIUM #1**: Action Type Inconsistencies (4 hours)
2. **MEDIUM #2**: Risk Levels Not Contextual (6 hours)
3. **MEDIUM #3**: Details Object Inconsistencies (4 hours)
4. **MEDIUM #4**: Exercise Delete Uses UPDATE (1 hour)
5. **MEDIUM #5**: No SEARCH Action Logging (4 hours)

**Deliverables:**
- Clean `AuditAction` enum
- Contextual risk assessment
- Standardized details structure
- SEARCH action used appropriately

**Testing:**
- Regression tests
- Audit log query validation

**Total Effort**: 19 hours (~2.5 days)

---

### Phase 4: Backlog (Future)

**Tasks:**
1. **LOW #1**: EXPORT logging (when export features added)
2. **LOW #2**: Bulk operation logging (when bulk ops added)

**Total Effort**: 6 hours (~1 day)

---

## Detailed Implementation Steps

### Week 1, Day 1: Authorization Failure Logging

**Estimated Time**: 2 hours

#### Step-by-Step

1. **Read current implementation** (15 min):
   ```bash
   cat apps/backend/src/domains/shared/organization-guard.ts
   cat apps/backend/src/domains/shared/audit-logger.ts
   ```

2. **Verify `logFailure()` exists** (5 min):
   - If not, add it to `audit-logger.ts` (see Critical #1)

3. **Update `requireAuth()`** (20 min):
   - Add audit logging before throwing error
   - Test with curl (no auth header)
   - Verify audit log entry created

4. **Update `requireStaff()`** (20 min):
   - Add audit logging before throwing error
   - Test with PATIENT user accessing staff query
   - Verify audit log entry created

5. **Update `requireAdmin()`** (20 min):
   - Add audit logging before throwing error
   - Test with non-admin accessing admin query
   - Verify audit log entry created

6. **Run tests** (30 min):
   ```bash
   npm run test:all
   npm run build:backend
   ```

7. **Manual verification** (10 min):
   ```sql
   SELECT * FROM audit_logs WHERE status = 'FAILURE' ORDER BY created_at DESC LIMIT 10;
   ```

---

### Week 1, Day 1-2: IP Address Capture

**Estimated Time**: 8 hours

#### Step-by-Step

1. **Update Apollo Server context** (30 min):
   - Modify `apps/backend/src/main.ts`
   - Add `ipAddress`, `userAgent`, `endpoint` to context
   - Restart server and verify context populated

2. **Update `GuardContext` interface** (15 min):
   - Modify `apps/backend/src/domains/shared/organization-guard.ts`
   - Add new fields to interface
   - Run TypeScript compilation

3. **Update `AuditLogParams` interface** (15 min):
   - Modify `apps/backend/src/domains/shared/audit-logger.ts`
   - Add `ipAddress`, `userAgent` fields

4. **Update `AuditLogger.log()` method** (30 min):
   - Extract IP/UserAgent from params
   - Pass to `auditService.logAccess()`

5. **Update `AuditService.logAccess()` method** (30 min):
   - Extract IP/UserAgent from details
   - Insert into database

6. **Update ALL resolver files** (4 hours):
   - 8 files × 30 min each
   - Add IP/UserAgent to all `AuditLogger` calls
   - Pattern: `{ ...details, ipAddress: context.ipAddress, userAgent: context.userAgent }`

7. **Run tests** (1 hour):
   ```bash
   npm run test:all
   npm run build:backend
   ```

8. **Manual verification** (30 min):
   ```bash
   # Make authenticated request
   curl -X POST http://localhost:4000/graphql \
     -H "Authorization: Bearer <token>" \
     -H "User-Agent: TestBot/1.0" \
     -d '{"query":"{ patients { id } }"}'

   # Verify audit log
   SELECT ip_address, user_agent FROM audit_logs ORDER BY created_at DESC LIMIT 1;
   ```

---

### Week 1, Day 2-3: Validation Error Logging

**Estimated Time**: 4 hours

#### Step-by-Step

1. **Add ZodError import** (15 min):
   - Add to all 8 resolver files

2. **Update patient mutations** (30 min):
   - Wrap validation in try/catch
   - Log validation failures
   - Test with invalid input

3. **Update case mutations** (30 min):
   - Same pattern as patients

4. **Update appointment mutations** (30 min):
   - Same pattern

5. **Update exercise mutations** (30 min):
   - Same pattern

6. **Update allergy mutations** (30 min):
   - Same pattern

7. **Update medication mutations** (30 min):
   - Same pattern

8. **Update exercise prescription mutations** (30 min):
   - Same pattern

9. **Run tests** (30 min):
   ```bash
   npm run test:all
   npm run build:backend
   ```

10. **Manual verification** (15 min):
    ```graphql
    mutation {
      createPatient(input: { firstName: "", email: "invalid" }) { id }
    }
    ```
    Verify audit log with `status='FAILURE'`

---

### Week 2: Auth Service & Hash Chain

**Estimated Time**: 18 hours

Follow detailed steps in Critical #4 and Critical #5 sections above.

---

### Week 3: Medium Priority Improvements

**Estimated Time**: 19 hours

Follow detailed steps in Medium #1-5 sections above.

---

## Testing & Verification

### Unit Tests

**What to Test:**
- Auth guard logging (authentication/authorization failures)
- IP address extraction from context
- Validation error logging
- Risk level calculation
- Hash chain integrity

**Example Test:**
```typescript
// Test authorization failure logging
describe('requireStaff', () => {
  it('should log authorization failure when patient tries to access', async () => {
    const context = {
      user: { id: '123', role: 'PATIENT', email: 'patient@test.com', organization_id: 'org-1' },
      ipAddress: '1.2.3.4',
      userAgent: 'TestAgent',
    };

    // Should throw
    expect(() => requireStaff(context)).toThrow(AuthorizationError);

    // Should log to audit_logs
    const logs = await query('SELECT * FROM audit_logs WHERE status = $1 ORDER BY created_at DESC LIMIT 1', ['FAILURE']);
    expect(logs.rows[0].action).toBe('VIEW');
    expect(logs.rows[0].status).toBe('FAILURE');
    expect(logs.rows[0].risk_level).toBe('high');
  });
});
```

---

### Integration Tests

**What to Test:**
- End-to-end GraphQL requests with audit logging
- IP address captured from real HTTP requests
- Validation failures create audit logs
- Auth failures create audit logs

**Example Test:**
```typescript
describe('GraphQL Audit Logging Integration', () => {
  it('should capture IP address for authenticated requests', async () => {
    const response = await request(app)
      .post('/graphql')
      .set('Authorization', `Bearer ${validToken}`)
      .set('User-Agent', 'IntegrationTest/1.0')
      .send({ query: '{ patients { id } }' });

    expect(response.status).toBe(200);

    // Verify audit log
    const logs = await query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 1');
    expect(logs.rows[0].ip_address).toBe('::ffff:127.0.0.1');  // Localhost in IPv6 format
    expect(logs.rows[0].user_agent).toBe('IntegrationTest/1.0');
  });
});
```

---

### Manual Testing

**Test Cases:**

1. **Authorization Failure**:
   ```bash
   # No token
   curl http://localhost:4000/graphql -d '{"query":"{ patients { id } }"}'
   # Expected: 401 error + audit log with status=FAILURE
   ```

2. **IP Address Capture**:
   ```bash
   # With token
   curl -H "Authorization: Bearer <token>" -H "User-Agent: TestBot" http://localhost:4000/graphql -d '{"query":"{ patients { id } }"}'
   # Expected: Success + audit log with ip_address and user_agent
   ```

3. **Validation Error**:
   ```graphql
   mutation {
     createPatient(input: { firstName: "" }) { id }
   }
   # Expected: Validation error + audit log with status=FAILURE
   ```

4. **Hash Chain Integrity**:
   ```sql
   -- Run after several audit logs created
   WITH chain AS (
     SELECT
       id,
       log_hash,
       previous_log_hash,
       LAG(log_hash) OVER (ORDER BY created_at) as expected_prev_hash
     FROM audit_logs
     WHERE organization_id = 'test-org-id'
   )
   SELECT * FROM chain
   WHERE previous_log_hash != COALESCE(expected_prev_hash, 'GENESIS');

   -- Expected: 0 rows (chain intact)
   ```

---

### Load Testing (Hash Chain)

**Script:**
```javascript
// load-test-hash-chain.js
const { pool } = require('./apps/backend/src/database/db');
const { AuditService } = require('./apps/backend/src/database/auth-repositories');

async function runLoadTest() {
  const auditService = new AuditService();
  const userId = 'test-user-id';

  console.log('Starting load test: 100 concurrent audit logs...');

  const promises = [];
  for (let i = 0; i < 100; i++) {
    promises.push(
      auditService.logAccess(userId, 'PATIENT', 'VIEW', { test: `concurrent-${i}` })
    );
  }

  await Promise.all(promises);

  console.log('Load test complete. Verifying chain integrity...');

  // Verify chain
  const result = await pool.query(`
    WITH chain AS (
      SELECT
        id,
        log_hash,
        previous_log_hash,
        LAG(log_hash) OVER (ORDER BY created_at) as expected_prev_hash
      FROM audit_logs
      WHERE user_id = $1
    )
    SELECT COUNT(*) as broken_links FROM chain
    WHERE previous_log_hash != COALESCE(expected_prev_hash, 'GENESIS')
  `, [userId]);

  const brokenLinks = parseInt(result.rows[0].broken_links);

  if (brokenLinks === 0) {
    console.log('✅ Chain integrity verified: 0 broken links');
  } else {
    console.error(`❌ Chain integrity FAILED: ${brokenLinks} broken links`);
    process.exit(1);
  }
}

runLoadTest();
```

**Run:**
```bash
node load-test-hash-chain.js
```

---

## Acceptance Criteria

### Phase 1: Critical Security Gaps

- [ ] Authorization failures logged with `status='FAILURE'`, `risk_level='high'`
- [ ] IP addresses captured for all audit logs (non-NULL)
- [ ] User agents captured for all audit logs (non-NULL)
- [ ] Validation errors logged with field-level details
- [ ] All tests pass (`npm run test:all`)
- [ ] TypeScript compiles (`npm run build:backend`)
- [ ] Manual testing confirms all 3 issues fixed

---

### Phase 2: Remaining Critical Issues

- [ ] Auth service uses standard `AuditLogger.log()`
- [ ] `logSecurityEvent()` removed (if unused)
- [ ] Auth logs have same format as domain logs
- [ ] Hash chain uses advisory locks
- [ ] Load test shows 0 broken chain links
- [ ] All tests pass
- [ ] TypeScript compiles

---

### Phase 3: Medium Priority Improvements

- [ ] `AuditAction` enum cleaned up (unused values removed)
- [ ] Risk levels calculated contextually
- [ ] Bulk operations (>100 records) marked as HIGH risk
- [ ] Details objects follow standard structure
- [ ] Exercise delete uses `logDelete()` not `logUpdate()`
- [ ] SEARCH action used for search operations
- [ ] All tests pass
- [ ] TypeScript compiles

---

## Appendix: Code Examples

### Complete Example: Patient Create Mutation

This example shows all improvements applied:

```typescript
// apps/backend/src/domains/patients/patient.resolvers.ts
import { ZodError } from 'zod';
import { CreatePatientSchema } from '@physio-ai/utils';
import { patientRepository } from './patient.repository';
import { requireStaff, getOrganizationId, getUserId, GuardContext } from '../shared/organization-guard';
import { AuditLogger, ResourceType, AuditAction } from '../shared/audit-logger';

export const patientResolvers = {
  Mutation: {
    createPatient: async (
      _parent: unknown,
      args: { input: CreatePatientInput },
      context: GuardContext
    ) => {
      requireStaff(context);  // ✅ Logs authorization failure if needed (Critical #1)
      const orgId = getOrganizationId(context);
      const userId = getUserId(context);
      const user = context.user;

      try {
        // ✅ Wrapped in try/catch for validation error logging (Critical #3)
        const validatedInput = CreatePatientSchema.parse(args.input);

        const patient = await patientRepository.create(validatedInput, orgId, userId);

        if (user) {
          // ✅ Passes IP address and user agent (Critical #2)
          // ✅ Uses standardized details structure (Medium #3)
          await AuditLogger.logCreate(
            user,
            ResourceType.PATIENT,
            patient.id,
            {
              firstName: validatedInput.firstName,
              lastName: validatedInput.lastName,
              ipAddress: context.ipAddress,      // Critical #2
              userAgent: context.userAgent,      // Critical #2
            }
          );
        }

        return patient;
      } catch (error) {
        // ✅ Log validation failure (Critical #3)
        if (error instanceof ZodError && user) {
          await AuditLogger.logFailure(
            user,
            AuditAction.CREATE,
            ResourceType.PATIENT,
            '',
            `Validation failed: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`
          );
        }

        throw error;  // Re-throw for GraphQL error response
      }
    },
  },
};
```

---

### Complete Example: List Query with SEARCH

```typescript
// apps/backend/src/domains/patients/patient.resolvers.ts
export const patientResolvers = {
  Query: {
    searchPatients: async (
      _parent: unknown,
      args: { searchTerm: string },
      context: GuardContext
    ) => {
      requireAuth(context);  // ✅ Logs auth failure if needed (Critical #1)
      const orgId = getOrganizationId(context);
      const user = context.user;

      const patients = await patientRepository.searchByName(args.searchTerm, orgId);

      if (user) {
        // ✅ Uses SEARCH action (Medium #5)
        // ✅ Passes IP/UserAgent (Critical #2)
        // ✅ Uses contextual risk level (Medium #2) - will be HIGH if count > 100
        await AuditLogger.logList(
          user,
          ResourceType.PATIENT,
          AuditAction.SEARCH,  // ✅ SEARCH not LIST (Medium #5)
          {
            listType: 'search',
            searchTerm: args.searchTerm,
            count: patients.length,
            ipAddress: context.ipAddress,    // Critical #2
            userAgent: context.userAgent,    // Critical #2
          }
        );
      }

      return patients;
    },
  },
};
```

---

### Complete Example: Hash Chain with Advisory Lock

```typescript
// apps/backend/src/database/auth-repositories.ts
import crypto from 'crypto';
import { pool, query } from './db';

/**
 * Convert UUID to integer for advisory lock
 */
function hashStringToInt(str: string): number {
  const hash = crypto.createHash('md5').update(str).digest();
  return hash.readInt32BE(0);
}

export class AuditService {
  async logAccess(
    userId: string,
    resource: string,
    action: string,
    details?: any
  ): Promise<void> {
    const user = await this.findById(userId);
    if (!user) {
      throw new Error('User not found for audit logging');
    }

    // ✅ Use transaction with advisory lock (Critical #5)
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // ✅ Acquire advisory lock for this organization
      const lockId = hashStringToInt(user.organization_id);
      await client.query('SELECT pg_advisory_xact_lock($1)', [lockId]);

      // Get previous hash (protected by lock)
      const prevHashResult = await client.query(
        'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
        [user.organization_id]
      );
      const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

      // ✅ Calculate hash with all fields (Critical #5)
      const timestamp = new Date().toISOString();
      const eventData = JSON.stringify({
        userId,
        userRole: user.role,
        userEmail: user.email,
        action,
        resourceType: resource,
        resourceId: details?.resourceId,
        organizationId: user.organization_id,
        timestamp,
        previousHash
      });
      const currentHash = crypto.createHash('sha256').update(eventData).digest('hex');

      // Insert with all fields
      await client.query(
        `INSERT INTO audit_logs (
          user_id, user_role, user_email, action, resource_type, resource_id,
          organization_id, contains_phi, status, ip_address, user_agent,
          log_hash, previous_log_hash, risk_level, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          userId,
          user.role,
          user.email,
          action,
          resource,
          details?.resourceId || null,
          user.organization_id,
          details?.containsPHI ?? true,
          details?.status || 'SUCCESS',
          details?.ipAddress || null,    // ✅ Critical #2
          details?.userAgent || null,    // ✅ Critical #2
          currentHash,
          previousHash,
          details?.riskLevel || 'MEDIUM',
          timestamp
        ]
      );

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();  // ✅ Releases advisory lock
    }
  }
}
```

---

## Summary

This document provides a comprehensive plan to fix **13 identified issues** in the HIPAA audit logging system:

**Critical (Must Fix):**
1. Authorization failures not logged
2. IP addresses not captured
3. Validation errors not logged
4. Auth service inconsistency
5. Hash chain race condition

**Medium (Should Fix):**
6. Action type inconsistencies
7. Risk levels not contextual
8. Details object inconsistencies
9. Exercise delete uses UPDATE
10. No SEARCH action logging

**Low (Nice to Have):**
11. EXPORT logging (future)
12. Bulk operation logging (future)
13. Auth resolvers (acceptable delegation)

**Total Effort**: 57 hours (~3 weeks)

**Outcome**: HIPAA-compliant, secure, and consistent audit logging system with comprehensive coverage, proper tamper detection, and complete audit trail.

---

**Questions or Need Clarification?**

Contact the development team with any questions about this implementation plan.
