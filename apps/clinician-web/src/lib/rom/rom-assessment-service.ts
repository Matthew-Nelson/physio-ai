/**
 * ROM Assessment Service
 *
 * Handles saving ROM assessments to the backend.
 * Integrates with:
 * - GraphQL mutations (createROMAssessment, createROMKeyframesBatch)
 * - Movement config for interpretation
 *
 * NOTE: Encryption removed for MVP simplicity. Keyframes are stored as raw JSON.
 * TODO: Implement proper encryption with KMS for production if needed.
 */

import type { ApolloClient } from '@apollo/client';
import {
  CREATE_ROM_ASSESSMENT,
  CREATE_ROM_KEYFRAMES_BATCH,
  GET_ROM_OBSERVATIONS,
} from '../graphql-queries';
import { interpretROM, MovementType, getMovementConfig } from './movement-config';
import type { PoseFrame } from '../mediapipe/use-pose-landmarker';
import type {
  CapturedMeasurement as ReviewCapturedMeasurement,
  MeasurementNotes as ReviewMeasurementNotes,
} from '../../components/rom/ReviewScreen';

// Re-export types from ReviewScreen for consistency
export type CapturedMeasurement = ReviewCapturedMeasurement;
export type MeasurementNotes = ReviewMeasurementNotes;

/**
 * Input for saving an assessment
 */
export interface SaveAssessmentInput {
  patientId: string;
  encounterId?: string;
  measurements: CapturedMeasurement[];
  notes: MeasurementNotes;
  organizationId: string;
}

/**
 * Result of saving an assessment
 */
export interface SaveAssessmentResult {
  success: boolean;
  observationIds: string[];
  keyframeIds: string[];
  errors: string[];
}

/**
 * Save a complete ROM assessment to the backend
 *
 * Flow:
 * 1. Transform measurements to observation format
 * 2. Call createROMAssessment mutation (batch create observations)
 * 3. For each measurement with frames, encrypt and save keyframes
 * 4. Return result with IDs for confirmation
 */
export async function saveROMAssessment(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: ApolloClient<any>,
  input: SaveAssessmentInput
): Promise<SaveAssessmentResult> {
  const { patientId, encounterId, measurements, notes, organizationId } = input;
  const errors: string[] = [];
  const observationIds: string[] = [];
  const keyframeIds: string[] = [];

  try {
    // Step 1: Transform measurements to observation input format
    const observationMeasurements = measurements.map((m) => {
      const config = getMovementConfig(m.movementType as MovementType);
      const interpretation = interpretROM(m.angle, m.movementType as MovementType);

      return {
        movementType: m.movementType,
        angle: m.angle,
        interpretation, // Backend expects lowercase enum: 'normal', 'functional', 'limited', 'severe'
        bodySite: config.joint.toLowerCase(),
        laterality: (m as { side?: string }).side || config.side || undefined,
        observationDate: new Date(m.timestamp).toISOString(),
        notes: notes.notes || undefined,
      };
    });

    // Step 2: Create ROM observations in batch
    const assessmentResult = await client.mutate({
      mutation: CREATE_ROM_ASSESSMENT,
      variables: {
        input: {
          patientId,
          encounterId: encounterId || null,
          measurements: observationMeasurements,
        },
      },
      // Update cache after mutation
      refetchQueries: [
        { query: GET_ROM_OBSERVATIONS, variables: { patientId } },
      ],
    });

    if (assessmentResult.errors) {
      errors.push(...assessmentResult.errors.map((e) => e.message));
    }

    const createdObservations = assessmentResult.data?.createROMAssessment || [];
    observationIds.push(...createdObservations.map((o: { id: string }) => o.id));

    // Step 3: For measurements with frames, save keyframes as raw JSON
    // TODO: Rename 'encryptedData' field to 'data' in a future migration
    const measurementsWithFrames = measurements.filter(
      (m) => m.frames && m.frames.length > 0
    );

    for (let i = 0; i < measurementsWithFrames.length; i++) {
      const measurement = measurementsWithFrames[i];
      // Find the corresponding observation by matching movement type AND side
      const observationIndex = measurements.findIndex(
        (m) => m.movementType === measurement.movementType && m.side === measurement.side
      );
      const observationId = observationIds[observationIndex];

      if (!observationId || !measurement.frames) {
        continue;
      }

      try {
        // Prepare raw JSON payload (no encryption for MVP)
        const frameData = {
          frames: measurement.frames as PoseFrame[],
          metadata: {
            movementType: measurement.movementType,
            side: measurement.side,
            angle: measurement.angle,
            frameCount: measurement.frames.length,
            capturedAt: new Date(measurement.timestamp).toISOString(),
            organizationId,
            patientId,
          },
        };

        // Create the keyframe attachment
        const keyframeResult = await client.mutate({
          mutation: CREATE_ROM_KEYFRAMES_BATCH,
          variables: {
            input: {
              observationId,
              patientId,
              keyframes: [
                {
                  // TODO: Rename this field from 'encryptedData' to 'data' in future
                  encryptedData: JSON.stringify(frameData),
                  encryptionAlgorithm: 'none', // Raw JSON, no encryption
                  frameNumber: 0,
                  timestampMs: String(measurement.timestamp), // GraphQL requires String for large timestamps
                  metadata: JSON.stringify({
                    movementType: measurement.movementType,
                    side: measurement.side,
                    angle: measurement.angle,
                    frameCount: measurement.frames.length,
                    capturedAt: new Date(measurement.timestamp).toISOString(),
                  }),
                },
              ],
            },
          },
        });

        if (keyframeResult.data?.createROMKeyframesBatch) {
          keyframeIds.push(
            ...keyframeResult.data.createROMKeyframesBatch.map(
              (k: { id: string }) => k.id
            )
          );
        }
      } catch (saveError) {
        console.error('Failed to save keyframes:', saveError);
        errors.push(
          `Failed to save keyframes for ${measurement.movementType}: ${
            saveError instanceof Error ? saveError.message : 'Unknown error'
          }`
        );
        // Continue with other measurements even if one fails
      }
    }

    return {
      success: errors.length === 0 && observationIds.length > 0,
      observationIds,
      keyframeIds,
      errors,
    };
  } catch (error) {
    console.error('Failed to save ROM assessment:', error);
    return {
      success: false,
      observationIds,
      keyframeIds,
      errors: [
        error instanceof Error ? error.message : 'Failed to save assessment',
      ],
    };
  }
}

/**
 * Helper to format assessment data for display
 */
export function formatAssessmentSummary(
  measurements: CapturedMeasurement[]
): string {
  return measurements
    .map((m) => {
      const config = getMovementConfig(m.movementType as MovementType);
      const interpretation = interpretROM(m.angle, m.movementType as MovementType);
      return `${config.name}: ${m.angle}° (${interpretation})`;
    })
    .join(', ');
}

/**
 * Group observations by date for history display
 */
export function groupObservationsByDate(
  observations: Array<{
    id: string;
    observationType: string;
    valueQuantity: number;
    interpretation: string;
    observationDate: string;
  }>
): Map<string, typeof observations> {
  const grouped = new Map<string, typeof observations>();

  observations.forEach((obs) => {
    const date = new Date(obs.observationDate).toDateString();
    const existing = grouped.get(date) || [];
    existing.push(obs);
    grouped.set(date, existing);
  });

  return grouped;
}
