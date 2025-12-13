'use client';

import React, { useState } from 'react';
import { useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge } from '@physio-ai/ui';
import { Activity, Plus, ChevronDown, ChevronUp, Loader2, TrendingUp, TrendingDown, Minus, PlayCircle } from 'lucide-react';
import { GET_ROM_OBSERVATIONS } from '../../lib/graphql-queries';
import { getMovementConfig, MovementType } from '../../lib/rom/movement-config';
import { ROMReplayModal } from './ROMReplayModal';
import { useAuth } from '../../contexts/AuthContext';

interface ROMObservation {
  id: string;
  observationType: string;
  valueQuantity: number;
  valueUnit: string;
  interpretation: string;
  bodySite: string;
  laterality: string;
  observationDate: string;
  notes?: string;
  performer?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  mediaAttachments?: Array<{
    id: string;
    mediaType: string;
  }>;
}

interface ROMHistorySectionProps {
  patientId: string;
  patientName?: string;
}

interface GroupedAssessment {
  date: string;
  observations: ROMObservation[];
  performer?: { firstName: string; lastName: string };
}

/**
 * ROM History Section Component
 *
 * Displays ROM assessment history on the patient detail page.
 * Features:
 * - Groups observations by date/session
 * - Expandable rows showing all measurements
 * - Clinical interpretation badges
 * - Trend indicators (vs previous assessment)
 * - New Assessment button
 */
