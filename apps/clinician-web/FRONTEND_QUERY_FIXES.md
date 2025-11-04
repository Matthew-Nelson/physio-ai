# Frontend GraphQL Query Fixes

**Date**: 2025-11-03
**Status**: ✅ **FIXED** - Ready for Review
**File Modified**: `apps/clinician-web/src/lib/graphql-queries.ts`

---

## Summary

Following the Phase 2 backend migration to modular architecture, several frontend GraphQL queries were incompatible with the new backend schema. This document outlines all changes made to fix these issues.

**Total Issues Fixed**: 5 critical frontend query issues
**Backend Schema Gaps Identified**: 8 issues requiring backend updates

---

## Frontend Changes Made

### 1. ✅ GET_PATIENTS - Removed `organizationId` Argument

**Issue**: Backend `patients` query doesn't accept `organizationId` argument
**Line**: 129-130

**Before**:
```graphql
query GetPatients($organizationId: ID) {
  patients(organizationId: $organizationId) {
    # ...
  }
}
```

**After**:
```graphql
query GetPatients {
  patients {
    # ...
  }
}
```

**Why**: Backend automatically filters by organization from JWT token (more secure)

**Impact**: ✅ Pages using this query will now work correctly
- `apps/clinician-web/src/app/patients/page.tsx`

---

### 2. ✅ GET_PATIENT_DETAIL - Fixed Enum Value

**Issue**: Using lowercase `active` instead of enum value `ACTIVE`
**Line**: 297

**Before**:
```graphql
exercisePrescriptions(patientId: $id, status: active) {
```

**After**:
```graphql
exercisePrescriptions(patientId: $id, status: ACTIVE) {
```

**Why**: GraphQL enums are case-sensitive; backend expects `ACTIVE` not `active`

**Impact**: ✅ Patient detail page exercise prescriptions will now filter correctly

---

### 3. ✅ GET_PATIENT_DETAIL - Commented Out `keyframes` Nested Query

**Issue**: `ROMSession` type doesn't have `keyframes` field for nested querying
**Lines**: 274-287

**Before**:
```graphql
romSessions(patientId: $id) {
  # ...
  keyframes {
    id
    frameCount
    # ...
  }
}
```

**After**:
```graphql
romSessions(patientId: $id) {
  # ...
  # NOTE: keyframes field not available as nested query
  # Use separate romKeyframes(romSessionId: $id) query if needed
  # keyframes { ... }
}
```

**Why**: Backend schema doesn't define this relationship (yet)

**Impact**: ⚠️ Pages displaying ROM sessions won't show keyframe details
- **Workaround**: Use separate `romKeyframes` query with `romSessionId`
- **Long-term fix**: Backend needs field resolver for `ROMSession.keyframes`

---

### 4. ✅ GET_PATIENT_DETAIL - Commented Out `sessions` in `prescribedExercises`

**Issue**: `PrescribedExercise` type doesn't have `sessions` field
**Lines**: 333-343

**Before**:
```graphql
prescribedExercises {
  # ...
  sessions {
    id
    sessionDate
    completed
    # ...
  }
}
```

**After**:
```graphql
prescribedExercises {
  # ...
  # NOTE: sessions field not currently available in PrescribedExercise type
  # Backend schema needs to be updated to include this field
  # sessions { ... }
}
```

**Why**: Backend schema doesn't define this relationship (yet)

**Impact**: ⚠️ Exercise compliance/session data won't be available
- **Pages affected**: Patient detail page exercise prescription view
- **Long-term fix**: Backend needs field resolver and ExerciseSession type

---

### 5. ✅ GET_EXERCISE_PRESCRIPTION - Commented Out `sessions`

**Issue**: Same as #4 - `sessions` field not available
**Lines**: 742-754

**Impact**: ⚠️ Prescription detail page won't show exercise session logs
- **Pages affected**: `/prescriptions/[id]` page

---

### 6. ✅ GET_MY_EXERCISE_PRESCRIPTIONS - Commented Out `sessions`

**Issue**: Same as #4 - `sessions` field not available
**Lines**: 949-962

**Impact**: ⚠️ Patient portal exercise pages won't show session history
- **Pages affected**: `/patient/exercises/[id]` page

---

## Backend Schema Gaps Requiring Updates

These issues are **NOT fixed** in this commit - they require backend schema changes:

### Critical Missing Mutations (Will Cause Errors if Used)

#### 1. 🔴 CREATE_USER_MUTATION
**Frontend Query**: `createUser(input: CreateUserInput!): User!`
**Backend Status**: ❌ Mutation doesn't exist
**Fix Required**: Add to `apps/backend/src/domains/auth/auth.schema.ts`

