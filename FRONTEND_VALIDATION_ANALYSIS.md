# Frontend Validation Coverage Analysis

**Date**: 2025-02-02
**Epic**: Architecture Improvement & Production Readiness
**Ticket ID**: 9e661849-7dd3-4fbb-b9cf-6cdf00174302

## Executive Summary

This document analyzes all frontend forms in the Physio AI clinician-web application to identify which forms need Zod validation coverage. The analysis categorizes forms by validation status (P0 Complete, P1 Needed, P2 Needed) and provides implementation recommendations.

## Validation Status Overview

### P0 - COMPLETE (4 forms)
Forms with full Zod validation + react-hook-form + zodResolver integration:

| Form | Location | Schemas Used | Status |
|------|----------|--------------|--------|
| Login | `apps/clinician-web/src/app/login/page.tsx` | `AuthenticateSchema` | ✅ Complete |
| Change Password | `apps/clinician-web/src/components/auth/ChangePasswordModal.tsx` | `ChangePasswordSchema` | ✅ Complete |
| Create Patient | `apps/clinician-web/src/components/patients/CreatePatientModal.tsx` | `CreatePatientSchema` | ✅ Complete |
| Edit Patient | `apps/clinician-web/src/components/patients/EditPatientModal.tsx` | `UpdatePatientSchema` | ✅ Complete |

### P1 - NEEDED (3 forms)
Critical business forms requiring validation:

| Form | Location | Backend Ready | Frontend Needs |
|------|----------|---------------|----------------|
| Create Case | **MISSING** - Needs to be created | Yes (resolvers validate) | Create component + schema integration |
| Edit Case | **MISSING** - Needs to be created | Yes (resolvers validate) | Create component + schema integration |
| Close Case | **MISSING** - Needs to be created | Yes (resolvers validate) | Create component + schema integration |

**Note**: Cases domain buttons exist in patient detail page (line 341-344, 495-498) but no modal components have been created yet.

### P2 - NEEDED (2 forms)
Exercise management forms with manual validation:

| Form | Location | Current Validation | Issues |
|------|----------|-------------------|---------|
| Create Exercise | `apps/clinician-web/src/components/exercises/CreateExerciseModal.tsx` | Manual `alert()` validation | Lines 79-100: Manual enum validation, no field-level errors |
| Create Exercise Prescription | `apps/clinician-web/src/components/exercises/CreateExercisePrescriptionModal.tsx` | Manual `alert()` validation | Line 116-119: Manual validation, no structured errors |

### P3 - NOT APPLICABLE (2 modals)
ROM capture/replay modals don't have traditional form inputs:

| Component | Location | Validation Type |
|-----------|----------|-----------------|
| ROM Capture Modal | `apps/clinician-web/src/components/rom/ROMCaptureModal.tsx` | Real-time pose detection, not form-based |
| ROM Replay Modal | `apps/clinician-web/src/components/rom/ROMReplayModal.tsx` | Read-only visualization, no inputs |

## Detailed Analysis

### P0 Complete Forms

#### 1. Login Form
**Location**: `apps/clinician-web/src/app/login/page.tsx`
**Pattern**:
```typescript
const {
  register,
  handleSubmit,
  formState: { errors, isSubmitting },
} = useForm<AuthenticateInput>({
  resolver: zodResolver(AuthenticateSchema),
  mode: 'onBlur',
});
```
**Features**:
- ✅ Field-level validation with error display
- ✅ Server error handling
- ✅ OnBlur validation mode
- ✅ Proper loading states

#### 2-4. Patient Forms
**Pattern**: All follow same structure:
- Import schema from `@physio-ai/utils`
- Use `zodResolver` with `useForm`
- Display field errors inline
- Show server errors in Alert component
- Proper disabled states during submission

### P1 Needed: Cases Domain (CRITICAL)

#### Missing Components
The patient detail page (`apps/clinician-web/src/app/patients/[id]/page.tsx`) has "New Case" buttons but no modal components:

**Lines 341-344**:
```typescript
<Button size="sm">
  <Plus className="mr-2 h-4 w-4" />
  New Case
</Button>
```

**Lines 495-498**:
```typescript
<Button className="mt-4" size="sm">
  <Plus className="mr-2 h-4 w-4" />
  Create First Case
</Button>
```

#### Required Components

**1. CreateCaseModal.tsx**
- Should match pattern from `CreatePatientModal.tsx`
- Fields needed (from backend schema):
  - `patientId` (auto-filled from context)
  - `assignedClinicianId` (optional, dropdown)
  - `caseNumber` (optional, text)
  - `diagnosis` (required, text)
  - `icd10Code` (optional, text)
  - `chiefComplaint` (optional, textarea)
  - `injuryDate` (optional, date)
  - `startDate` (required, date)
  - `expectedDurationWeeks` (optional, number)
  - `patientGoals` (optional, textarea)
  - `functionalGoals` (optional, textarea)
  - `insuranceAuthorization` (optional, text)
  - `authorizedVisits` (optional, number)
  - `insuranceCaseId` (optional, text)

