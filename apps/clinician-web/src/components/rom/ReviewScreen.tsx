'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Button, cn } from '@physio-ai/ui';
import {
  Save,
  X,
  Edit2,
  Check,
  AlertTriangle,
  FileText,
  ClipboardList,
  PlayCircle,
} from 'lucide-react';
import { ROMReplayModal } from './ROMReplayModal';
import type { PoseFrame } from '../../lib/mediapipe/use-pose-landmarker';
import { getMovementConfig, interpretROM, MovementType } from '../../lib/rom/movement-config';

export interface CapturedMeasurement {
  movementType: string;
  side?: 'left' | 'right';
  angle: number;
  timestamp: number;
  frames?: PoseFrame[]; // Pose frames for replay
}

/**
 * Notes for ROM measurements
 * Simplified from full SOAP - complete SOAP documentation will be done
 * at the encounter level when that feature is implemented.
 */
export interface MeasurementNotes {
  /** Optional notes specific to these measurements */
  notes: string;
}

/**
 * @deprecated Use MeasurementNotes instead. Kept for backward compatibility.
 */
export interface SOAPNotes {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
}

export interface ReviewScreenProps {
  /** Patient ID */
  patientId: string;
  /** Captured measurements to review */
  measurements: CapturedMeasurement[];
  /** Callback when save is clicked - now uses simplified notes */
  onSave: (data: { measurements: CapturedMeasurement[]; notes: MeasurementNotes }) => void | Promise<void>;
  /** Callback when cancel is clicked */
  onCancel: () => void;
  /** Callback to redo a specific movement */
  onRedo?: (movementType: string) => void;
  /** Optional className */
  className?: string;
}

/**
 * Review & Edit Screen for ROM Assessment
 *
 * Displays captured measurements with:
 * - Summary table with clinical interpretations
 * - Inline editing of angles
 * - Optional measurement notes (simplified from full SOAP)
 * - Save/Cancel actions
 *
 * Note: Full SOAP documentation will be done at the Encounter level
 * when that feature is implemented. This screen captures measurement-specific
 * notes only.
 */