```graphql
extend type Mutation {
  createUser(input: CreateUserInput!): User!
}

input CreateUserInput {
  email: String!
  name: String!
  password: String!
  role: UserRole!
  organizationId: ID
  licenseNumber: String
  licenseState: String
  licenseExpiry: String
}
```

**Pages Affected**: Admin user creation (not yet implemented in UI)

---

#### 2. 🔴 UPDATE_USER_MUTATION
**Frontend Query**: `updateUser(id: ID!, input: UpdateUserInput!): User!`
**Backend Status**: ❌ Mutation doesn't exist
**Fix Required**: Add to `apps/backend/src/domains/auth/auth.schema.ts`

```graphql
extend type Mutation {
  updateUser(id: ID!, input: UpdateUserInput!): User!
}

input UpdateUserInput {
  name: String
  email: String
  licenseNumber: String
  licenseState: String
  licenseExpiry: String
}
```

**Pages Affected**: User profile editing (not yet implemented in UI)

---

#### 3. 🔴 LOG_EXERCISE_SESSION_MUTATION
**Frontend Query**: `logExerciseSession(input: LogExerciseSessionInput!): ExerciseSession!`
**Backend Status**: ❌ Mutation doesn't exist
**Fix Required**: Add to `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.schema.ts`

```graphql
type ExerciseSession {
  id: ID!
  prescribedExerciseId: ID!
  sessionDate: String!
  completed: Boolean!
  setsCompleted: Int
  repsCompleted: Int
  durationCompletedSeconds: Int
  painLevel: Int
  perceivedExertion: Int
  notes: String
  createdAt: String!
  updatedAt: String!
}

extend type Mutation {
  logExerciseSession(input: LogExerciseSessionInput!): ExerciseSession!
}

input LogExerciseSessionInput {
  prescribedExerciseId: ID!
  sessionDate: String!
  completed: Boolean!
  setsCompleted: Int
  repsCompleted: Int
  durationCompletedSeconds: Int
  painLevel: Int
  perceivedExertion: Int
  notes: String
}
```

**Pages Affected**: 🔥 **CRITICAL** - `/patient/exercises/[id]` (patient portal exercise logging)

---

#### 4. 🔴 UPDATE_EXERCISE_SESSION_MUTATION
**Frontend Query**: `updateExerciseSession(id: ID!, input: UpdateExerciseSessionInput!): ExerciseSession!`
**Backend Status**: ❌ Mutation doesn't exist
**Fix Required**: Add to `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.schema.ts`

```graphql
extend type Mutation {
  updateExerciseSession(id: ID!, input: UpdateExerciseSessionInput!): ExerciseSession!
}

input UpdateExerciseSessionInput {
  sessionDate: String
  completed: Boolean
  setsCompleted: Int
  repsCompleted: Int
  durationCompletedSeconds: Int
  painLevel: Int
  perceivedExertion: Int
  notes: String
}
```

**Pages Affected**: 🔥 **CRITICAL** - `/patient/exercises/[id]` (editing exercise logs)

---

### Missing Field Resolvers

#### 5. 🟡 ROMSession.keyframes Field
**Frontend Expectation**: `romSessions { keyframes { ... } }`
**Backend Status**: ❌ No `keyframes` field on ROMSession type
**Fix Required**: Add to `apps/backend/src/domains/rom-sessions/rom-session.schema.ts`

```graphql
type ROMSession {
  # ... existing fields
  keyframes: [ROMKeyframe!]
}
```

**Resolver Required**: `apps/backend/src/domains/rom-sessions/rom-session.resolvers.ts`

```typescript
ROMSession: {
  keyframes: async (session, _, context) => {
    return romKeyframeRepository.findByROMSession(
      session.id,
      context.user.organization_id
    );
  }
}
```

**Pages Affected**: Patient detail ROM replay functionality

---

#### 6. 🟡 PrescribedExercise.sessions Field
**Frontend Expectation**: `prescribedExercises { sessions { ... } }`
**Backend Status**: ❌ No `sessions` field on PrescribedExercise type
**Fix Required**: Add to `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.schema.ts`

```graphql
type PrescribedExercise {
  # ... existing fields
  sessions: [ExerciseSession!]
}
```

**Resolver Required**: `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.resolvers.ts`

```typescript
PrescribedExercise: {
  sessions: async (prescribedExercise, _, context) => {
    return exerciseSessionRepository.findByPrescribedExercise(
      prescribedExercise.id,
      context.user.organization_id
    );
  }
}
```

**Pages Affected**:
- Patient detail exercise compliance tracking
- Prescription detail page
- Patient portal exercise history

---

### Query Argument Mismatches (Non-Critical)