**2. EditCaseModal.tsx**
- Should match pattern from `EditPatientModal.tsx`
- Same fields as Create, all optional
- Additional fields:
  - `status` (dropdown: ACTIVE, CLOSED, ON_HOLD)
  - `endDate` (optional, date)
  - `dischargeSummary` (optional, textarea)
  - `outcomeStatus` (dropdown: GOALS_MET, PARTIAL, REFERRED, DISCHARGED, PATIENT_DISCONTINUED)
  - `visitsUsed` (optional, number)

**3. CloseCaseModal.tsx** (Optional - could be integrated into EditCaseModal)
- Simplified modal for case closure workflow
- Fields:
  - `id` (hidden)
  - `dischargeSummary` (optional, textarea)
  - `outcomeStatus` (optional, dropdown)

#### Backend Validation Status
Backend resolvers in `apps/backend/src/domains/cases/case.resolvers.ts` already validate with Zod:
- Line 207: `CreateCaseSchema.parse(input)`
- Line 239: `UpdateCaseSchema.parse(input)`
- Line 275: `CloseCaseSchema.parse({ id, dischargeSummary, outcomeStatus })`

**Schemas exist** but are being imported from `@physio-ai/utils` which don't exist yet. This is why Ticket 2 must be completed before Ticket 3.

### P2 Needed: Exercise Forms

#### 1. CreateExerciseModal
**Location**: `apps/clinician-web/src/components/exercises/CreateExerciseModal.tsx`
**Current Issues**:
- Lines 79-100: Manual validation with `alert()`
- Hardcoded enum validation
- No field-level error display
- Poor UX (blocks with alert instead of inline errors)

**Current Code**:
```typescript
// Validate required fields
if (!formData.category || !formData.difficultyLevel || !formData.bodyPart) {
  alert('Please fill in all required fields (Category, Difficulty, Body Part)');
  return;
}

// Validate enum values
const validCategories = ['STRENGTH', 'FLEXIBILITY', 'BALANCE', 'CARDIO', 'OTHER'];
const validDifficulties = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

if (!validCategories.includes(categoryUpper)) {
  alert(`Invalid category: ${categoryUpper}. Must be one of: ${validCategories.join(', ')}`);
  return;
}
```

**Recommended Schema**:
```typescript
// libs/utils/src/validation/schemas/exercise.schema.ts
export const ExerciseCategoryEnum = z.enum(['STRENGTH', 'FLEXIBILITY', 'BALANCE', 'CARDIO', 'OTHER']);
export const DifficultyLevelEnum = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

export const CreateExerciseSchema = z.object({
  name: nonEmptyString('Exercise name', 200),
  description: nonEmptyString('Description', 1000),
  category: ExerciseCategoryEnum,
  bodyPart: nonEmptyString('Body part', 100),
  difficultyLevel: DifficultyLevelEnum,
  joint: z.string().max(100).optional(),
  movement: z.string().max(100).optional(),
  movementType: z.string().max(100).optional(),
  durationMinutes: positiveInt('Duration').optional(),
  instructions: z.array(nonEmptyString('Instruction', 500)),
  precautions: z.array(z.string()).optional(),
  contraindications: z.array(z.string()).optional(),
  equipmentNeeded: z.array(z.string()).optional(),
  isShared: z.boolean(),
});
```

#### 2. CreateExercisePrescriptionModal
**Location**: `apps/clinician-web/src/components/exercises/CreateExercisePrescriptionModal.tsx`
**Current Issues**:
- Lines 116-119: Manual validation with `alert()`
- No validation for individual prescribed exercises
- Complex multi-step form with no schema

**Current Code**:
```typescript
if (prescribedExercises.length === 0) {
  alert('Please add at least one exercise to the prescription.');
  return;
}
```

**Recommended Schema**:
```typescript
// libs/utils/src/validation/schemas/exercise-prescription.schema.ts
export const IntensityEnum = z.enum(['LOW', 'MODERATE', 'HIGH', 'MAX']);

export const PrescribedExerciseSchema = z.object({
  exerciseId: uuid.optional(),
  customExerciseName: z.string().min(1).max(200).optional(),
  sets: positiveInt('Sets'),
  reps: nonNegativeInt('Reps'),
  durationSeconds: nonNegativeInt('Duration'),
  restSeconds: nonNegativeInt('Rest'),
  intensity: IntensityEnum,
  clinicianNotes: z.string().max(1000).optional(),
  orderIndex: nonNegativeInt('Order'),
}).refine(
  (data) => data.exerciseId || data.customExerciseName,
  { message: 'Either exerciseId or customExerciseName must be provided' }
);

export const CreatePrescriptionSchema = z.object({
  patientId: uuid,
  caseId: uuid.optional(),
  prescriptionName: nonEmptyString('Program name', 200),
  frequencyPerWeek: positiveInt('Frequency per week').min(1).max(21),
  startDate: date,
  endDate: date.optional(),
  notes: z.string().max(2000).optional(),
}).refine(
  (data) => !data.endDate || new Date(data.endDate) >= new Date(data.startDate),
  { message: 'End date must be after start date', path: ['endDate'] }
);
```

