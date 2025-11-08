# Validation Strategy

## Overview

This document outlines the comprehensive input validation strategy for the Physio AI platform using Zod schemas.

## Goals

1. **Security**: Prevent injection attacks, XSS, and other input-based vulnerabilities
2. **Data Integrity**: Ensure all data meets business rules and constraints
3. **User Experience**: Provide clear, actionable error messages
4. **HIPAA Compliance**: Validate PHI handling at input boundaries

## Architecture

### Common Validators

Located in `libs/utils/src/validation/validators/common.ts`:

- `email` - RFC 5322 email validation
- `uuid` - UUID v4 validation
- `phone` - E.164 phone number format
- `dateString` - ISO 8601 date validation
- `password` - Password strength requirements

### Domain Schemas

Each domain has dedicated schemas:

- **Auth**: Login, password changes, token refresh
- **Patients**: Create/update patient demographics
- **Cases**: Episode of care management
- **ROM**: Range of motion session validation
- **Exercises**: Exercise library and prescriptions
- **Appointments**: Scheduling validation

## Implementation Priority

### P0 (Complete)
- ✅ Auth domain (frontend + backend)
- ✅ Patients domain (frontend + backend)

### P1 (In Progress)
- 🔄 Cases domain (frontend + backend)
- 🔄 ROM domain (backend + frontend pre-save validation)

### P2 (Planned)
- ⬜ Exercises domain (12-15 schemas, complex)
- ⬜ Prescriptions domain

### P3 (Future)
- ⬜ Appointments domain (pending UI design)

## Testing

All schemas have comprehensive test coverage:
- Valid input acceptance
- Invalid input rejection
- Edge cases
- Field-level error messages
- Integration with repositories

See `libs/utils/src/validation/__tests__/` for test suites.

## Error Handling

### Backend
```typescript
try {
  const input = CreatePatientSchema.parse(args.input);
} catch (error) {
  if (error instanceof ZodError) {
    throw new ValidationError('Invalid input', error);
  }
}
```

### Frontend
```typescript
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(CreatePatientSchema),
  mode: 'onBlur'
});
```

## References

- Main validation docs: `TESTING_VALIDATION.md`
- Zod documentation: https://zod.dev
- Common validators: `libs/utils/src/validation/validators/common.ts`
