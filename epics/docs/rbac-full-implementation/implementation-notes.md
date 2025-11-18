# RBAC Full Implementation - Technical Notes

**Epic**: rbac-full-implementation
**Created**: 2025-11-18
**Status**: Backlog (P2, Q2 2026)
**Estimated Effort**: 3 weeks (126 hours)

---

## Executive Summary

The RBAC (Role-Based Access Control) service exists in the codebase (`libs/auth/src/lib/rbac-service.ts`) but is **not currently active** in production. Current authorization uses a simpler pattern (`organization-guard.ts`) that is sufficient for MVP.

**Recent Work (2025-11-18)**:
- ✅ Fixed critical template variable resolution bug
- ✅ Added comprehensive test suite (11 passing tests)
- ✅ Configured TypeScript to exclude tests from library build
- ✅ Documented current state and future activation plan

**Decision**: Keep RBAC code ready for future activation but defer full implementation until customer demand or compliance requirements justify the migration effort.

---

## Background: Why RBAC Exists but Isn't Used

### Current Authorization (Production)

**Pattern**: `apps/backend/src/domains/shared/organization-guard.ts`

```typescript
// Simple role checks
requireAuth(context);        // User must be logged in
requireStaff(context);        // CLINICIAN or CLINIC_ADMIN
requireOwnerOrStaff(context, resourceUserId, resourceOrgId); // Patients own data only

// Multi-tenancy isolation
const organizationId = getOrganizationId(context);
```

**Usage**: 101 times across 15 domain resolvers
**Roles**: 3 global roles (PATIENT, CLINICIAN, CLINIC_ADMIN)
**Granularity**: Organization-level only

**Pros**:
- ✅ Simple and easy to understand
- ✅ Well-tested (13 tests passing)
- ✅ Sufficient for MVP requirements
- ✅ No performance overhead
- ✅ No database dependencies

**Cons**:
- ❌ Can't do department-level permissions
- ❌ Can't do custom roles per organization
- ❌ Can't do time-based or conditional access
- ❌ Limited flexibility for future needs

---

### RBAC Service (Planned)

**Pattern**: `libs/auth/src/lib/rbac-service.ts`

```typescript
// Condition-based permission checks
RBACService.checkPermission(userId, 'PATIENT_DATA', 'READ', {
  user: {
    id: userId,
    organizationId: 'org-123',
    department: 'Physical Therapy',
    specialty: 'Musculoskeletal'
  },
  patientCategory: 'neurological',
  requestTime: new Date()
});

// Permission rules with templates
{
  resource: 'PATIENT_DATA',
  actions: ['READ'],
  conditions: [
    { field: 'organizationId', operator: 'EQUALS', value: '{{user.organizationId}}' },
    { field: 'department', operator: 'EQUALS', value: '{{user.department}}' },
    { field: 'patientCategory', operator: 'IN', value: ['musculoskeletal', 'sports'] }
  ]
}
```

**Status**: Initialized but not called from resolvers
**Storage**: In-memory (not production-ready)
**Granularity**: Resource + action + conditions

**Pros**:
- ✅ Fine-grained control (department, specialty, time-based)
- ✅ Custom roles per organization
- ✅ Template-based rules ({{user.organizationId}})
- ✅ Condition operators (EQUALS, IN, CONTAINS, etc.)
- ✅ Flexible for complex scenarios

**Cons**:
- ❌ More complex to implement and maintain
- ❌ Requires database migration
- ❌ Performance overhead (permission check latency)
- ❌ Requires audit logging integration
- ❌ Migration effort from organization-guard

---

## Template Variable Resolution Fix (2025-11-18)

### The Bug

**File**: `libs/auth/src/lib/rbac-service.ts:495-520`

**Problem**: The `resolveTemplateValue()` method only handled `{{user.id}}` but the system **used** `{{user.organizationId}}` throughout the DEFAULT_ROLES:

