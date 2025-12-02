# Toast Integration Sprint

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** Quick Win
**Estimated Effort:** 0.5 - 1 day
**Dependencies:** None (Toaster already wired up)
**Status:** In Review

---

## Overview

The application has `<Toaster />` from sonner wired up in the root layout (`apps/clinician-web/src/app/layout.tsx`), but **no toast notifications are actually being triggered anywhere in the codebase**. This means users get no feedback when actions complete or fail.

### Current State
- `<Toaster />` component is rendered in root layout ✅
- Zero `toast()` calls anywhere in the app ❌
- Users see no confirmation when creating patients, saving data, etc. ❌

### Goal
Add toast notifications to all user-facing mutations and important actions for consistent feedback.

---

## Technical Approach

### Package Already Installed
The app uses **sonner** via `@physio-ai/ui`. The Toaster component is already exported and rendered.

### Import Pattern
```typescript
import { toast } from 'sonner';

// Success
toast.success('Patient created successfully');

// Error
toast.error('Failed to save medication');

// With description
toast.success('Medication stopped', {
  description: 'Ibuprofen has been marked as stopped.',
});

// Promise-based (auto-handles loading/success/error)
toast.promise(savePatient(data), {
  loading: 'Saving patient...',
  success: 'Patient saved!',
  error: 'Failed to save patient',
});
```

---

## Implementation Checklist

### Phase 1: Authentication (Priority: High)
| Location | Action | Toast Message |
|----------|--------|---------------|
| `src/contexts/AuthContext.tsx` | Login success | `toast.success('Welcome back, {name}!')` |
| `src/contexts/AuthContext.tsx` | Login failure | `toast.error('Invalid email or password')` |
| `src/contexts/AuthContext.tsx` | Logout | `toast.success('You have been logged out')` |
| `src/components/auth/ChangePasswordModal.tsx` | Password changed | `toast.success('Password changed successfully')` |
| `src/components/auth/ChangePasswordModal.tsx` | Password change failed | `toast.error('Failed to change password')` |

### Phase 2: Patient Management (Priority: High)
| Location | Action | Toast Message |
|----------|--------|---------------|
| `src/components/patients/PatientFormModal.tsx` | Patient created | `toast.success('Patient created successfully')` |
| `src/components/patients/PatientFormModal.tsx` | Patient updated | `toast.success('Patient updated successfully')` |
| `src/components/patients/PatientFormModal.tsx` | Create/Update failed | `toast.error('Failed to save patient')` |

### Phase 3: Allergies & Medications (Priority: High - Patient Safety)
| Location | Action | Toast Message |
|----------|--------|---------------|
| `src/components/allergies/AddAllergyModal.tsx` | Allergy added | `toast.success('Allergy recorded')` |
| `src/components/allergies/AddAllergyModal.tsx` | High criticality | `toast.warning('High criticality allergy recorded', { description: 'This will display prominent warnings.' })` |
| `src/components/medications/AddMedicationModal.tsx` | Medication added | `toast.success('Medication added')` |
| `src/components/medications/MedicationDetailView.tsx` | Medication stopped | `toast.success('Medication stopped', { description: '{medicationName} marked as stopped.' })` |

### Phase 4: Cases & Exercises (Priority: Medium)
| Location | Action | Toast Message |
|----------|--------|---------------|
| `src/components/cases/CaseFormModal.tsx` | Case created | `toast.success('Case created successfully')` |
| `src/components/exercises/CreateExerciseModal.tsx` | Exercise created | `toast.success('Exercise added to library')` |
| `src/components/exercises/CreateExercisePrescriptionModal.tsx` | Prescription created | `toast.success('Exercise prescription created')` |

### Phase 5: Error Handling (Priority: High)
Add generic error handling for GraphQL errors:

```typescript
// In apollo-client.tsx or a shared error handler
import { toast } from 'sonner';

// Error link for Apollo Client
const errorLink = onError(({ graphQLErrors, networkError }) => {
  if (graphQLErrors) {
    graphQLErrors.forEach(({ message }) => {
      // Don't toast auth errors (handled by redirect)
      if (!message.includes('Authentication')) {
        toast.error(message);
      }
    });
  }

  if (networkError) {
    toast.error('Network error. Please check your connection.');
  }
});
```

---

## Code Examples

