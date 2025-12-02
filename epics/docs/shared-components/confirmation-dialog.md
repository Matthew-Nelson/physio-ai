# Confirmation Dialog Component

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** Patient Safety Critical
**Estimated Effort:** 0.5 day
**Dependencies:** None
**Status:** Planned

---

## Overview

Create a reusable confirmation dialog for destructive or important actions. Currently, the app has no consistent pattern for confirming actions like:
- Stopping a medication
- Resolving a condition
- Deleting an allergy
- Canceling an appointment
- Archiving a patient

### Why This Matters
**Patient Safety:** Accidental clicks on "Stop Medication" or "Resolve Condition" could have clinical consequences. A confirmation step prevents mistakes and creates an audit trail of intentional actions.

---

## Technical Approach

Build on top of the existing `Dialog` component from `@physio-ai/ui` (which uses Radix UI).

### Component API

```typescript
interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  // Content
  title: string;
  description: string | React.ReactNode;

  // Buttons
  confirmLabel?: string;        // Default: "Confirm"
  cancelLabel?: string;         // Default: "Cancel"

  // Variants affect styling
  variant?: 'default' | 'warning' | 'destructive';

  // Callbacks
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;

  // Loading state (for async confirms)
  loading?: boolean;

  // Optional: require typing to confirm (for very destructive actions)
  confirmText?: string;         // User must type this to enable confirm
}
```

---

## Implementation

### File: `apps/clinician-web/src/components/ui/ConfirmationDialog.tsx`

```typescript
'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Input } from '@physio-ai/ui';
import { AlertTriangle, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@physio-ai/ui';

interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string | React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'warning' | 'destructive';
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
  confirmText?: string;
}

const variantConfig = {
  default: {
    icon: AlertCircle,
    iconColor: 'text-blue-500',
    iconBg: 'bg-blue-50',
    buttonVariant: 'default' as const,
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-yellow-600',
    iconBg: 'bg-yellow-50',
    buttonVariant: 'default' as const,
  },
  destructive: {
    icon: Trash2,
    iconColor: 'text-red-600',
    iconBg: 'bg-red-50',
    buttonVariant: 'destructive' as const,
  },
};

export function ConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  onConfirm,
  onCancel,
  loading = false,
  confirmText,
}: ConfirmationDialogProps) {
  const [typedText, setTypedText] = React.useState('');
  const [isConfirming, setIsConfirming] = React.useState(false);

  const config = variantConfig[variant];
  const Icon = config.icon;

  // Reset typed text when dialog closes
  React.useEffect(() => {
    if (!open) {
      setTypedText('');
    }
  }, [open]);

  const canConfirm = confirmText ? typedText === confirmText : true;
  const isLoading = loading || isConfirming;

  const handleConfirm = async () => {
    if (!canConfirm || isLoading) return;

    setIsConfirming(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (error) {
      // Error handling should be done in onConfirm
      console.error('Confirmation action failed:', error);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className={cn('p-2 rounded-full', config.iconBg)}>
              <Icon className={cn('h-6 w-6', config.iconColor)} />
            </div>

            <div className="flex-1">
              <DialogTitle className="text-lg font-semibold">
                {title}
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm text-muted-foreground">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Type to confirm (for destructive actions) */}
        {confirmText && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-muted-foreground">
              Type <span className="font-mono font-semibold">{confirmText}</span> to confirm:
            </p>
            <Input
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={confirmText}
              className="font-mono"
              autoFocus
            />
          </div>
        )}

        <DialogFooter className="mt-6 flex gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={config.buttonVariant}
            onClick={handleConfirm}
            disabled={!canConfirm || isLoading}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

## Usage Examples

### Basic Confirmation
```typescript
const [showConfirm, setShowConfirm] = useState(false);

<Button onClick={() => setShowConfirm(true)}>
  Stop Medication
</Button>

<ConfirmationDialog
  open={showConfirm}
  onOpenChange={setShowConfirm}
  title="Stop Medication?"
  description="This will mark Ibuprofen 400mg as stopped. The medication will remain in the patient's history."
  confirmLabel="Stop Medication"
  variant="warning"
  onConfirm={async () => {
    await stopMedication({ variables: { id: medicationId } });
    toast.success('Medication stopped');
  }}
/>
```

### Destructive Action (Delete)
```typescript
<ConfirmationDialog
  open={showDelete}
  onOpenChange={setShowDelete}
  title="Delete Allergy Record?"
  description={
    <>
      This will permanently delete the allergy record for{' '}
      <strong>Penicillin</strong>. This action cannot be undone.
    </>
  }
  confirmLabel="Delete"
  variant="destructive"
  onConfirm={handleDelete}
