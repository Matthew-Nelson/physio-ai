"use client";

import { use } from 'react';
import { useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Skeleton,
  Alert,
  Separator,
} from '@physio-ai/ui';
import { ArrowLeft, Edit, Trash2, Dumbbell, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { MainLayout } from '../../../components/layout/MainLayout';
import { GET_EXERCISE } from '../../../lib/graphql-queries';

export default function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { data, loading, error } = useQuery(GET_EXERCISE, {
    variables: { id },
  });

  const exercise = data?.exercise;

  const getDifficultyColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'beginner':
        return 'bg-green-100 text-green-800';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </MainLayout>
    );
  }

  if (error || !exercise) {
    return (
      <MainLayout>
        <Alert variant="destructive">
          <p>Error loading exercise: {error?.message || 'Exercise not found'}</p>
        </Alert>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push(`/exercises/${exercise.id}/edit`)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            {!exercise.isShared && (
              <Button variant="destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Exercise Information */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <CardTitle className="text-3xl">{exercise.name}</CardTitle>
                <div className="flex gap-2">
                  <Badge className={getDifficultyColor(exercise.difficultyLevel)}>
                    {exercise.difficultyLevel}
                  </Badge>
                  <Badge variant="secondary">
                    <Dumbbell className="h-3 w-3 mr-1" />
                    {exercise.category}
                  </Badge>
                  {exercise.isShared && (
                    <Badge variant="outline">Shared</Badge>
                  )}
                </div>
              </div>
              {exercise.durationMinutes && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="h-5 w-5" />
                  <span className="text-lg font-semibold">{exercise.durationMinutes} min</span>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Description */}
            <div>
              <h3 className="font-semibold text-lg mb-2">Description</h3>
              <p className="text-gray-700">{exercise.description}</p>
            </div>

            <Separator />

            {/* Details Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-500">Body Part</p>
                <p className="font-semibold">{exercise.bodyPart}</p>
              </div>
              {exercise.joint && (
                <div>
                  <p className="text-sm text-gray-500">Joint</p>
                  <p className="font-semibold">{exercise.joint}</p>
                </div>
              )}
              {exercise.movement && (
                <div>
                  <p className="text-sm text-gray-500">Movement</p>
                  <p className="font-semibold">{exercise.movement}</p>
                </div>
              )}
              {exercise.movementType && (
                <div>
                  <p className="text-sm text-gray-500">Movement Type</p>
                  <p className="font-semibold">{exercise.movementType}</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Instructions */}
            {exercise.instructions && exercise.instructions.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-3">Instructions</h3>
                <ol className="space-y-2">
                  {exercise.instructions.map((instruction: string, index: number) => (
                    <li key={index} className="flex gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-semibold">
                        {index + 1}
                      </span>
                      <span className="text-gray-700 pt-0.5">{instruction}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Equipment */}
            {exercise.equipmentNeeded && exercise.equipmentNeeded.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-3">Equipment Needed</h3>
                <div className="flex flex-wrap gap-2">
                  {exercise.equipmentNeeded.map((item: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-sm">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Precautions */}
            {exercise.precautions && exercise.precautions.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                  Precautions
                </h3>
                <ul className="space-y-2">
                  {exercise.precautions.map((precaution: string, index: number) => (
                    <li key={index} className="flex gap-2 text-gray-700">
                      <span className="text-yellow-600">•</span>
                      {precaution}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Contraindications */}
            {exercise.contraindications && exercise.contraindications.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2 text-red-600">
                  <AlertCircle className="h-5 w-5" />
                  Contraindications
                </h3>
                <ul className="space-y-2">
                  {exercise.contraindications.map((contraindication: string, index: number) => (
                    <li key={index} className="flex gap-2 text-gray-700">
                      <span className="text-red-600">•</span>
                      {contraindication}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Metadata */}
        <Card>
          <CardHeader>
            <CardTitle>Metadata</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Created</p>
              <p>{new Date(exercise.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-gray-500">Last Updated</p>
              <p>{new Date(exercise.updatedAt).toLocaleDateString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}