### Example 1: Simple Mutation with Toast
```typescript
// Before
const [createPatient] = useMutation(CREATE_PATIENT_MUTATION, {
  refetchQueries: [{ query: GET_PATIENTS }],
  onCompleted: () => {
    onClose();
  },
});

// After
import { toast } from 'sonner';

const [createPatient] = useMutation(CREATE_PATIENT_MUTATION, {
  refetchQueries: [{ query: GET_PATIENTS }],
  onCompleted: (data) => {
    toast.success('Patient created successfully', {
      description: `${data.createPatient.firstName} ${data.createPatient.lastName}`,
    });
    onClose();
  },
  onError: (error) => {
    toast.error('Failed to create patient', {
      description: error.message,
    });
  },
});
```

### Example 2: Using toast.promise for Loading States
```typescript
import { toast } from 'sonner';

const handleSave = async () => {
  toast.promise(
    createPatient({ variables: { input: formData } }),
    {
      loading: 'Creating patient...',
      success: (data) => `${data.createPatient.firstName} created!`,
      error: 'Failed to create patient',
    }
  );
};
```

### Example 3: Contextual Warning for Patient Safety
```typescript
// When adding a high-criticality allergy
const handleAddAllergy = async (data: AllergyInput) => {
  await createAllergy({ variables: { input: data } });

  if (data.criticality === 'high') {
    toast.warning('High Criticality Allergy Recorded', {
      description: `${data.substanceText} will display prominent warnings on all patient screens.`,
      duration: 5000, // Show longer for important info
    });
  } else {
    toast.success('Allergy recorded');
  }
};
```

---

## Toast Configuration (Optional)

If you want to customize the default toast behavior, update the Toaster in `layout.tsx`:

```typescript
<Toaster
  position="top-right"           // or "bottom-right"
  richColors                      // Better color coding
  closeButton                     // Allow manual dismiss
  duration={4000}                 // Default duration (ms)
  toastOptions={{
    classNames: {
      error: 'bg-destructive text-destructive-foreground',
      success: 'bg-green-500 text-white',
      warning: 'bg-yellow-500 text-black',
    },
  }}
/>
```

---

## Testing Checklist

- [ ] Login shows success toast
- [ ] Failed login shows error toast
- [ ] Logout shows confirmation toast
- [ ] Create patient shows success toast with patient name
- [ ] Failed patient creation shows error toast
- [ ] Add allergy shows success toast
- [ ] High criticality allergy shows warning toast
- [ ] Add medication shows success toast
- [ ] Stop medication shows success toast
- [ ] Network errors show generic error toast
- [ ] GraphQL errors show error toast with message

---

## Acceptance Criteria

1. **All mutations have feedback** - Every create/update/delete action shows a toast
2. **Errors are visible** - Failed operations show error toasts with helpful messages
3. **Patient safety highlighted** - High-criticality allergies get warning toasts
4. **Consistent UX** - Same toast style and position throughout app
5. **No duplicate toasts** - Actions don't trigger multiple toasts

---

## Files to Modify

1. `apps/clinician-web/src/app/layout.tsx` - Optional: Configure Toaster options
2. `apps/clinician-web/src/contexts/AuthContext.tsx` - Auth toasts
3. `apps/clinician-web/src/components/auth/ChangePasswordModal.tsx`
4. `apps/clinician-web/src/components/patients/PatientFormModal.tsx`
5. `apps/clinician-web/src/components/allergies/AddAllergyModal.tsx`
6. `apps/clinician-web/src/components/medications/AddMedicationModal.tsx`
7. `apps/clinician-web/src/components/medications/MedicationDetailView.tsx`
8. `apps/clinician-web/src/components/cases/CaseFormModal.tsx`
9. `apps/clinician-web/src/components/exercises/CreateExerciseModal.tsx`
10. `apps/clinician-web/src/components/exercises/CreateExercisePrescriptionModal.tsx`
11. `apps/clinician-web/src/lib/apollo-client.tsx` - Optional: Global error handling

---

## Notes for Developer

- **Don't over-toast** - Not every state change needs a toast. Focus on user-initiated actions.
- **Keep messages short** - "Patient created" not "The patient has been successfully created in the system"
- **Use description for details** - Put patient name, medication name, etc. in description, not main message
- **Consider duration** - Important messages (warnings) should stay longer (5000ms)
- **Test on mobile** - Ensure toasts don't block important UI elements
