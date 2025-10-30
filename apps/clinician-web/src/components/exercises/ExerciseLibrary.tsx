"use client";

import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Alert,
} from '@physio-ai/ui';
import { Search, Plus, Filter } from 'lucide-react';
import { GET_EXERCISES, GET_SHARED_EXERCISES } from '../../lib/graphql-queries';
import { ExerciseCard } from './ExerciseCard';

export function ExerciseLibrary() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<string>('');
  const [bodyPart, setBodyPart] = useState<string>('');
  const [difficultyLevel, setDifficultyLevel] = useState<string>('');
  const [showShared, setShowShared] = useState(true);

  const { data, loading, error } = useQuery(GET_EXERCISES, {
    variables: {
      category: category || undefined,
      bodyPart: bodyPart || undefined,
      difficultyLevel: difficultyLevel || undefined,
      includeShared: showShared,
    },
  });

  const exercises = data?.exercises || [];

  const filteredExercises = exercises.filter((exercise: any) =>
    exercise.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exercise.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Exercise Library</h1>
          <p className="text-gray-600 mt-1">
            Browse and manage your exercise library
          </p>
        </div>
        <Button onClick={() => router.push('/exercises/new')}>
          <Plus className="h-4 w-4 mr-2" />
          Create Exercise
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border space-y-4">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-gray-500" />
          <span className="font-medium">Filters</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search exercises..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Category Filter */}
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="STRENGTH">Strength</SelectItem>
              <SelectItem value="FLEXIBILITY">Flexibility</SelectItem>
              <SelectItem value="BALANCE">Balance</SelectItem>
              <SelectItem value="CARDIO">Cardio</SelectItem>
              <SelectItem value="ROM">Range of Motion</SelectItem>
              <SelectItem value="STABILITY">Stability</SelectItem>
            </SelectContent>
          </Select>

          {/* Body Part Filter */}
          <Select value={bodyPart} onValueChange={setBodyPart}>
            <SelectTrigger>
              <SelectValue placeholder="Body Part" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Upper Body">Upper Body</SelectItem>
              <SelectItem value="Lower Body">Lower Body</SelectItem>
              <SelectItem value="Core">Core</SelectItem>
              <SelectItem value="Full Body">Full Body</SelectItem>
              <SelectItem value="Neck">Neck</SelectItem>
              <SelectItem value="Shoulder">Shoulder</SelectItem>
              <SelectItem value="Elbow">Elbow</SelectItem>
              <SelectItem value="Wrist">Wrist</SelectItem>
              <SelectItem value="Hip">Hip</SelectItem>
              <SelectItem value="Knee">Knee</SelectItem>
              <SelectItem value="Ankle">Ankle</SelectItem>
            </SelectContent>
          </Select>

          {/* Difficulty Filter */}
          <Select value={difficultyLevel} onValueChange={setDifficultyLevel}>
            <SelectTrigger>
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BEGINNER">Beginner</SelectItem>
              <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
              <SelectItem value="ADVANCED">Advanced</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="showShared"
            checked={showShared}
            onChange={(e) => setShowShared(e.target.checked)}
            className="rounded"
          />
          <label htmlFor="showShared" className="text-sm">
            Include shared exercises
          </label>
        </div>
      </div>

      {/* Exercise Grid */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-48 w-full" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <p>Error loading exercises: {error.message}</p>
        </Alert>
      )}

      {!loading && !error && filteredExercises.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No exercises found</p>
          <p className="text-gray-400 text-sm mt-2">
            Try adjusting your filters or create a new exercise
          </p>
        </div>
      )}

      {!loading && !error && filteredExercises.length > 0 && (
        <div>
          <p className="text-sm text-gray-600 mb-4">
            Showing {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map((exercise: any) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                onClick={() => router.push(`/exercises/${exercise.id}`)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