export function ReviewScreen({
  patientId,
  measurements: initialMeasurements,
  onSave,
  onCancel,
  onRedo,
  className,
}: ReviewScreenProps) {
  // State
  const [measurements, setMeasurements] = useState<CapturedMeasurement[]>(initialMeasurements);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [notes, setNotes] = useState<MeasurementNotes>({ notes: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [previewMeasurement, setPreviewMeasurement] = useState<CapturedMeasurement | null>(null);

  // Generate summary text for display (shows what will be saved)
  const measurementSummary = useMemo(() => {
    return measurements.map(m => {
      const config = getMovementConfig(m.movementType as MovementType);
      const interpretation = interpretROM(m.angle, m.movementType as MovementType);
      const sideLabel = m.side ? ` (${m.side.charAt(0).toUpperCase() + m.side.slice(1)})` : '';
      return `${config.name}${sideLabel}: ${m.angle}° - ${interpretation}`;
    }).join('\n');
  }, [measurements]);

  // Get interpretation color
  const getInterpretationColor = (interpretation: string) => {
    switch (interpretation) {
      case 'normal': return 'bg-green-100 text-green-800';
      case 'functional': return 'bg-yellow-100 text-yellow-800';
      case 'limited': return 'bg-orange-100 text-orange-800';
      case 'severe': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get interpretation label
  const getInterpretationLabel = (interpretation: string) => {
    return interpretation.charAt(0).toUpperCase() + interpretation.slice(1);
  };

  // Handle edit start
  const handleEditStart = (index: number) => {
    setEditingIndex(index);
    setEditValue(measurements[index].angle.toString());
  };

  // Handle edit save
  const handleEditSave = () => {
    if (editingIndex === null) return;

    const newAngle = Math.min(180, Math.max(0, parseInt(editValue) || 0));
    setMeasurements(prev => {
      const updated = [...prev];
      updated[editingIndex] = { ...updated[editingIndex], angle: newAngle };
      return updated;
    });
    setEditingIndex(null);
    setEditValue('');
    setHasChanges(true);
  };

  // Handle edit cancel
  const handleEditCancel = () => {
    setEditingIndex(null);
    setEditValue('');
  };

  // Handle note change
  const handleNoteChange = (value: string) => {
    setNotes({ notes: value });
    setHasChanges(true);
  };

  // Handle save
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await onSave({ measurements, notes });
    } finally {
      setIsSaving(false);
    }
  }, [measurements, notes, onSave]);

  // Handle cancel
  const handleCancel = useCallback(() => {
    if (hasChanges) {
      setShowCancelDialog(true);
    } else {
      onCancel();
    }
  }, [hasChanges, onCancel]);

  // Handle redo
  const handleRedo = (movementType: string) => {
    if (onRedo) {
      onRedo(movementType);
    }
  };

  // Empty state
  if (measurements.length === 0) {
    return (
      <div className={cn('flex items-center justify-center min-h-[400px]', className)}>
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
          <h2 className="text-xl font-semibold mb-2">No Measurements</h2>
          <p className="text-muted-foreground mb-4">No measurements have been captured yet.</p>
          <Button onClick={onCancel}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('max-w-4xl mx-auto p-6 space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-primary" />
            Review Assessment
          </h1>
          <p className="text-muted-foreground">
            {measurements.length} measurement{measurements.length !== 1 ? 's' : ''} captured
          </p>
        </div>
      </div>

      {/* Measurements Table */}
      <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b">
          <h2 className="font-semibold">Captured Measurements</h2>
        </div>
        <div className="divide-y">
          {measurements.map((measurement, index) => {
            const config = getMovementConfig(measurement.movementType as MovementType);
            const interpretation = interpretROM(measurement.angle, measurement.movementType as MovementType);
            const isEditing = editingIndex === index;

            return (
              <div
                key={`${measurement.movementType}-${index}`}
                className="p-4 flex items-center justify-between hover:bg-gray-50"
              >
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    {config.name}
                    {measurement.side && (
                      <span className={cn(
                        'px-1.5 py-0.5 text-xs font-bold rounded',
                        measurement.side === 'left'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-purple-100 text-purple-700'
                      )}>
                        {measurement.side.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">{config.joint}</div>
                </div>

                <div className="flex items-center gap-4">
                  {/* Angle display/edit */}
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-20 px-2 py-1 border rounded text-center text-lg font-semibold"
                        autoFocus
                      />
                      <span className="text-lg">°</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleEditSave}
                        aria-label="Save edit"
                      >
                        <Check className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleEditCancel}
                        aria-label="Cancel edit"
                      >
                        <X className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-2xl font-bold tabular-nums">
                      {measurement.angle}°
                    </div>
                  )}

                  {/* Interpretation badge */}
                  <span
                    className={cn(
                      'px-3 py-1 rounded-full text-sm font-medium',
                      getInterpretationColor(interpretation)
                    )}
                  >
                    {getInterpretationLabel(interpretation)}
                  </span>

                  {/* Actions */}
                  {!isEditing && (
                    <div className="flex items-center gap-1">
                      {/* Preview button - only show if frames exist */}
                      {measurement.frames && measurement.frames.length > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPreviewMeasurement(measurement)}
                          aria-label="Preview replay"
                          title="Preview captured motion"
                        >
                          <PlayCircle className="h-4 w-4 text-primary" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditStart(index)}
                        aria-label="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      {onRedo && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRedo(measurement.movementType)}
                          aria-label="Redo"
                        >
                          Redo
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Measurement Notes */}
      <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h2 className="font-semibold">Measurement Notes</h2>
        </div>
        <div className="p-4 space-y-4">
          {/* Info message about encounter documentation */}
          <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <p>
              Full clinical documentation (SOAP notes) will be completed at the encounter level.
              Use this field for any notes specific to these ROM measurements.
            </p>
          </div>

          {/* Single notes field */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium mb-1">
              Notes <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              id="notes"
              value={notes.notes}
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder="Any observations, patient feedback, or notes specific to these measurements..."
              className="w-full px-3 py-2 border rounded-lg resize-none h-24"
            />
          </div>

          {/* Measurement summary preview */}
          {measurementSummary && (
            <div className="p-3 bg-gray-50 border rounded-lg">
              <p className="text-xs font-medium text-muted-foreground mb-2">Measurement Summary (auto-generated)</p>
              <pre className="text-sm font-mono whitespace-pre-wrap text-gray-700">{measurementSummary}</pre>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t">
        <Button
          variant="outline"
          onClick={handleCancel}
        >
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>

        <Button
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Measurements
            </>
          )}
        </Button>
      </div>

      {/* Cancel Confirmation Dialog */}
      {showCancelDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
            <h3 className="text-lg font-semibold mb-2">Discard Changes?</h3>
            <p className="text-muted-foreground mb-4">
              You have unsaved changes. Are you sure you want to discard them?
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowCancelDialog(false)}
              >
                Keep Editing
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setShowCancelDialog(false);
                  onCancel();
                }}
              >
                Discard Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Replay Modal */}
      {previewMeasurement && (
        <ROMReplayModal
          open={!!previewMeasurement}
          onOpenChange={(open) => !open && setPreviewMeasurement(null)}
          initialFrames={previewMeasurement.frames}
          movementType={previewMeasurement.movementType}
          angle={previewMeasurement.angle}
          side={previewMeasurement.side}
          patientName="Preview"
        />
      )}
    </div>
  );
}

export default ReviewScreen;
