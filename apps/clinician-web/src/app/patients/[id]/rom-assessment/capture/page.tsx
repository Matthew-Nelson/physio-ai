'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CaptureScreenV2 } from '../../../../../components/rom';
import type { CapturedMovementV2, MovementSelection } from '../../../../../components/rom';

/**
 * ROM Assessment Capture Page
 *
 * Fullscreen capture interface for ROM measurements.
 * Uses the enhanced V2 capture flow with:
 * - Multi-phase workflow (instruction → position check → countdown → recording → confirmation)
 * - Ready signal detection (hand raised)
 * - Continuous recording with peak angle detection
 * - Position validation before capture
 * - Side selection (left/right) per movement
 *
 * Reads movement queue from sessionStorage (set by setup page).
 */
export default function ROMCapturePage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.id as string;

  // Now stores movement selections with side info
  const [movements, setMovements] = useState<MovementSelection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load movements from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem('rom-assessment-queue');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.movements && Array.isArray(parsed.movements) && parsed.movements.length > 0) {
          // Handle both old format (string[]) and new format (MovementSelection[])
          const selections: MovementSelection[] = parsed.movements.map((item: string | MovementSelection) => {
            if (typeof item === 'string') {
              // Legacy format - default to left side
              return { movementType: item, side: 'left' as const };
            }
            return item;
          });
          setMovements(selections);
        } else {
          // No movements - redirect back
          router.replace(`/patients/${patientId}/rom-assessment`);
          return;
        }
      } catch {
        router.replace(`/patients/${patientId}/rom-assessment`);
        return;
      }
    } else {
      // No stored movements - redirect back
      router.replace(`/patients/${patientId}/rom-assessment`);
      return;
    }
    setIsLoading(false);
  }, [patientId, router]);

  // Handle assessment complete
  const handleComplete = (captures: CapturedMovementV2[]) => {
    // Transform V2 captures to format expected by review page
    // V2 captures have richer data (peakAngle, minAngle, full frames, side)
    const reviewCaptures = captures.map((c) => ({
      movementType: c.movementType,
      side: c.side, // Include side in review captures
      angle: c.peakAngle, // Use peak angle as the primary measurement
      frames: c.frames,
      timestamp: c.endTimestamp,
      // Additional V2 data preserved for enhanced review
      peakAngle: c.peakAngle,
      minAngle: c.minAngle,
      durationMs: c.durationMs,
      avgConfidence: c.avgConfidence,
    }));

    // Store captures in sessionStorage for review page
    sessionStorage.setItem('rom-captures', JSON.stringify(reviewCaptures));
    router.push(`/patients/${patientId}/rom-assessment/review`);
  };

  // Handle cancel
  const handleCancel = () => {
    router.push(`/patients/${patientId}/rom-assessment`);
  };

  if (isLoading) {
    return (
      <div className="h-screen bg-gray-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <CaptureScreenV2
      movementSelections={movements}
      patientId={patientId}
      onComplete={handleComplete}
      onCancel={handleCancel}
    />
  );
}
