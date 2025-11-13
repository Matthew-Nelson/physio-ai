"use client";

import { useState, useEffect } from 'react';
import { useQuery, useApolloClient } from '@apollo/client';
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
import { GET_EXERCISES } from '../../lib/graphql-queries';
import { ExerciseCard } from './ExerciseCard';

export function ExerciseLibrary() {
  const router = useRouter();
  const apolloClient = useApolloClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<string>('');
  const [bodyPart, setBodyPart] = useState<string>('');
  const [difficultyLevel, setDifficultyLevel] = useState<string>('');
  const [showShared, setShowShared] = useState(true);

  // Clear any cached queries with invalid variables on mount
  useEffect(() => {
    // Clear cache for GET_EXERCISES queries that might have invalid variables
    try {
      apolloClient.cache.evict({ fieldName: 'exercises' });
      apolloClient.cache.gc();
    } catch (e) {
      // Ignore cache errors
      console.warn('Cache eviction warning:', e);
    }
  }, [apolloClient]);

  const { data, loading, error } = useQuery(GET_EXERCISES, {
    fetchPolicy: 'network-only', // Always fetch fresh, ignore cache to avoid stale variables
    notifyOnNetworkStatusChange: true,
  });

  // Handle query errors using useEffect (Apollo v3.8+ pattern)
  useEffect(() => {
    if (error) {
      console.error('ExerciseLibrary query error:', error);
      console.error('GraphQL Errors:', error.graphQLErrors);
      console.error('Network Error:', error.networkError);
      // Check if error is related to category enum
      if (error.graphQLErrors?.some((e: any) => e.message?.includes('ExerciseCategory'))) {
        console.error('⚠️ Category enum error detected. This may be due to cached query variables.');
        console.error('Clearing cache and retrying...');
        // Try to clear cache and retry
        apolloClient.cache.evict({ fieldName: 'exercises' });
        apolloClient.cache.gc();
      }
    }
  }, [error, apolloClient]);

  const exercises = data?.exercises || [];

  // Filter exercises client-side since backend doesn't support filter arguments
  const filteredExercises = exercises.filter((exercise: any) => {
    // Search filter
    const matchesSearch = searchTerm === '' ||
      exercise.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exercise.description?.toLowerCase().includes(searchTerm.toLowerCase());

    // Category filter (ensure uppercase comparison)
    const matchesCategory = category === '' || exercise.category === category;

    // Body part filter
    const matchesBodyPart = bodyPart === '' || exercise.bodyPart === bodyPart;

    // Difficulty filter (ensure uppercase comparison)
    const matchesDifficulty = difficultyLevel === '' || exercise.difficultyLevel === difficultyLevel;

    // Shared filter - if showShared is false, only show organization-specific exercises
    // If showShared is true, show all exercises (both shared and organization-specific)
    const matchesShared = showShared || !exercise.isShared;

    return matchesSearch && matchesCategory && matchesBodyPart && matchesDifficulty && matchesShared;
  });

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
          <Select value={category || undefined} onValueChange={(value) => setCategory(value || '')}>
            <SelectTrigger>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="STRENGTH">Strength</SelectItem>
              <SelectItem value="FLEXIBILITY">Flexibility</SelectItem>
              <SelectItem value="BALANCE">Balance</SelectItem>
              <SelectItem value="CARDIO">Cardio</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>

          {/* Body Part Filter */}
          <Select value={bodyPart || undefined} onValueChange={(value) => setBodyPart(value || '')}>
            <SelectTrigger>
              <SelectValue placeholder="All Body Parts" />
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
          <Select value={difficultyLevel || undefined} onValueChange={(value) => setDifficultyLevel(value || '')}>
            <SelectTrigger>
              <SelectValue placeholder="All Levels" />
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
          {error.graphQLErrors && error.graphQLErrors.length > 0 && (
            <div className="mt-2 text-xs">
              <p>GraphQL Errors:</p>
              <pre className="mt-1 p-2 bg-red-50 rounded text-xs overflow-auto">
                {JSON.stringify(error.graphQLErrors, null, 2)}
              </pre>
            </div>
          )}
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-2 text-xs">
              <p>Full error:</p>
              <pre className="mt-1 p-2 bg-red-50 rounded text-xs overflow-auto">
                {JSON.stringify(error, null, 2)}
              </pre>
            </div>
          )}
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