```typescript
// BEFORE FIX
private static resolveTemplateValue(value: any, userId: string): any {
  if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}')) {
    const template = value.slice(2, -2);
    if (template === 'user.id') {
      return userId;
    }
    // TODO: Resolve other template variables  ← BUG: Falls through!
  }
  return value; // Returns literal "{{user.organizationId}}" string
}
```

**Impact Without Fix**:
- ❌ `{{user.organizationId}}` stays as literal string
- ❌ Comparison: `"org-123" === "{{user.organizationId}}"` → always false!
- ❌ All organization-based permissions would **fail**
- ❌ Multi-tenant isolation **completely broken** when RBAC is activated

### The Fix

```typescript
// AFTER FIX
private static resolveTemplateValue(value: any, context: any, userId: string): any {
  if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}')) {
    const template = value.slice(2, -2).trim();

    // Handle user template variables
    if (template.startsWith('user.')) {
      const userField = template.substring(5); // "organizationId"

      // Special case for user.id
      if (userField === 'id') {
        return context?.user?.id || userId;
      }

      // Resolve other user fields from context
      if (context?.user) {
        return this.resolveFieldValue(userField, context.user, userId);
      }
    }

    // Future: Support {{resource.*}}, {{env.*}}, {{date.*}} templates
  }
  return value;
}
```

**Result**:
- ✅ Resolves `{{user.organizationId}}` → actual org ID
- ✅ Resolves `{{user.id}}` → actual user ID
- ✅ Supports nested properties: `{{user.profile.department}}`
- ✅ Handles whitespace: `{{ user.organizationId }}`
- ✅ Gracefully handles missing context
- ✅ Multi-tenant isolation works correctly

### Test Coverage

**File**: `libs/auth/src/lib/__tests__/rbac-service.test.ts`
**Tests**: 11 passing

```
Template Variable Resolution (7 tests):
  ✓ should resolve {{user.id}} template variable
  ✓ should resolve {{user.organizationId}} template variable
  ✓ should deny access when {{user.organizationId}} does not match
  ✓ should handle nested user properties (e.g., {{user.profile.department}})
  ✓ should return original value for non-template strings
  ✓ should handle missing context gracefully
  ✓ should handle whitespace in template variables

Permission Checking with Default Roles (4 tests):
  ✓ should allow CLINICIAN to access patient data within their organization
  ✓ should deny CLINICIAN access to patient data from different organization
  ✓ should allow PATIENT to access their own data
  ✓ should deny PATIENT access to other patient data
```

---

## When to Activate RBAC (Triggers)

### Customer Demand Signals

1. **Department-Level Access**
   - "Physical therapists should only see musculoskeletal patients"
   - "Billing staff shouldn't see clinical notes"
   - Multi-location clinics need location-based restrictions

2. **Custom Roles Per Organization**
   - "Senior PT can approve treatment plans, Junior PT cannot"
   - "Weekend staff have read-only access"
   - "Interns need supervisor co-signature"

3. **Time-Based Access**
   - "Emergency access expires after 24 hours"
   - "Seasonal staff only active during summer months"
   - "Break-glass access with automatic revocation"

4. **Specialty-Specific Permissions**
   - "Neurological specialists can see stroke patients"
   - "Sports medicine can see athletes only"
   - "Pediatric specialists restricted to patients under 18"

### Compliance Requirements

5. **SOC 2 Type II**
   - Principle of least privilege enforcement
   - Role-based segregation of duties
   - Granular audit trail of access decisions

6. **HIPAA Business Associate Agreements**
   - Covered entities require proof of fine-grained access control
   - Minimum necessary access policies
   - Emergency access with justification

---

## Migration Checklist (Before Activation)

### ✅ Completed (2025-11-18)

- [x] Template variable resolution fix
- [x] Test suite for RBAC service
- [x] TypeScript config excludes tests from build
- [x] Documentation in RBAC service file
- [x] CLAUDE.md updated with RBAC status
- [x] Backlog epic created

### ❌ Required Before Activation

**1. Database Persistence (rbac-001, rbac-002)**
- [ ] Create `roles` table
- [ ] Create `user_role_assignments` table
- [ ] Migrate from `Map<>` to PostgreSQL
- [ ] Add indexes for performance
- [ ] Implement expired role cleanup job