## Implementation Priority

### Immediate (P1)
1. **Ticket 2**: Create Cases validation schemas in `libs/utils/src/validation/schemas/case.schema.ts`
   - `CreateCaseSchema`
   - `UpdateCaseSchema`
   - `CloseCaseSchema`

2. **Ticket 3**: Create frontend Case modals
   - `CreateCaseModal.tsx`
   - `EditCaseModal.tsx`
   - Integrate with patient detail page buttons
   - Follow exact pattern from Patient modals

### Next Sprint (P2)
3. **Exercise Validation Schemas**:
   - `libs/utils/src/validation/schemas/exercise.schema.ts`
   - `libs/utils/src/validation/schemas/exercise-prescription.schema.ts`

4. **Refactor Exercise Forms**:
   - Update `CreateExerciseModal.tsx` to use Zod
   - Update `CreateExercisePrescriptionModal.tsx` to use Zod
   - Remove all manual validation and alerts
   - Add field-level error display

## Testing Requirements

### For Each New Form
1. **Unit Tests**: Schema validation tests (following pattern in `libs/utils/src/validation/__tests__/`)
2. **Integration Tests**: Repository integration tests (following pattern in backend domain tests)
3. **Manual Testing**:
   - Test all required field validations
   - Test optional field behavior
   - Test server error handling
   - Test enum validation
   - Test date validation and edge cases
   - Test number constraints (min/max)
   - Test text length constraints

### Success Criteria
- ✅ All forms display field-level errors
- ✅ No `alert()` calls for validation
- ✅ Server errors displayed in Alert component
- ✅ Form disabled during submission
- ✅ OnBlur validation mode for better UX
- ✅ All tests passing (unit + integration)
- ✅ TypeScript compilation succeeds
- ✅ Linting passes

## Dependencies

### Cases Domain (P1)
- **Blocked by**: Nothing (backend schemas exist in resolvers, just need to be moved to utils)
- **Blocks**: None

### Exercise Domain (P2)
- **Blocked by**: Cases domain completion (for pattern consistency)
- **Blocks**: None

## Files to Create

### Backend (Ticket 2)
- `libs/utils/src/validation/schemas/case.schema.ts`

### Frontend (Ticket 3)
- `apps/clinician-web/src/components/cases/CreateCaseModal.tsx`
- `apps/clinician-web/src/components/cases/EditCaseModal.tsx`
- Update `apps/clinician-web/src/app/patients/[id]/page.tsx` (wire up buttons)

### P2 (Future)
- `libs/utils/src/validation/schemas/exercise.schema.ts`
- `libs/utils/src/validation/schemas/exercise-prescription.schema.ts`
- Refactor existing exercise modals

## Pattern Reference

All new forms should follow this exact pattern:

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateCaseSchema, type CreateCaseInput } from '@physio-ai/utils';

export function CreateCaseModal({ open, onClose, patientId }: Props) {
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateCaseInput>({
    resolver: zodResolver(CreateCaseSchema),
    mode: 'onBlur',
  });

  const [createMutation] = useMutation(CREATE_CASE_MUTATION, {
    refetchQueries: [{ query: GET_PATIENT_DETAIL, variables: { id: patientId } }],
    onCompleted: () => {
      onClose();
    },
    onError: (error) => {
      setServerError(error.message);
    },
  });

  const onSubmit = async (data: CreateCaseInput) => {
    setServerError('');
    await createMutation({ variables: { input: data } });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          {serverError && (
            <Alert variant="destructive">
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <div>
            <Label htmlFor="diagnosis">Diagnosis *</Label>
            <Input
              id="diagnosis"
              {...register('diagnosis')}
              disabled={isSubmitting}
            />
            {errors.diagnosis && (
              <p className="text-sm text-destructive mt-1">
                {errors.diagnosis.message}
              </p>
            )}
          </div>

          {/* More fields... */}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Case'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

## Conclusion

**P0 Status**: 4/4 forms complete (100%)
**P1 Status**: 0/3 forms complete (0%) - **NEEDS IMMEDIATE ATTENTION**
**P2 Status**: 0/2 forms complete (0%) - Next sprint

The Cases domain is the highest priority as the backend validation is already in place but the schemas need to be moved to the shared utils library, and the frontend components don't exist yet despite UI elements referencing them.

---

**Prepared by**: Claude Code
**Review Status**: Ready for Implementation
