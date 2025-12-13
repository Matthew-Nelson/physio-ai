'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@apollo/client';
import { MainLayout } from '../../../../components/layout/MainLayout';
import { ProtectedRoute } from '../../../../components/auth/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Checkbox } from '@physio-ai/ui';
import { Separator } from '@physio-ai/ui';
import {
  ArrowLeft,
  Activity,
  Play,
  GripVertical,
  User,
  Calendar,
  ChevronRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { GET_PATIENT_DETAIL } from '../../../../lib/graphql-queries';
import {
  getAllMovements,
  getMovementsByJoint,
  MovementType,
} from '../../../../lib/rom/movement-config';

/**
 * Movement selection with side
 * Allows clinician to specify which side (left/right) for each movement
 */
export interface MovementSelection {
  movementType: MovementType;
  side: 'left' | 'right';
}

// Preset movement selections
const PRESETS = {
  'shoulder-screen': {
    name: 'Shoulder Screen',
    description: 'Basic shoulder assessment',
    movements: ['shoulder-flexion', 'shoulder-abduction', 'shoulder-external-rotation'] as MovementType[],
  },
  'knee-screen': {
    name: 'Knee Screen',
    description: 'Basic knee assessment',
    movements: ['knee-flexion', 'knee-extension'] as MovementType[],
  },
  'upper-extremity': {
    name: 'Full Upper Extremity',
    description: 'Complete arm and shoulder assessment',
    movements: [
      'shoulder-flexion',
      'shoulder-abduction',
      'shoulder-external-rotation',
      'shoulder-internal-rotation',
      'elbow-flexion',
    ] as MovementType[],
  },
  'lower-extremity': {
    name: 'Full Lower Extremity',
    description: 'Complete leg and hip assessment',
    movements: ['hip-flexion', 'hip-abduction', 'knee-flexion', 'knee-extension'] as MovementType[],
  },
};

// Local storage key for persisting selections
const STORAGE_KEY = 'rom-assessment-selections';

export default function ROMAssessmentSetupPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params.id as string;

  // Selected movements state (now with side selection)
  const [selectedMovements, setSelectedMovements] = useState<MovementSelection[]>([]);

  // Load saved selections from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Handle legacy format (just movement types) and new format (with side)
          const selections: MovementSelection[] = parsed.map((item: MovementType | MovementSelection) => {
            if (typeof item === 'string') {
              // Legacy format - default to left side
              return { movementType: item, side: 'left' as const };
            }
            return item;
          });
          setSelectedMovements(selections);
        }
      } catch (e) {
        console.error('Failed to parse saved selections:', e);
      }
    }
  }, []);

  // Save selections to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedMovements));
  }, [selectedMovements]);

  // Fetch patient data
  const { data, loading, error } = useQuery(GET_PATIENT_DETAIL, {
    variables: { id: patientId },
  });

  // Get all movements grouped by joint
  const movementsByJoint = useMemo(() => {
    const joints = ['Shoulder', 'Elbow', 'Hip', 'Knee'];
    return joints.map((joint) => ({
      joint,
      movements: getMovementsByJoint(joint),
    }));
  }, []);

  // Check if a movement is selected (regardless of side)
  const isMovementSelected = (movementId: MovementType) => {
    return selectedMovements.some((m) => m.movementType === movementId);
  };

  // Check if a specific side is selected for a movement
  const isSideSelected = (movementId: MovementType, side: 'left' | 'right') => {
    return selectedMovements.some((m) => m.movementType === movementId && m.side === side);
  };

  // Toggle a specific side for a movement (can have both L and R selected)
  const toggleMovementSide = (movementId: MovementType, side: 'left' | 'right') => {
    setSelectedMovements((prev) => {
      const existing = prev.find((m) => m.movementType === movementId && m.side === side);
      if (existing) {
        // Remove this specific side
        return prev.filter((m) => !(m.movementType === movementId && m.side === side));
      }
      // Add this side
      return [...prev, { movementType: movementId, side }];
    });
  };

  // Remove all sides for a movement (used when clicking the main checkbox)
  const removeMovement = (movementId: MovementType) => {
    setSelectedMovements((prev) => prev.filter((m) => m.movementType !== movementId));
  };

  // Toggle movement - if any side selected, remove all; otherwise add left
  const toggleMovement = (movementId: MovementType) => {
    if (isMovementSelected(movementId)) {
      removeMovement(movementId);
    } else {
      setSelectedMovements((prev) => [...prev, { movementType: movementId, side: 'left' }]);
    }
  };

  // Remove a specific selection from the queue (by index)
  const removeFromQueue = (index: number) => {
    setSelectedMovements((prev) => prev.filter((_, i) => i !== index));
  };

  // Apply preset (all with left side by default)
  const applyPreset = (presetKey: keyof typeof PRESETS) => {
    const movements = PRESETS[presetKey].movements.map((m) => ({
      movementType: m,
      side: 'left' as const,
    }));
    setSelectedMovements(movements);
  };

  // Clear all selections
  const clearSelections = () => {
    setSelectedMovements([]);
  };

  // Start assessment
  const startAssessment = () => {
    if (selectedMovements.length === 0) return;

    // Store selected movements (with sides) in sessionStorage for capture page
    sessionStorage.setItem(
      'rom-assessment-queue',
      JSON.stringify({
        patientId,
        movements: selectedMovements, // Now includes side for each movement
        startedAt: new Date().toISOString(),
      })
    );

    // Navigate to capture page
    router.push(`/patients/${patientId}/rom-assessment/capture`);
  };

  // Calculate age from DOB
  const calculateAge = (dob: string) => {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading patient details...</p>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  if (error || !data?.patient) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/patients">
          <div className="flex items-center justify-center h-[60vh]">
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle className="text-destructive flex items-center">
                  <AlertCircle className="mr-2 h-5 w-5" />
                  Patient Not Found
                </CardTitle>
                <CardDescription>
                  {error?.message || 'The patient you are looking for does not exist.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push('/patients')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Patients
                </Button>
              </CardContent>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  const patient = data.patient;

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/patients">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push(`/patients/${patientId}`)}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                  <Activity className="h-6 w-6 text-primary" />
                  ROM Assessment
                </h1>
                <p className="text-muted-foreground">
                  Select movements to assess range of motion
                </p>
              </div>
            </div>
          </div>

          {/* Patient Info Card */}
          <Card>
            <CardContent className="py-4">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h2 className="font-semibold text-lg">
                    {patient.firstName} {patient.lastName}
                  </h2>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {calculateAge(patient.dateOfBirth)} years old
                    </span>
                    {patient.medicalRecordNumber && (
                      <span className="font-mono">MRN: {patient.medicalRecordNumber}</span>
                    )}
                  </div>
                </div>
                <Badge variant="outline" className="text-sm">
                  {selectedMovements.length} movement{selectedMovements.length !== 1 ? 's' : ''} selected
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Quick Presets */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Presets</CardTitle>
              <CardDescription>
                Select a preset to quickly choose common movement combinations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(PRESETS).map(([key, preset]) => (
                  <Button
                    key={key}
                    variant="outline"
                    className="h-auto py-3 flex flex-col items-start text-left"
                    onClick={() => applyPreset(key as keyof typeof PRESETS)}
                  >
                    <span className="font-medium">{preset.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {preset.movements.length} movements
                    </span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Movement Selection */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Select Movements</CardTitle>
                  <CardDescription>
                    Choose individual movements or use presets above
                  </CardDescription>
                </div>
                {selectedMovements.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearSelections}>
                    Clear All
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {movementsByJoint.map(({ joint, movements }) => (
                <div key={joint}>
                  <h3 className="font-medium text-sm text-muted-foreground mb-3">
                    {joint}
                  </h3>
                  <div className="grid gap-2">
                    {movements.map((movement) => {
                      const isSelected = isMovementSelected(movement.id);
                      const leftSelected = isSideSelected(movement.id, 'left');
                      const rightSelected = isSideSelected(movement.id, 'right');
                      const bothSelected = leftSelected && rightSelected;

                      return (
                        <div
                          key={movement.id}
                          className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                            isSelected ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                          }`}
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleMovement(movement.id)}
                          />
                          <div className="flex-1 cursor-pointer" onClick={() => toggleMovement(movement.id)}>
                            <div className="font-medium">{movement.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {movement.description}
                            </div>
                          </div>

                          {/* Side selection - L and R can be selected independently */}
                          {movement.side !== 'bilateral' && (
                            <div className="flex items-center gap-1 bg-muted rounded-md p-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleMovementSide(movement.id, 'left');
                                }}
                                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                                  leftSelected
                                    ? 'bg-blue-600 text-white'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-blue-600/20'
                                }`}
                                title="Add/remove LEFT side"
                              >
                                L
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleMovementSide(movement.id, 'right');
                                }}
                                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                                  rightSelected
                                    ? 'bg-purple-600 text-white'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-purple-600/20'
                                }`}
                                title="Add/remove RIGHT side"
                              >
                                R
                              </button>
                            </div>
                          )}

                          {/* Show count if both sides selected */}
                          {bothSelected && (
                            <Badge variant="outline" className="text-xs">
                              ×2
                            </Badge>
                          )}

                          <Badge variant="secondary" className="text-xs">
                            {movement.plane}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                  <Separator className="mt-4" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Selected Queue Preview */}
          {selectedMovements.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Assessment Queue</CardTitle>
                <CardDescription>
                  {selectedMovements.length} measurement{selectedMovements.length !== 1 ? 's' : ''} will be assessed in this order
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {selectedMovements.map((selection, index) => {
                    const movement = getAllMovements().find((m) => m.id === selection.movementType);
                    if (!movement) return null;

                    return (
                      <div
                        key={`${selection.movementType}-${selection.side}-${index}`}
                        className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
                      >
                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                          {index + 1}
                        </div>
                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
                        <div className="flex-1">
                          <span className="font-medium">{movement.name}</span>
                          <span className="text-xs text-muted-foreground ml-2">
                            ({movement.joint})
                          </span>
                        </div>

                        {/* Side indicator badge */}
                        {movement.side !== 'bilateral' && (
                          <span
                            className={`px-3 py-1 text-xs font-bold rounded ${
                              selection.side === 'left'
                                ? 'bg-blue-600 text-white'
                                : 'bg-purple-600 text-white'
                            }`}
                          >
                            {selection.side === 'left' ? 'LEFT' : 'RIGHT'}
                          </span>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 hover:bg-destructive/20 hover:text-destructive"
                          onClick={() => removeFromQueue(index)}
                          title="Remove from queue"
                        >
                          ×
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4">
            <Button variant="outline" onClick={() => router.push(`/patients/${patientId}`)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>

            <Button
              size="lg"
              disabled={selectedMovements.length === 0}
              onClick={startAssessment}
              className="min-w-[200px]"
            >
              <Play className="mr-2 h-4 w-4" />
              Start Assessment
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