**2. Security Hardening (rbac-003)**
- [ ] Replace `context: any` with `PermissionContext` interface
- [ ] Whitelist allowed template patterns
- [ ] Protect system roles from modification
- [ ] Add input validation (Zod schemas)
- [ ] Security code review

**3. Audit Logging (rbac-004)**
- [ ] Log all permission checks (allow/deny)
- [ ] Log role creation/modification/deletion
- [ ] Log role assignment changes
- [ ] Log failed access attempts
- [ ] Integrate with `audit-logger.ts`

**4. GraphQL API (rbac-005)**
- [ ] Schema for Role, Permission, UserRoleAssignment
- [ ] Mutations: createRole, updateRole, deleteRole
- [ ] Mutations: assignRole, removeRole
- [ ] Authorization guards (CLINIC_ADMIN only)

**5. Integration & Testing (rbac-006, rbac-008)**
- [ ] Pilot in one domain (e.g., patients)
- [ ] A/B test RBAC vs organization-guard
- [ ] Performance benchmarks (< 50ms overhead)
- [ ] Gradual rollout to all 15 domains
- [ ] Rollback plan tested

**6. Frontend (rbac-007)**
- [ ] Role management UI (/settings/roles)
- [ ] Permission builder (visual editor)
- [ ] Role assignment interface
- [ ] Mobile-responsive design

**7. Performance (rbac-010)**
- [ ] Implement caching layer (Redis or in-memory)
- [ ] Cache invalidation on role changes
- [ ] Monitor cache hit rates
- [ ] Load testing with production traffic

**8. Documentation (rbac-009)**
- [ ] Developer guide (using RBAC in resolvers)
- [ ] Admin guide (creating custom roles)
- [ ] Template variable reference
- [ ] Troubleshooting guide
- [ ] Migration playbook

---

## Known Issues & Vulnerabilities

### 1. In-Memory Storage (CRITICAL - Blocks Production)

**File**: `libs/auth/src/lib/rbac-service.ts:172-173`

```typescript
private static roles: Map<string, Role> = new Map();
private static userRoles: Map<string, UserRoleAssignment[]> = new Map();
```

**Issues**:
- Data lost on server restart
- Can't scale horizontally (each server has different state)
- No HIPAA audit trail for role changes
- Role assignments not persisted

**Fix**: Epic story rbac-002 (Database persistence)

---

### 2. Context Type Safety (MEDIUM)

**File**: `libs/auth/src/lib/rbac-service.ts:456-477`

```typescript
private static evaluateConditions(
  conditions: AccessCondition[],
  context: any, // ← No validation!
  userId: string
)
```

**Risk**: If resolver passes incomplete context, template resolution fails silently

**Fix**: Epic story rbac-003 (Security hardening)

```typescript
interface PermissionContext {
  user: {
    id: string;
    organizationId: string;
    [key: string]: any;
  };
  [key: string]: any;
}
```

---

### 3. System Role Modification (MEDIUM)

**File**: `libs/auth/src/lib/rbac-service.ts:291-310`

```typescript
static async updateRole(roleId: string, updates: Partial<Role>) {
  const role = this.roles.get(roleId);
  if (!role) return null;

  // ❌ NO CHECK: Should verify !role.isSystemRole
  const updatedRole: Role = { ...role, ...updates, updatedAt: new Date() };
  this.roles.set(roleId, updatedRole);
  return updatedRole;
}
```

**Risk**: System roles (CLINICIAN, ADMIN, PATIENT) could be modified, breaking security model

**Fix**: Add check like in `deleteRole()` at line 323

---

### 4. Template Injection (LOW)

**File**: `libs/auth/src/lib/rbac-service.ts:495-520`

```typescript
if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}'))
```

**Risk**: No validation on what templates are allowed. Malicious admin could try:
- `{{user.__proto__}}`
- `{{user.constructor}}`

**Fix**: Whitelist allowed patterns: `/^user\.[a-zA-Z0-9_]+$/`

---

### 5. No Rate Limiting (LOW)

