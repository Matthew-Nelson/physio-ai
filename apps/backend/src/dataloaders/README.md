# DataLoader Usage Guide

## Overview

DataLoaders are used to solve the N+1 query problem in GraphQL and ensure data isolation between requests. Each GraphQL request gets its own fresh set of DataLoaders.

## Where DataLoaders Are Created

**`createDataLoaders` is called on every GraphQL request** in `apps/backend/src/auth.ts`:

```typescript
export async function createGraphQLContext({ req }: { req: Request }) {
  const baseContext = await createHIPAAGraphQLContext({ req });
  const organizationId = baseContext.user?.organization_id || null;

  return {
    ...baseContext,
    db,
    loaders: createDataLoaders(organizationId), // ✅ Fresh per request
  };
}
```

This context function is used by Apollo Server in `apps/backend/src/main.ts`:

```typescript
expressMiddleware(server, {
  context: createGraphQLContext, // ✅ Called on every request
})
```

## Available DataLoaders

All DataLoaders are available via `context.loaders`:

- `context.loaders.users` - Load user records
- `context.loaders.patients` - Load patient records
- `context.loaders.cases` - Load case records
- `context.loaders.organizations` - Load organization records
- `context.loaders.exercisePrescriptions` - Load exercise prescription records
- `context.loaders.exercises` - Load exercise records

## Usage Patterns

### 1. Using FieldResolvers Helper (Recommended)

The easiest way to use DataLoaders is via the `FieldResolvers` helper:

```typescript
import { FieldResolvers } from '../shared/field-resolver-helpers';

export const patientResolvers = {
  Patient: {
    // Resolve assigned clinician using DataLoader
    assignedClinician: FieldResolvers.user('assignedClinicianId'),
    
    // Resolve organization
    organization: FieldResolvers.organization(),
  },
};
```

Available helpers:
- `FieldResolvers.user(foreignKeyField)` - Resolve user
- `FieldResolvers.organization(foreignKeyField)` - Resolve organization
- `FieldResolvers.patient(foreignKeyField)` - Resolve patient
- `FieldResolvers.case(foreignKeyField)` - Resolve case
- `FieldResolvers.exercise(foreignKeyField)` - Resolve exercise
- `FieldResolvers.exercisePrescription(foreignKeyField)` - Resolve exercise prescription

### 2. Direct DataLoader Usage

For custom resolvers, use DataLoaders directly:

```typescript
Patient: {
  assignedClinician: async (parent, _args, context) => {
    if (!parent.assignedClinicianId) return null;
    return context.loaders.users.load(parent.assignedClinicianId);
  }
}
```

### 3. Loading Multiple Items

DataLoader automatically batches multiple loads within the same request:

```typescript
// These will be batched into a single query
const user1 = await context.loaders.users.load('user-1');
const user2 = await context.loaders.users.load('user-2');
const user3 = await context.loaders.users.load('user-3');
```

## Security: Organization Isolation

DataLoaders enforce organization-level filtering for multi-tenancy:

- **Authenticated requests**: DataLoaders filter by the user's `organization_id`
- **Unauthenticated requests**: DataLoaders return `null` for all queries

This provides defense-in-depth security even if a resolver bug passes cross-org IDs.

## Validation

### Test Utilities

For testing DataLoader behavior, use the test utilities:

```typescript
import { validateDataLoaders, createTrackedDataLoaders } from '../tests/utils/dataloader-validation';

// Validate DataLoaders are present in context
describe('My Resolver', () => {
  it('should have DataLoaders in context', () => {
    const context = { loaders: createDataLoaders(orgId) };
    expect(() => validateDataLoaders(context)).not.toThrow();
  });
});

// Track usage statistics in tests
it('should batch requests', async () => {
  const loaders = createDataLoaders(orgId);
  const tracked = createTrackedDataLoaders(loaders);
  
  await Promise.all([
    tracked.users.load(userId1),
    tracked.users.load(userId2),
  ]);
  
  expect(tracked.stats.users.loads).toBe(2);
});
```

## Common Patterns

### ✅ Correct: Using FieldResolvers

```typescript
Patient: {
  assignedClinician: FieldResolvers.user('assignedClinicianId'),
}
```

### ✅ Correct: Direct DataLoader Usage

```typescript
Patient: {
  assignedClinician: async (parent, _args, context) => {
    return context.loaders.users.load(parent.assignedClinicianId);
  }
}
```

### ❌ Incorrect: Direct Database Query

```typescript
// DON'T DO THIS - causes N+1 queries
Patient: {
  assignedClinician: async (parent, _args, context) => {
    const result = await context.db.query(
      'SELECT * FROM users WHERE id = $1',
      [parent.assignedClinicianId]
    );
    return result.rows[0];
  }
}
```

### ❌ Incorrect: Old Pattern (context.dataloaders)

```typescript
// DON'T USE - outdated pattern
if (context.dataloaders?.organizationLoader) {
  return context.dataloaders.organizationLoader.load(id);
}
```

## How to Verify DataLoaders Are Working

1. **Check context creation**: Ensure `createGraphQLContext` calls `createDataLoaders`
2. **Check resolver usage**: Search for `context.loaders` in resolver files
3. **Use validation**: Add `validateDataLoaders(context)` in resolvers during development
4. **Monitor queries**: Check database logs - DataLoader usage should show batched queries
5. **Test N+1 prevention**: Query multiple related entities - should see single batched query

## Testing

### Running DataLoader Tests

Run the comprehensive DataLoader tests:

```bash
# Run all DataLoader tests
npm test -- dataloader

# Run integration tests specifically
npm test -- dataloader-integration

# Run with coverage
npm test -- --coverage dataloader
```

### Test Files

1. **`dataloader.test.ts`** - Unit tests for individual DataLoader functionality:
   - Basic loading and batching
   - Caching behavior
   - Organization isolation
   - N+1 prevention

2. **`dataloader-integration.test.ts`** - Integration tests for DataLoader usage:
   - Context integration verification
   - FieldResolvers integration
   - Validation utilities
   - Real-world usage patterns

### What the Tests Verify

The tests verify that:

✅ **DataLoaders are created correctly** - Fresh instances per request  
✅ **DataLoaders are available in context** - All required loaders present  
✅ **Batching works** - Multiple loads are combined into single queries  
✅ **Caching works** - Repeated loads return cached results  
✅ **Organization isolation** - Cross-org access is blocked  
✅ **FieldResolvers work** - Helper functions use DataLoaders correctly  
✅ **Validation utilities work** - Can detect missing or misconfigured loaders  
✅ **N+1 prevention** - Related entity loading is batched efficiently

## Troubleshooting

### DataLoaders not found in context

- Ensure `createGraphQLContext` is passed to `expressMiddleware` in `main.ts`
- Check that `createDataLoaders` is called in `createGraphQLContext`

### Data not being batched

- Ensure all loads happen within the same GraphQL request execution
- Check that you're using `context.loaders.*.load()` not direct database queries

### Cross-org data leaking

- DataLoaders automatically filter by `organizationId` when created
- Verify `organizationId` is correctly set in `createGraphQLContext`

