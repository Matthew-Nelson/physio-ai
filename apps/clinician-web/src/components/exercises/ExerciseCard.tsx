"use client";

import { Card, CardContent, CardHeader, CardTitle, Badge } from '@physio-ai/ui';
import { Dumbbell, Clock, User, TrendingUp, AlertCircle } from 'lucide-react';

interface ExerciseCardProps {
  exercise: {
    id: string;
    name: string;
    description: string;
    category: string;
    joint?: string;
    bodyPart: string;
    difficultyLevel: string;
    equipmentNeeded?: string[];
    durationMinutes?: number;
    isShared: boolean;
  };
  onClick?: () => void;
}

export function ExerciseCard({ exercise, onClick }: ExerciseCardProps) {
  const getDifficultyColor = (level: string) => {
    switch (level.toLowerCase()) {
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

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'strength':
        return <Dumbbell className="h-4 w-4" />;
      case 'flexibility':
        return <TrendingUp className="h-4 w-4" />;
      case 'balance':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Dumbbell className="h-4 w-4" />;
    }
  };

  return (
    <Card
      className="cursor-pointer hover:shadow-lg transition-shadow duration-200"
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg font-semibold">{exercise.name}</CardTitle>
          {exercise.isShared && (
            <Badge variant="outline" className="ml-2">
              <User className="h-3 w-3 mr-1" />
              Shared
            </Badge>
          )}
        </div>
        <div className="flex gap-2 mt-2">
          <Badge className={getDifficultyColor(exercise.difficultyLevel)}>
            {exercise.difficultyLevel}
          </Badge>
          <Badge variant="secondary" className="flex items-center gap-1">
            {getCategoryIcon(exercise.category)}
            {exercise.category}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 line-clamp-2 mb-3">
          {exercise.description}
        </p>
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center gap-4">
            <span className="font-medium">{exercise.bodyPart}</span>
            {exercise.joint && (
              <span className="text-gray-400">• {exercise.joint}</span>
            )}
          </div>
          {exercise.durationMinutes && (
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{exercise.durationMinutes} min</span>
            </div>
          )}
        </div>
        {exercise.equipmentNeeded && exercise.equipmentNeeded.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {exercise.equipmentNeeded.map((item, idx) => (
              <Badge key={idx} variant="outline" className="text-xs">
                {item}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}