#### 7. 🟢 GET_EXERCISES Filter Arguments
**Frontend Expectation**: `exercises(category, joint, bodyPart, difficultyLevel, includeShared)`
**Backend Current**: `exercises: [Exercise!]!` (no arguments)
**Impact**: Low - Filtering happens client-side currently
**Fix**: Add filter arguments to backend schema (nice-to-have)

#### 8. 🟢 GET_SHARED_EXERCISES Filter Arguments
**Frontend Expectation**: `sharedExercises(category, joint, bodyPart, difficultyLevel)`
**Backend Current**: `sharedExercises: [Exercise!]!` (no arguments)
**Impact**: Low - Same as above

---

## Testing Recommendations

### Queries to Test Immediately

1. **GET_PATIENTS** - `/patients` page
   ```graphql
   query GetPatients {
     patients {
       id
       firstName
       lastName
     }
   }
   ```
   **Expected**: ✅ Should work now

2. **GET_PATIENT_DETAIL** - `/patients/[id]` page
   ```graphql
   query GetPatientDetail($id: ID!) {
     patient(id: $id) {
       id
       firstName
       # ...
     }
   }
   ```
   **Expected**: ✅ Should work (without keyframes/sessions data)

3. **GET_EXERCISE_PRESCRIPTIONS** - `/prescriptions` page
   **Expected**: ✅ Should work (without session compliance data)

### Queries That Will FAIL (Backend Not Implemented)

1. ❌ **CREATE_USER_MUTATION** - Admin user creation
2. ❌ **UPDATE_USER_MUTATION** - Profile editing
3. ❌ **LOG_EXERCISE_SESSION_MUTATION** - 🔥 Patient exercise logging
4. ❌ **UPDATE_EXERCISE_SESSION_MUTATION** - 🔥 Exercise log editing

**Impact**: Patient portal exercise logging feature is currently **BROKEN** until mutations are implemented.

---

## Recommended Next Steps

### Immediate (Before Using Patient Portal)

1. **Implement Exercise Session Mutations** (Priority 1 - Critical)
   - Add `ExerciseSession` type to exercise-prescription.schema.ts
   - Add `logExerciseSession` mutation
   - Add `updateExerciseSession` mutation
   - Create `ExerciseSessionRepository` with CRUD methods
   - Add resolvers for both mutations

2. **Add PrescribedExercise.sessions Field Resolver** (Priority 2 - High)
   - Add `sessions` field to PrescribedExercise type
   - Implement field resolver to fetch sessions

### Short-Term (For Full Feature Parity)

3. **Add ROMSession.keyframes Field Resolver** (Priority 3 - Medium)
   - Add `keyframes` field to ROMSession type
   - Implement field resolver

4. **Add User Management Mutations** (Priority 4 - Low)
   - Implement `createUser` mutation (admin feature)
   - Implement `updateUser` mutation (profile feature)

### Long-Term (Nice-to-Have)

5. **Add Exercise Filter Arguments** (Priority 5 - Low)
   - Add filter arguments to `exercises` query
   - Add filter arguments to `sharedExercises` query

---

## Files Modified in This Commit

### Frontend
- ✅ `apps/clinician-web/src/lib/graphql-queries.ts` - Fixed 5 query issues

### Documentation Created
- ✅ `apps/clinician-web/FRONTEND_QUERY_FIXES.md` - This file

---

## Files Requiring Backend Updates (Not in This Commit)

### Backend Schema Files
- ⏳ `apps/backend/src/domains/auth/auth.schema.ts` - Add user mutations
- ⏳ `apps/backend/src/domains/rom-sessions/rom-session.schema.ts` - Add keyframes field
- ⏳ `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.schema.ts` - Add ExerciseSession type, mutations, and sessions field
- ⏳ `apps/backend/src/domains/exercises/exercise.schema.ts` - Add filter arguments (optional)

### Backend Resolver Files
- ⏳ `apps/backend/src/domains/auth/auth.resolvers.ts` - Implement user mutations
- ⏳ `apps/backend/src/domains/rom-sessions/rom-session.resolvers.ts` - Add keyframes field resolver
- ⏳ `apps/backend/src/domains/exercise-prescriptions/exercise-prescription.resolvers.ts` - Add session mutations and field resolver

### Backend Repository Files
- ⏳ `apps/backend/src/domains/exercise-prescriptions/exercise-session.repository.ts` - **NEW FILE** - CRUD for exercise sessions

---

## Summary

✅ **Frontend queries are now compatible** with the current backend schema
⚠️ **Some features are temporarily disabled** (keyframes, sessions) until backend implements field resolvers
🔥 **Patient exercise logging is BROKEN** until backend implements exercise session mutations

**Ready to merge?** Frontend changes are safe and backward-compatible. Backend gaps are documented for future implementation.