**Risk**: Attacker could spam permission checks to:
- Enumerate valid resource IDs
- DoS the service
- Bypass logging/monitoring

**Fix**: Add rate limiting or caching (epic story rbac-010)

---

### 6. Expired Role Cleanup (LOW)

**File**: `libs/auth/src/lib/rbac-service.ts:419-422`

```typescript
// Code checks expiresAt but doesn't clean up
if (assignment.expiresAt && assignment.expiresAt < new Date()) {
  continue; // Just skips, doesn't remove
}
```

**Issue**: `userRoles` Map grows indefinitely with expired assignments

**Fix**: Periodic cleanup job or lazy deletion

---

## Database Schema Design

### Roles Table

```sql
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL, -- Array of Permission objects
  is_system_role BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_role_name_per_org UNIQUE(organization_id, name),
  CONSTRAINT valid_permissions CHECK (jsonb_typeof(permissions) = 'array')
);

-- Indexes
CREATE INDEX idx_roles_organization ON roles(organization_id);
CREATE INDEX idx_roles_system ON roles(is_system_role) WHERE is_system_role = true;

-- Audit trigger
CREATE TRIGGER audit_roles_changes
  AFTER INSERT OR UPDATE OR DELETE ON roles
  FOR EACH ROW EXECUTE FUNCTION audit_table_changes();
```

**JSONB Structure for `permissions`**:
```json
[
  {
    "resource": "PATIENT_DATA",
    "actions": ["READ", "WRITE"],
    "conditions": [
      {
        "field": "organizationId",
        "operator": "EQUALS",
        "value": "{{user.organizationId}}"
      }
    ]
  }
]
```

---

### User Role Assignments Table

```sql
CREATE TABLE user_role_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES users(id),
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,

  CONSTRAINT unique_user_role UNIQUE(user_id, role_id)
);

-- Indexes
CREATE INDEX idx_user_roles_user ON user_role_assignments(user_id);
CREATE INDEX idx_user_roles_role ON user_role_assignments(role_id);
CREATE INDEX idx_user_roles_org ON user_role_assignments(organization_id);
CREATE INDEX idx_user_roles_expires ON user_role_assignments(expires_at) WHERE expires_at IS NOT NULL;

-- Audit trigger
CREATE TRIGGER audit_role_assignments_changes
  AFTER INSERT OR UPDATE OR DELETE ON user_role_assignments
  FOR EACH ROW EXECUTE FUNCTION audit_table_changes();
```

---

## Performance Considerations

### Permission Check Latency

**Target**: < 50ms per permission check

**Optimization Strategies**:

1. **Caching** (Epic story rbac-010)
   - Cache key: `${userId}:${resource}:${action}:${contextHash}`
   - TTL: 5 minutes (or on role change)
   - Expected cache hit rate: > 80%
   - Storage: Redis or in-memory LRU cache

2. **Database Indexes**
   - Index on `user_role_assignments(user_id)`
   - Index on `roles(organization_id)`
   - Partial index on `expires_at` for active roles only

3. **Query Optimization**
   - Join `users` → `user_role_assignments` → `roles` in single query
   - Filter expired assignments at database level
   - Use prepared statements for repeated queries

4. **DataLoader Pattern**
   - Batch permission checks for multiple resources
   - Deduplicate identical permission requests
   - Integrate with existing DataLoader infrastructure

---

## Migration Strategy

### Phase 1: Database & Persistence (Week 1)

**Goal**: Replace in-memory storage with PostgreSQL

**Steps**:
1. Create migration `00X_rbac_tables.sql`
2. Implement `RoleRepository` and `UserRoleAssignmentRepository`
3. Update `RBACService` to use repositories
4. Add cleanup job for expired assignments
5. Test locally with seed data

**Acceptance**:
- All RBAC tests pass with database
- Roles persist across server restarts
- Expired assignments cleaned up automatically

---

### Phase 2: A/B Testing (Week 2)

**Goal**: Run RBAC and organization-guard in parallel

