'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useApolloClient } from '@apollo/client';
import { toast } from 'sonner';
import { MainLayout } from '../../../../../components/layout/MainLayout';
import { ProtectedRoute } from '../../../../../components/auth/ProtectedRoute';
import { ReviewScreen, CapturedMeasurement, SOAPNotes } from '../../../../../components/rom';
import { useAuth } from '../../../../../contexts/AuthContext';
import { saveROMAssessment } from '../../../../../lib/rom/rom-assessment-service';
import { Loader2 } from 'lucide-react';

/**
 * ROM Assessment Review Page
 *
 * Displays captured measurements for review before saving.
 * Reads captures from sessionStorage (set by capture page).
 * Saves to backend via GraphQL mutations with encrypted keyframes.
 */
export default function ROMReviewPage() {
  const params = useParams();
  const router = useRouter();
  const client = useApolloClient();
  const { user } = useAuth();
  const patientId = params.id as string;

  const [measurements, setMeasurements] = useState<CapturedMeasurement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Load captures from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem('rom-captures');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Convert from CapturedMovement to CapturedMeasurement format
          const measurements: CapturedMeasurement[] = parsed.map((capture: {
            movementType: string;
            angle: number;
            timestamp: number;
            frames?: unknown[];
          }) => ({
            movementType: capture.movementType,
            angle: capture.angle,
            timestamp: capture.timestamp,
            frames: capture.frames,
          }));
          setMeasurements(measurements);
        } else {
          // No captures - redirect back
          router.replace(`/patients/${patientId}/rom-assessment`);
          return;
        }
      } catch {
        router.replace(`/patients/${patientId}/rom-assessment`);
        return;
      }
    } else {
      // No stored captures - redirect back
      router.replace(`/patients/${patientId}/rom-assessment`);
      return;
    }
    setIsLoading(false);
  }, [patientId, router]);

  // Handle save with backend integration
  const handleSave = async (data: { measurements: CapturedMeasurement[]; notes: SOAPNotes }) => {
    setSaveError(null);

    // Get organization ID from user context
    const organizationId = user?.organizationId;
    if (!organizationId) {
      toast.error('Unable to save assessment', {
        description: 'Organization context not found. Please try logging in again.',
      });
      return;
    }

    try {
      // Save to backend
      const result = await saveROMAssessment(client, {
        patientId,
        measurements: data.measurements,
        notes: data.notes,
        organizationId,
      });

      if (result.success) {
        // Clear session storage
        sessionStorage.removeItem('rom-captures');
        sessionStorage.removeItem('rom-assessment-queue');

        // Show success toast
        toast.success('ROM Assessment Saved', {
          description: `${data.measurements.length} measurement${data.measurements.length !== 1 ? 's' : ''} saved successfully.`,
        });

        // Navigate back to patient page
        router.push(`/patients/${patientId}?rom_saved=true`);
      } else {
        // Show error with details
        const errorMessage = result.errors.length > 0
          ? result.errors.join('. ')
          : 'Failed to save assessment. Please try again.';

        setSaveError(errorMessage);
        toast.error('Failed to save assessment', {
          description: errorMessage,
          action: {
            label: 'Retry',
            onClick: () => handleSave(data),
          },
        });
      }
    } catch (error) {
      console.error('Save error:', error);
      const errorMessage = error instanceof Error
        ? error.message
        : 'An unexpected error occurred. Please try again.';

      setSaveError(errorMessage);
      toast.error('Failed to save assessment', {
        description: errorMessage,
        action: {
          label: 'Retry',
          onClick: () => handleSave(data),
        },
      });
    }
  };

  // Handle cancel
  const handleCancel = () => {
    // Clear session storage
    sessionStorage.removeItem('rom-captures');
    sessionStorage.removeItem('rom-assessment-queue');

    router.push(`/patients/${patientId}`);
  };

  // Handle redo - go back to capture for specific movement
  const handleRedo = (movementType: string) => {
    // Store current measurements minus the one being redone
    const remaining = measurements.filter(m => m.movementType !== movementType);
    sessionStorage.setItem('rom-captures', JSON.stringify(remaining));

    // Store movement to redo
    sessionStorage.setItem('rom-assessment-queue', JSON.stringify({
      patientId,
      movements: [movementType],
      startedAt: new Date().toISOString(),
      isRedo: true,
    }));

    router.push(`/patients/${patientId}/rom-assessment/capture`);
  };

  if (isLoading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading assessment...</p>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/patients">
        {saveError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{saveError}</p>
          </div>
        )}
        <ReviewScreen
          patientId={patientId}
          measurements={measurements}
          onSave={handleSave}
          onCancel={handleCancel}
          onRedo={handleRedo}
        />
      </MainLayout>
    </ProtectedRoute>
  );
}