/>
```

### High-Risk Action (Type to Confirm)
```typescript
<ConfirmationDialog
  open={showArchive}
  onOpenChange={setShowArchive}
  title="Archive Patient?"
  description="This will archive John Smith's patient record. All associated data will be retained but the patient will no longer appear in active lists."
  confirmLabel="Archive Patient"
  variant="destructive"
  confirmText="ARCHIVE"  // User must type "ARCHIVE" to proceed
  onConfirm={handleArchive}
/>
```

### With Loading State
```typescript
const [deleteLoading, setDeleteLoading] = useState(false);

<ConfirmationDialog
  open={showDelete}
  onOpenChange={setShowDelete}
  title="Delete Exercise?"
  description="This exercise will be removed from the library."
  confirmLabel="Delete"
  variant="destructive"
  loading={deleteLoading}
  onConfirm={async () => {
    setDeleteLoading(true);
    try {
      await deleteExercise({ variables: { id } });
      toast.success('Exercise deleted');
    } finally {
      setDeleteLoading(false);
    }
  }}
/>
```

---

## Convenience Wrapper Hooks

### File: `apps/clinician-web/src/hooks/useConfirmation.ts`

```typescript
import { useState, useCallback } from 'react';

interface UseConfirmationOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'default' | 'warning' | 'destructive';
  confirmText?: string;
}

export function useConfirmation(options: UseConfirmationOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);

  const confirm = useCallback((action: () => Promise<void>) => {
    setPendingAction(() => action);
    setIsOpen(true);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (pendingAction) {
      await pendingAction();
      setPendingAction(null);
    }
  }, [pendingAction]);

  const handleCancel = useCallback(() => {
    setPendingAction(null);
  }, []);

  return {
    isOpen,
    setIsOpen,
    confirm,
    dialogProps: {
      open: isOpen,
      onOpenChange: setIsOpen,
      onConfirm: handleConfirm,
      onCancel: handleCancel,
      ...options,
    },
  };
}
```

### Hook Usage
```typescript
const deleteConfirmation = useConfirmation({
  title: 'Delete Exercise?',
  description: 'This cannot be undone.',
  confirmLabel: 'Delete',
  variant: 'destructive',
});

// Trigger confirmation
<Button onClick={() => deleteConfirmation.confirm(async () => {
  await deleteExercise({ variables: { id } });
})}>
  Delete
</Button>

// Render dialog
<ConfirmationDialog {...deleteConfirmation.dialogProps} />
```

---

## Where to Use

| Action | Variant | Confirm Text Required? |
|--------|---------|----------------------|
| Stop Medication | `warning` | No |
| Resolve Condition | `warning` | No |
| Delete Allergy | `destructive` | No |
| Cancel Appointment | `warning` | No |
| Archive Patient | `destructive` | Yes (`"ARCHIVE"`) |
| Delete Exercise | `destructive` | No |
| Remove from Care Team | `warning` | No |
| Discharge Patient | `warning` | Yes (`"DISCHARGE"`) |

---

## Testing Checklist

- [ ] Dialog opens when trigger is clicked
- [ ] Dialog closes on Cancel click
- [ ] Dialog closes on X button click
- [ ] Dialog closes on backdrop click
- [ ] Dialog closes on Escape key
- [ ] Confirm button triggers onConfirm callback
- [ ] Loading state disables both buttons
- [ ] Loading state shows spinner on confirm button
- [ ] `warning` variant shows yellow icon
- [ ] `destructive` variant shows red icon and red confirm button
- [ ] `confirmText` requires exact match to enable confirm button
- [ ] `confirmText` input resets when dialog closes
- [ ] Async onConfirm handles errors gracefully

---

## Acceptance Criteria

1. **Consistent pattern** - All destructive actions use ConfirmationDialog
2. **Clear messaging** - User knows exactly what will happen
3. **Variant styling** - Visual difference between warning vs destructive
4. **Keyboard accessible** - Can navigate and confirm with keyboard
5. **Loading feedback** - Shows loading state during async operations
6. **Safety option** - Type-to-confirm available for highest-risk actions

---

## Files to Create

1. `apps/clinician-web/src/components/ui/ConfirmationDialog.tsx`
2. `apps/clinician-web/src/hooks/useConfirmation.ts`

## Files to Modify (Add Confirmation Dialogs)

1. `apps/clinician-web/src/components/medications/MedicationDetailView.tsx` - Stop medication
2. `apps/clinician-web/src/components/allergies/AllergyList.tsx` - Delete allergy
3. Future: Condition resolution, appointment cancellation, etc.