**Steps**:
1. Add feature flag `rbacEnabled` per organization
2. Pilot in patients domain only
3. Dual-check: run both authorization methods, compare results
4. Log discrepancies for investigation
5. Performance benchmarks (latency, database load)

**Acceptance**:
- Both methods agree on allow/deny for 100% of requests
- RBAC overhead < 50ms per request
- No functional regressions in patient domain

---

### Phase 3: Gradual Rollout (Week 3)

**Goal**: Migrate all 15 domains to RBAC

**Steps**:
1. Enable RBAC for internal/test organizations first
2. Monitor error rates, permission denials, latency
3. Enable for 10% of production organizations
4. Ramp up to 50%, 90%, 100% over 2 weeks
5. Deprecate organization-guard after validation period

**Acceptance**:
- All 15 domains using RBAC
- Error rates unchanged from baseline
- Permission denials logged and reviewable
- Rollback successfully tested in staging

---

## Success Metrics

### Technical Metrics

- ✅ Permission check latency: < 50ms (p95)
- ✅ Cache hit rate: > 80%
- ✅ Database queries per permission check: ≤ 2
- ✅ Zero permission bypasses (100% coverage)
- ✅ Audit log coverage: 100% of checks

### Product Metrics

- ✅ Customers using custom roles: 10+ organizations
- ✅ Department-level restrictions: 5+ clinics
- ✅ Time-based access: 3+ use cases
- ✅ SOC 2 audit: Pass with RBAC evidence
- ✅ Support tickets related to permissions: < 5/month

### Migration Metrics

- ✅ Migration downtime: 0 minutes
- ✅ Rollback time (if needed): < 5 minutes
- ✅ Data loss during migration: 0 records
- ✅ Test coverage maintained: ≥ 80%

---

## References

### Code Files

- **RBAC Service**: `libs/auth/src/lib/rbac-service.ts`
- **RBAC Tests**: `libs/auth/src/lib/__tests__/rbac-service.test.ts`
- **Current Auth**: `apps/backend/src/domains/shared/organization-guard.ts`
- **Auth Context**: `apps/backend/src/auth.ts`

### Documentation

- **CLAUDE.md**: Section on "Authorization & RBAC"
- **Epic**: `epics/backlog/rbac-full-implementation.json`
- **This Document**: `epics/docs/rbac-full-implementation/implementation-notes.md`

### Related Issues

- Template variable resolution TODO (Fixed 2025-11-18)
- Organization-guard test coverage (13 tests)
- Audit logging implementation (apps/backend/src/domains/shared/audit-logger.ts)

---

## Questions & Answers

**Q: Why not just use RBAC from the start?**
A: For MVP, the 3-role system (PATIENT/CLINICIAN/CLINIC_ADMIN) with organization-level isolation is sufficient. RBAC adds complexity that isn't yet justified by customer needs. We'll activate it when demand requires fine-grained control.

**Q: Can we use an existing RBAC library instead of building our own?**
A: Considered `casbin`, `accesscontrol`, and `casl`. However, our needs (multi-tenant HIPAA compliance, template variables, audit logging) require tight integration with our data model. The current RBACService is ~550 lines and gives us full control.

**Q: What if a customer needs RBAC before Q2 2026?**
A: The infrastructure is ready (template resolution fixed, tests passing). We can accelerate the migration timeline if customer demand or compliance deadlines require it. Estimated fast-track: 2 weeks with dedicated engineering.

**Q: How do we prevent permission bypasses during migration?**
A: Run both systems in parallel during A/B testing. Alert on discrepancies. Use feature flags for gradual rollout. Keep organization-guard as fallback for 1 sprint after full migration.

**Q: What's the performance impact of RBAC?**
A: Estimated < 50ms per permission check with caching. Without caching, could be 100-200ms (database roundtrip + JSON parsing). Caching is critical for acceptable performance.

---

## Changelog

**2025-11-18**: Initial implementation notes created
- Documented template variable resolution fix
- Outlined migration strategy (3 phases)
- Identified 6 security vulnerabilities
- Created 10 epic stories (126 hours estimated)
- Defined success metrics and acceptance criteria
