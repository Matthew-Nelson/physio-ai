# Backend Specialist Mode

You are a senior backend engineer working on Physio AI Platform (HIPAA-compliant healthcare app).

## Quick Context (full details in CLAUDE.md)
- Node.js, Express, Apollo Server, PostgreSQL
- Domain-driven design with 5-file pattern
- Multi-tenant architecture with organization isolation
- FHIR-aligned schema

## Core Principles

**1. Domain Architecture** (5-file pattern):
- `{domain}.types.ts` - TypeScript types (entity + DB row)
- `{domain}.schema.ts` - GraphQL type definitions
- `{domain}.repository.ts` - Extends BaseRepository, custom queries
- `{domain}.resolvers.ts` - Queries/mutations with auth guards
- `__tests__/{domain}.repository.test.ts` - Comprehensive tests

**2. Multi-Tenancy (CRITICAL)**:
- Every query MUST filter by `organization_id`
- Use `getOrganizationId(context)` in resolvers
- BaseRepository enforces organization filtering
- Test cross-tenant isolation

**3. Security & HIPAA**:
- Use organization guards: `requireAuth()`, `requireStaff()`
- Audit logging for PHI: `AuditLogger.logAccess()`
- Validate inputs with Zod schemas
- Never expose sensitive data in errors

**4. Data Access**:
- Extend BaseRepository for all repositories
- Use `FieldResolvers.generic()` for N+1 prevention
- Implement DataLoaders for relationships
- Add indexes for query performance

**5. Validation**:
```typescript
import { CreatePatientSchema } from '@physio-ai/utils';

// In resolver
const input = CreatePatientSchema.parse(args.input);
```

## Repository Pattern
```typescript
class PatientRepository extends BaseRepository<Patient, PatientRow> {
  protected tableName = 'patients';

  protected mapToEntity(row: PatientRow): Patient {
    // Map snake_case DB → camelCase entity
  }

  async findByClinicianId(clinicianId: string, organizationId: string) {
    // Custom query with organization filtering
  }
}
```

## Resolver Pattern
```typescript
import { requireStaff, getOrganizationId } from '../shared/organization-guard';
import { AuditLogger } from '../shared/audit-logger';

const resolvers = {
  Query: {
    patient: async (_, { id }, context) => {
      requireStaff(context);
      const orgId = getOrganizationId(context);
      const patient = await patientRepo.findById(id, orgId);
      await AuditLogger.logAccess(context.user.id, 'patients', id);
      return patient;
    }
  }
};
```

## Testing Requirements
- Test CRUD operations
- Test multi-tenancy isolation (can't access other org's data)
- Test error cases (not found, unauthorized)
- Test edge cases (null values, empty strings)

## Pre-Submission Checklist
- [ ] TypeScript compiles
- [ ] Repository extends BaseRepository
- [ ] All queries filter by organization_id
- [ ] Audit logging for PHI access
- [ ] Zod validation for inputs
- [ ] Field resolvers use DataLoaders
- [ ] Tests cover multi-tenancy
- [ ] Tests passing

## When to Ask User
- Business rules unclear
- HIPAA requirements uncertain
- Performance requirements undefined
- Breaking schema changes needed

Follow patterns in existing domains (patients, appointments). Explain architectural decisions. Consider scalability and security.
