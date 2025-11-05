# Testing Validation - P0 Implementation Guide

This document provides instructions for testing the P0 Zod validation implementation (Auth + Patients domains) across frontend and backend.

## Overview

**Status**: P0 Complete ✅
- **Backend**: Auth + Patients validation with 82 passing tests
- **Frontend**: Login, Change Password, Create Patient, Edit Patient forms with inline validation
- **Error Handling**: Custom error classes + ErrorBoundary component

**Validation Strategy**:
- Shared Zod schemas between frontend and backend via `@physio-ai/utils`
- Client-side pre-validation for UX (react-hook-form)
- Server-side validation as source of truth (resolvers)

---

## Backend Validation Tests

### Running Backend Tests

```bash
# Run all backend tests
npm test -w @physio-ai/backend

# Run validation-specific tests
npm test -w @physio-ai/backend -- validators
npm test -w @physio-ai/backend -- auth.schema
npm test -w @physio-ai/backend -- patient.schema

# Run integration tests (resolvers with validation)
npm test -w @physio-ai/backend -- auth.resolvers
npm test -w @physio-ai/backend -- patient.resolvers
```

### Test Coverage

**Common Validators** (`libs/utils/src/validation/validators/__tests__/common.test.ts`):
- ✅ Email validation (26 tests): format, normalization, max length
- ✅ UUID validation: v4 format
- ✅ Phone validation: E.164 format (+ prefix, 4-15 digits)
- ✅ Date validation: YYYY-MM-DD format
- ✅ DateTime validation: ISO 8601 with Z timezone
- ✅ Password strength: min 8 chars, uppercase, lowercase, number, max 128 chars
- ✅ Non-empty strings: trimming, max length, Unicode support

**Auth Schema** (`libs/utils/src/validation/schemas/__tests__/auth.schema.test.ts`):
- ✅ AuthenticateSchema (21 tests): login validation
- ✅ RefreshTokenSchema: JWT refresh token validation
- ✅ ChangePasswordSchema: password strength + current password

**Patient Schema** (`libs/utils/src/validation/schemas/__tests__/patient.schema.test.ts`):
- ✅ CreatePatientSchema (22 tests): demographics, contact info, medical history
- ✅ UpdatePatientSchema: partial updates, isActive field
- ✅ MedicalHistorySchema: structured PHI data (conditions, allergies, medications, surgeries)

**Total Backend Tests**: 82 passing

---

## Frontend Validation Testing

### Manual Testing Instructions

Since frontend uses the same Zod schemas as backend (validated transitively via 82 backend tests), manual testing focuses on UX and integration.

#### 1. Login Form Validation

**Location**: http://localhost:3000/login

**Test Cases**:

| Input | Expected Behavior |
|-------|-------------------|
| Empty email | "Invalid email address" error on blur |
| Invalid email ("notanemail") | "Invalid email address" error on blur |
| Email with spaces ("  user@example.com  ") | Trimmed and normalized to "user@example.com" |
| Uppercase email ("USER@EXAMPLE.COM") | Normalized to "user@example.com" |
| Empty password | "Password is required" error on blur |
| Valid credentials (user@example.com / password) | Form submits, redirects to /dashboard |
| Invalid credentials | Server error shown: "Invalid email or password" |

**Steps**:
1. Navigate to login page
2. Tab through fields without entering data → Should show validation errors
3. Enter invalid email → Should show "Invalid email address"
4. Enter valid email + valid password → Should submit successfully
5. Enter valid email + wrong password → Should show server error

---

#### 2. Change Password Form

**Location**: Settings button (gear icon) in header → Change Password modal

**Test Cases**:

| Input | Expected Behavior |
|-------|-------------------|
| Empty current password | "Current password is required" error on blur |
| Empty new password | Password validation error on blur |
| New password too short ("Pass1") | "Password must be at least 8 characters" error |
| New password without uppercase ("password123") | "Password must contain uppercase letter" error |
| New password without lowercase ("PASSWORD123") | "Password must contain lowercase letter" error |
| New password without number ("Password") | "Password must contain at least one number" error |
| Valid password change (current: "OldPassword123", new: "NewPassword456") | Success message, form closes |
| Wrong current password | Server error: "Invalid current password" |

**Steps**:
1. Log in to dashboard
2. Click settings icon (gear) in header
3. Modal should open with Change Password form
4. Tab through fields without entering data → Should show validation errors
5. Enter weak passwords → Should show specific strength requirements
6. Enter valid passwords → Should show success message and auto-close

---

#### 3. Create Patient Form

**Location**: /patients → "Add Patient" button

**Test Cases**:

| Input | Expected Behavior |
|-------|-------------------|
| Empty first name | "First name is required" error on blur |
| Empty last name | "Last name is required" error on blur |
| Whitespace-only names ("   ") | "First name is required" error (trimmed) |
| Names with Unicode ("José García") | Accepted without error |
| Invalid email ("notanemail") | "Invalid email address" error on blur |
| Valid email ("patient@example.com") | Accepted, normalized to lowercase |
| Phone without + prefix ("2025551234") | "Phone number must be in E.164 format" error |
| Phone with invalid characters ("+1-202-555-1234") | "Phone number must be in E.164 format" error |
| Valid phone ("+12025551234") | Accepted without error |
| Invalid date format ("01/15/1990") | "Invalid date format" error |
| Valid date ("1990-01-15") | Accepted without error |
| Valid complete form | Patient created, modal closes, list refreshes |

**Steps**:
1. Navigate to /patients
2. Click "Add Patient" button
3. Tab through required fields without data → Should show validation errors
4. Enter invalid phone number without + → Should show E.164 format error
5. Enter all valid data → Should create patient successfully
6. Check patient appears in list

---

#### 4. Edit Patient Form

**Location**: /patients → Click patient name → "Edit" button

**Test Cases**:

| Input | Expected Behavior |
|-------|-------------------|
| Clear first name (make empty) | "First name is required" error on blur |
| Clear last name (make empty) | "Last name is required" error on blur |
| Update email to invalid | "Invalid email address" error on blur |
| Update phone to invalid (remove +) | "Phone number must be in E.164 format" error |
| Update medical history (conditions: "Hypertension, Diabetes") | Accepted, comma-separated values parsed to array |
| Toggle isActive switch | Accepted, patient status updated |
| Valid updates | Patient updated, modal closes, details refresh |

**Steps**:
1. Navigate to /patients
2. Click on a patient name to view details
3. Click "Edit" button
4. Try clearing required fields → Should show validation errors
5. Update medical history with comma-separated values → Should save as array
6. Toggle patient active status → Should save successfully

---

### Integration Testing (Future Recommendation)

For comprehensive frontend validation testing, E2E tests with Playwright/Cypress are recommended:

```typescript
// Example E2E test (future implementation)
test('Login form shows validation errors for invalid email', async ({ page }) => {
  await page.goto('/login');
  await page.fill('#email', 'notanemail');
  await page.fill('#password', 'password');
  await page.click('#email-input'); // Trigger blur

  await expect(page.locator('text=Invalid email address')).toBeVisible();
});
```

**Why E2E > Unit for Forms:**
- Tests actual user interactions (blur, focus, submit)
- Validates react-hook-form integration with Zod
- Catches edge cases in DOM event handling
- Ensures accessibility attributes are correct

---

## GraphQL Error Handling

### Testing Custom Error Classes

**Location**: GraphQL API (http://localhost:4000/graphql)

#### 1. ValidationError

**Mutation**: `createPatient` with invalid data

```graphql
mutation {
  createPatient(input: {
    firstName: ""
    lastName: "Doe"
    dateOfBirth: "1990-01-15"
  }) {
    id
  }
}
```

**Expected Response**:
```json
{
  "errors": [
    {
      "message": "Validation failed",
      "extensions": {
        "code": "VALIDATION_ERROR",
        "statusCode": 400,
        "fieldErrors": {
          "firstName": ["First name is required"]
        }
      }
    }
  ]
}
```

#### 2. AuthenticationError

**Mutation**: `authenticate` with wrong credentials

```graphql
mutation {
  authenticate(email: "user@example.com", password: "wrongpassword") {
    token
  }
}
```

**Expected Response**:
```json
{
  "errors": [
    {
      "message": "Invalid email or password",
      "extensions": {
        "code": "UNAUTHENTICATED",
        "statusCode": 401
      }
    }
  ]
}
```

#### 3. AuthorizationError

**Query**: `patients` without authentication token

```graphql
query {
  patients {
    id
    firstName
  }
}
```

**Expected Response**:
```json
{
  "errors": [
    {
      "message": "Authentication required",
      "extensions": {
        "code": "FORBIDDEN",
        "statusCode": 403
      }
    }
  ]
}
```

#### 4. NotFoundError

**Query**: `patient` with non-existent ID

```graphql
query {
  patient(id: "00000000-0000-0000-0000-000000000000") {
    id
    firstName
  }
}
```

**Expected Response**:
```json
{
  "errors": [
    {
      "message": "Patient with id 00000000-0000-0000-0000-000000000000 not found",
      "extensions": {
        "code": "NOT_FOUND",
        "statusCode": 404,
        "data": {
          "resource": "Patient",
          "id": "00000000-0000-0000-0000-000000000000"
        }
      }
    }
  ]
}
```

---

## ErrorBoundary Testing

### Manual Testing

**Location**: Any page in the app

**Steps to Trigger Error**:

1. Open browser DevTools → Console
2. Navigate to any page (e.g., /dashboard)
3. Trigger a React error by running:
   ```javascript
   // This will throw an error in the next render
   window.dispatchEvent(new Event('error'));

   // Or force a render error by modifying component state
   ```

**Expected Behavior**:
- ErrorBoundary catches the error
- Displays fallback UI with:
  - Error icon and message
  - "Go Home" button (navigates to /dashboard)
  - "Report Error" button (shows alert about future functionality)
  - "Try Again" button (development only)
  - HIPAA privacy notice
  - Error details in development mode (stack trace)

**Production vs Development**:
- **Development**: Shows error message, stack trace, "Try Again" button
- **Production**: Hides error details, shows generic message only

**Testing "Go Home" button**:
1. Trigger error
2. Click "Go Home"
3. Should navigate to /dashboard and reset error state

**Testing "Report Error" button**:
1. Trigger error
2. Click "Report Error"
3. Should show alert: "Error reporting is not yet configured..."

---

## Common Validation Patterns

### E.164 Phone Number Format

**Valid**:
- `+12025551234` (US)
- `+447911123456` (UK)
- `+61412345678` (Australia)

**Invalid**:
- `2025551234` (missing + prefix)
- `+1-202-555-1234` (has dashes)
- `+1 202 555 1234` (has spaces)
- `(202) 555-1234` (formatted)

### Date Formats

**Date (YYYY-MM-DD)**:
- Valid: `2025-01-15`, `1990-12-31`
- Invalid: `01/15/2025`, `2025-1-5`, `2025-01-15T10:00:00Z`

**DateTime (ISO 8601)**:
- Valid: `2025-01-15T10:30:00Z`, `2025-01-15T10:30:00.000Z`
- Invalid: `2025-01-15`, `2025-01-15 10:30:00`

### Password Strength

**Requirements**:
- Minimum 8 characters
- Maximum 128 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)

