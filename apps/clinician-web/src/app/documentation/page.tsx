"use client";

/**
 * Documentation Dashboard (/documentation)
 *
 * Shows notes that need attention (documentation or signature).
 * Helps clinicians catch up on their documentation backlog.
 */

import React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@apollo/client';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Skeleton,
} from '@physio-ai/ui';
import {
  GET_MY_OPEN_ENCOUNTERS,
  GET_INCOMPLETE_ENCOUNTERS_COUNT,
} from '@/lib/graphql-queries';
import {
  FileText,
  Clock,
  CheckCircle2,
  PenLine,
  User,
  Calendar,
  AlertCircle,
  PartyPopper,
} from 'lucide-react';

type NoteType = 'initial_evaluation' | 'daily_note' | 'progress_note' | 're_evaluation' | 'discharge_summary';

const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  initial_evaluation: 'Initial Eval',
  daily_note: 'Daily Note',
  progress_note: 'Progress Note',
  re_evaluation: 'Re-Eval',
  discharge_summary: 'Discharge',
};

interface Encounter {
  id: string;
  patientId: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
  };
  encounterClass: string;
  noteType: NoteType;
  status: string;
  periodStart: string;
  periodEnd: string | null;
  documentationStatus: string;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
  case?: {
    id: string;
    diagnosis: string;
  };
  createdAt: string;
  updatedAt: string;
}

export default function DocumentationDashboardPage() {
  const router = useRouter();

  // Fetch open encounters (in_progress or needs_documentation)
  const {
    data: encountersData,
    loading: encountersLoading,
    error: encountersError,
  } = useQuery(GET_MY_OPEN_ENCOUNTERS, {
    pollInterval: 60000, // Refresh every 60 seconds
    fetchPolicy: 'network-only',
  });

  // Fetch count for stats
  const { data: countData } = useQuery(GET_INCOMPLETE_ENCOUNTERS_COUNT, {
    pollInterval: 60000,
  });

  const encounters: Encounter[] = encountersData?.myOpenEncounters || [];
  const incompleteCount = countData?.incompleteEncountersCount || encounters.length;

  // Sort by oldest first (FIFO - catch up on backlog)
  const sortedEncounters = [...encounters].sort(
    (a, b) => new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime()
  );

  // Calculate time since visit
  const getTimeSince = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    }
    if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    }
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
  };

  // Get oldest encounter for stats
  const oldestEncounter = sortedEncounters[0];
  const oldestTimeSince = oldestEncounter ? getTimeSince(oldestEncounter.periodEnd || oldestEncounter.periodStart) : null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  // Loading state
  if (encountersLoading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/documentation">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
              <p className="text-muted-foreground">Notes that need your attention</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
            <Skeleton className="h-64" />
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  // Error state
  if (encountersError) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/documentation">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
              <p className="text-muted-foreground">Notes that need your attention</p>
            </div>
            <Card className="p-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span>Failed to load documentation queue: {encountersError.message}</span>
              </div>
            </Card>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/documentation">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
            <p className="text-muted-foreground">Notes that need your attention</p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Notes Needing Attention</CardDescription>
                <CardTitle className="text-4xl">{incompleteCount}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">
                  {incompleteCount === 0 ? (
                    <span className="text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      All caught up!
                    </span>
                  ) : (
                    <span className="text-amber-600 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Pending documentation
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Oldest Note</CardDescription>
                <CardTitle className="text-2xl">
                  {oldestTimeSince || 'None'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">
                  {oldestEncounter ? (
                    <span>
                      {oldestEncounter.patient.firstName} {oldestEncounter.patient.lastName}
                    </span>
                  ) : (
                    'No pending notes'
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>In Progress</CardDescription>
                <CardTitle className="text-4xl">
                  {encounters.filter((e) => e.status === 'in_progress').length}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">
                  Active encounters
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Notes List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                Documentation Queue
              </CardTitle>
              <CardDescription>
                Click a note to continue documenting. Oldest notes shown first.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sortedEncounters.length > 0 ? (
                <div className="space-y-2">
                  {sortedEncounters.map((encounter) => {
                    const isInProgress = encounter.status === 'in_progress';
                    const timeSince = getTimeSince(encounter.periodEnd || encounter.periodStart);

                    return (
                      <div
                        key={encounter.id}
                        className={`flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
                          isInProgress
                            ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30'
                            : 'border-orange-200 bg-orange-50/30 dark:border-orange-800 dark:bg-orange-950/20'
                        }`}
                        onClick={() => router.push(`/notes/${encounter.id}`)}
                      >
                        <div className="flex items-center gap-4">
                          {/* Status Icon */}
                          {isInProgress ? (
                            <div className="p-2 bg-blue-100 rounded-full dark:bg-blue-900">
                              <PenLine className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                          ) : (
                            <div className="p-2 bg-orange-100 rounded-full dark:bg-orange-900">
                              <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                            </div>
                          )}

                          <div>
                            {/* Patient Name and Note Type */}
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">
                                {encounter.patient.firstName} {encounter.patient.lastName}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {NOTE_TYPE_LABELS[encounter.noteType] || encounter.noteType}
                              </Badge>
                            </div>

                            {/* Date and Status */}
                            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(encounter.periodStart)} at {formatTime(encounter.periodStart)}
                              </span>
                              {encounter.case?.diagnosis && (
                                <span>• {encounter.case.diagnosis}</span>
                              )}
                            </div>

                            {/* Time Since */}
                            <div className="mt-1">
                              {isInProgress ? (
                                <Badge variant="outline" className="text-xs border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300">
                                  In Progress
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs border-orange-300 text-orange-700 dark:border-orange-700 dark:text-orange-300">
                                  Needs documentation • {timeSince}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* SOAP Completeness and Action */}
                        <div className="flex items-center gap-4">
                          {/* SOAP Progress Bars */}
                          <div className="flex items-center gap-1">
                            {['subjective', 'objective', 'assessment', 'plan'].map((field) => (
                              <div
                                key={field}
                                className={`w-2 h-6 rounded-sm ${
                                  encounter[field as keyof Encounter]
                                    ? 'bg-green-500'
                                    : 'bg-gray-200 dark:bg-gray-700'
                                }`}
                                title={`${field.charAt(0).toUpperCase() + field.slice(1)}: ${
                                  encounter[field as keyof Encounter] ? 'Complete' : 'Empty'
                                }`}
                              />
                            ))}
                          </div>

                          <Button size="sm">
                            Continue
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 dark:bg-green-900">
                    <PartyPopper className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">All caught up!</h3>
                  <p className="text-muted-foreground">
                    You have no notes waiting for documentation.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