export function ROMHistorySection({ patientId, patientName }: ROMHistorySectionProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [replayModalOpen, setReplayModalOpen] = useState(false);
  const [selectedObservation, setSelectedObservation] = useState<ROMObservation | null>(null);

  const { data, loading, error } = useQuery(GET_ROM_OBSERVATIONS, {
    variables: { patientId },
    fetchPolicy: 'cache-and-network',
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };


  // Group observations by date
  const groupByDate = (observations: ROMObservation[]): GroupedAssessment[] => {
    const groups = new Map<string, ROMObservation[]>();

    observations.forEach((obs) => {
      const date = new Date(obs.observationDate).toDateString();
      const existing = groups.get(date) || [];
      existing.push(obs);
      groups.set(date, existing);
    });

    return Array.from(groups.entries())
      .map(([date, observations]) => ({
        date,
        observations: observations.sort((a, b) =>
          new Date(b.observationDate).getTime() - new Date(a.observationDate).getTime()
        ),
        performer: observations[0]?.performer,
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  // Get interpretation badge color
  const getInterpretationColor = (interpretation: string) => {
    switch (interpretation?.toLowerCase()) {
      case 'normal':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'functional':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100';
      case 'limited':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100';
      case 'severe':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-100';
    }
  };

  // Get summary for a group of observations
  const getAssessmentSummary = (observations: ROMObservation[]): string => {
    const byJoint = new Map<string, string[]>();

    observations.forEach((obs) => {
      try {
        const config = getMovementConfig(obs.observationType as MovementType);
        const joint = config.joint;
        const existing = byJoint.get(joint) || [];
        if (!existing.includes(obs.interpretation)) {
          existing.push(obs.interpretation);
        }
        byJoint.set(joint, existing);
      } catch {
        // Unknown movement type, skip
      }
    });

    return Array.from(byJoint.entries())
      .map(([joint, interpretations]) => {
        const worst = interpretations.includes('severe')
          ? 'Severe'
          : interpretations.includes('limited')
          ? 'Limited'
          : interpretations.includes('functional')
          ? 'Functional'
          : 'Normal';
        return `${joint}: ${worst}`;
      })
      .join(', ');
  };

  // Get movement display name
  const getMovementName = (movementType: string): string => {
    try {
      const config = getMovementConfig(movementType as MovementType);
      return config.name;
    } catch {
      return movementType.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    }
  };

  // Calculate trend compared to previous assessment
  const getTrendIndicator = (
    currentObs: ROMObservation,
    groupedAssessments: GroupedAssessment[],
    currentIndex: number
  ): { icon: React.ReactNode; label: string } | null => {
    if (currentIndex >= groupedAssessments.length - 1) {
      return null; // No previous assessment to compare
    }

    const previousGroup = groupedAssessments[currentIndex + 1];
    const previousObs = previousGroup.observations.find(
      (o) => o.observationType === currentObs.observationType
    );

    if (!previousObs) {
      return null; // Same movement not in previous assessment
    }

    const diff = currentObs.valueQuantity - previousObs.valueQuantity;
    if (Math.abs(diff) < 3) {
      return { icon: <Minus className="h-3 w-3 text-gray-400" />, label: 'No change' };
    } else if (diff > 0) {
      return {
        icon: <TrendingUp className="h-3 w-3 text-green-500" />,
        label: `+${diff}° from last`,
      };
    } else {
      return {
        icon: <TrendingDown className="h-3 w-3 text-red-500" />,
        label: `${diff}° from last`,
      };
    }
  };

  const observations: ROMObservation[] = data?.observationsByCategory || [];
  const groupedAssessments = groupByDate(observations);

  if (loading && !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="mr-2 h-5 w-5" />
            ROM Assessments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading history...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="mr-2 h-5 w-5" />
            ROM Assessments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-red-600">
            <p className="text-sm">Failed to load ROM history</p>
            <p className="text-xs mt-1 text-muted-foreground">{error.message}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Activity className="mr-2 h-5 w-5" />
            ROM Assessments
          </CardTitle>
          <Button
            size="sm"
            onClick={() => router.push(`/patients/${patientId}/rom-assessment`)}
          >
            <Plus className="mr-2 h-4 w-4" />
            New Assessment
          </Button>
        </div>
        <CardDescription>
          Range of motion measurements and evaluations
        </CardDescription>
      </CardHeader>
      <CardContent>
        {groupedAssessments.length > 0 ? (
          <div className="space-y-3">
            {groupedAssessments.slice(0, 10).map((group, groupIndex) => {
              const isExpanded = expandedDate === group.date;

              return (
                <div
                  key={group.date}
                  className="border rounded-lg overflow-hidden"
                >
                  {/* Assessment Header - Clickable to expand */}
                  <button
                    onClick={() => setExpandedDate(isExpanded ? null : group.date)}
                    className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">
                          {formatDate(group.observations[0].observationDate)}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {group.observations.length} measurement{group.observations.length !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {getAssessmentSummary(group.observations)}
                      </p>
                      {group.performer && (
                        <p className="text-xs text-muted-foreground mt-1">
                          By {group.performer.firstName} {group.performer.lastName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="border-t bg-muted/20 p-4">
                      <div className="space-y-3">
                        {group.observations.map((obs) => {
                          const trend = getTrendIndicator(obs, groupedAssessments, groupIndex);

                          return (
                            <div
                              key={obs.id}
                              className="flex items-center justify-between py-2 border-b last:border-b-0"
                            >
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">
                                    {getMovementName(obs.observationType)}
                                  </span>
                                  {obs.laterality && (
                                    <span className="text-xs text-muted-foreground capitalize">
                                      ({obs.laterality})
                                    </span>
                                  )}
                                </div>
                                {obs.notes && (
                                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                    {obs.notes}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-3">
                                {/* Trend indicator */}
                                {trend && (
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    {trend.icon}
                                    <span className="hidden sm:inline">{trend.label}</span>
                                  </div>
                                )}

                                {/* Angle value */}
                                <span className="text-lg font-semibold tabular-nums w-16 text-right">
                                  {obs.valueQuantity}°
                                </span>

                                {/* Interpretation badge */}
                                <Badge
                                  className={`${getInterpretationColor(obs.interpretation)} capitalize text-xs w-20 justify-center`}
                                >
                                  {obs.interpretation?.toLowerCase() || 'N/A'}
                                </Badge>

                                {/* Replay button for individual observation */}
                                {obs.mediaAttachments && obs.mediaAttachments.length > 0 && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedObservation(obs);
                                      setReplayModalOpen(true);
                                    }}
                                  >
                                    <PlayCircle className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* View Replay button - shows if any observation has media */}
                      {group.observations.some(obs => obs.mediaAttachments && obs.mediaAttachments.length > 0) && (
                        <div className="mt-4 pt-3 border-t flex justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Select first observation with media
                              const obsWithMedia = group.observations.find(
                                obs => obs.mediaAttachments && obs.mediaAttachments.length > 0
                              );
                              if (obsWithMedia) {
                                setSelectedObservation(obsWithMedia);
                                setReplayModalOpen(true);
                              }
                            }}
                          >
                            <PlayCircle className="mr-2 h-4 w-4" />
                            View Replay
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {groupedAssessments.length > 10 && (
              <div className="text-center pt-2">
                <Button variant="link" size="sm">
                  View all {groupedAssessments.length} assessments
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm mb-4">No ROM assessments recorded yet</p>
            <Button
              size="sm"
              onClick={() => router.push(`/patients/${patientId}/rom-assessment`)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Start First Assessment
            </Button>
          </div>
        )}
      </CardContent>

      {/* Replay Modal */}
      {selectedObservation && (
        <ROMReplayModal
          open={replayModalOpen}
          onOpenChange={setReplayModalOpen}
          observationId={selectedObservation.id}
          organizationId={user?.organizationId || ''}
          movementType={selectedObservation.observationType}
          angle={selectedObservation.valueQuantity}
          patientName={patientName}
        />
      )}
    </Card>
  );
}

export default ROMHistorySection;