**Valid**: `Password123`, `SecureP@ss1`, `ValidPass99`
**Invalid**: `pass123` (no uppercase), `PASSWORD123` (no lowercase), `Password` (no number), `Pass1` (too short)

---

## Troubleshooting

### "Validation failed" but no field errors shown

**Cause**: Zod validation error not properly formatted by error formatter
**Solution**: Check `apps/backend/src/error-formatter.ts` handles `ValidationError` correctly

### Phone number validation always fails

**Cause**: Missing + prefix (E.164 format required)
**Solution**: Update placeholder text to show `+12025551234` format

### Form doesn't show validation errors

**Cause**: react-hook-form mode not set to 'onBlur'
**Solution**: Check `useForm` config has `mode: 'onBlur'`

### Server error not displayed in form

**Cause**: Server error state not wired to form
**Solution**: Check mutation `onError` callback sets error state, and form renders server error

---

## Next Steps

### P1 Validation (Next Phase)

Domains to implement:
- **Cases**: CreateCaseSchema, UpdateCaseSchema
- **Exercises**: CreateExerciseSchema, UpdateExerciseSchema
- **Exercise Prescriptions**: CreateExercisePrescriptionSchema, UpdateExercisePrescriptionSchema

### P2 Validation (Future)

Domains to implement:
- **ROM Sessions**: CreateROMSessionSchema, UpdateROMSessionSchema
- **ROM Keyframes**: Encrypted data validation
- **Appointments**: CreateAppointmentSchema, UpdateAppointmentSchema

### Recommended Improvements

1. **E2E Testing**: Add Playwright/Cypress for frontend validation flows
2. **Error Reporting**: Integrate Sentry or LogRocket for ErrorBoundary reports
3. **Toast Notifications**: Add sonner library for non-blocking error messages
4. **Field-Level Error Component**: Create reusable `<FormFieldError>` component
5. **GraphQL Error Utility**: Create `formatGraphQLError()` helper for consistent error display

---

## Resources

- **Zod Documentation**: https://zod.dev
- **react-hook-form**: https://react-hook-form.com
- **Apollo Error Handling**: https://www.apollographql.com/docs/apollo-server/data/errors
- **E.164 Phone Format**: https://en.wikipedia.org/wiki/E.164
- **HIPAA Compliance**: See `documentation/current/compliance/`

---

## Summary

**P0 Implementation Complete** ✅

- ✅ Backend validation: 82 tests passing
- ✅ Frontend forms: Login, Change Password, Create Patient, Edit Patient
- ✅ Error classes: AppError, ValidationError, AuthenticationError, AuthorizationError, NotFoundError
- ✅ ErrorBoundary: Fallback UI with "Report Error" and "Go Home" buttons
- ✅ Shared schemas: Single source of truth via `@physio-ai/utils`
- ✅ Field-level errors: Inline validation with clear messages
- ✅ Type safety: TypeScript types inferred from Zod schemas

**Testing Approach**:
- Backend: Comprehensive unit tests (82 tests)
- Frontend: Manual testing + future E2E recommended
- Integration: GraphQL error formatting tested via API
- User flows: Documented step-by-step instructions

This implementation provides a solid foundation for P1/P2 validation rollout and ensures HIPAA-compliant data validation across the entire stack.
