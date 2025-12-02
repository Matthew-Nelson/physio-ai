"use client";

/**
 * CreateExerciseModal Component
 *
 * Modal form for creating new exercises with Zod validation.
 * Uses react-hook-form with zodResolver for consistent form handling.
 */

import { useMutation } from '@apollo/client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CreateExerciseSchema, type CreateExerciseInput } from '@physio-ai/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Input,
  Textarea,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
} from '@physio-ai/ui';
import { Loader2, Dumbbell, AlertCircle } from 'lucide-react';
import { CREATE_EXERCISE_MUTATION, GET_EXERCISES } from '../../lib/graphql-queries';

interface CreateExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateExerciseModal({ open, onOpenChange }: CreateExerciseModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateExerciseInput>({
    resolver: zodResolver(CreateExerciseSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      description: '',
      category: undefined,
      bodyPart: '',
      difficultyLevel: undefined,
      instructions: '',
      precautions: '',
      contraindications: '',
      isShared: false,
    },
  });

  // Watch required fields to enable/disable submit
  const name = watch('name');
  const category = watch('category');

  const requiredFieldsFilled = Boolean(name?.trim() && category);

  const [createExercise, { error: serverError }] = useMutation(CREATE_EXERCISE_MUTATION, {
    refetchQueries: [{ query: GET_EXERCISES }],
    onCompleted: (data) => {
      const exerciseName = data?.createExercise?.name || 'Exercise';
      toast.success('Exercise added to library', {
        description: exerciseName,
      });
      reset();
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error('Failed to create exercise', {
        description: err.message,
      });
    },
  });

  const onSubmit = async (data: CreateExerciseInput) => {
    try {
      await createExercise({
        variables: {
          input: {
            ...data,
            // Clean up optional fields - convert empty strings to undefined
            description: data.description || undefined,
            bodyPart: data.bodyPart || undefined,
            instructions: data.instructions || undefined,
            precautions: data.precautions || undefined,
            contraindications: data.contraindications || undefined,
            videoUrl: data.videoUrl || undefined,
            imageUrl: data.imageUrl || undefined,
          },
        },
      });
    } catch (err) {
      console.error('Error creating exercise:', err);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      reset();
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5" />
            Create New Exercise
          </DialogTitle>
          <DialogDescription>
            Add a new exercise to your library. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Server Error */}
          {serverError && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error creating exercise</p>
                <p>{serverError.message}</p>
              </div>
            </div>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold">Basic Information</h3>

            <div className="space-y-2">
              <Label htmlFor="name">
                Exercise Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g., Knee Flexion Stretch"
                {...register('name')}
                disabled={isSubmitting}
                aria-invalid={errors.name ? 'true' : 'false'}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of the exercise and its purpose"
                {...register('description')}
                rows={3}
                disabled={isSubmitting}
                aria-invalid={errors.description ? 'true' : 'false'}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">
                  Category <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="category"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger aria-invalid={errors.category ? 'true' : 'false'}>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="STRENGTH">Strength</SelectItem>
                        <SelectItem value="FLEXIBILITY">Flexibility</SelectItem>
                        <SelectItem value="BALANCE">Balance</SelectItem>
                        <SelectItem value="CARDIO">Cardio</SelectItem>
                        <SelectItem value="OTHER">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.category && (
                  <p className="text-sm text-destructive">{errors.category.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="bodyPart">Body Part</Label>
                <Controller
                  name="bodyPart"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || ''}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select body part" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Upper Body">Upper Body</SelectItem>
                        <SelectItem value="Lower Body">Lower Body</SelectItem>
                        <SelectItem value="Core">Core</SelectItem>
                        <SelectItem value="Full Body">Full Body</SelectItem>
                        <SelectItem value="Shoulder">Shoulder</SelectItem>
                        <SelectItem value="Knee">Knee</SelectItem>
                        <SelectItem value="Hip">Hip</SelectItem>
                        <SelectItem value="Ankle">Ankle</SelectItem>
                        <SelectItem value="Spine">Spine</SelectItem>
                        <SelectItem value="Neck">Neck</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.bodyPart && (
                  <p className="text-sm text-destructive">{errors.bodyPart.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="difficultyLevel">Difficulty Level</Label>
              <Controller
                name="difficultyLevel"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value || ''}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BEGINNER">Beginner</SelectItem>
                      <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                      <SelectItem value="ADVANCED">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.difficultyLevel && (
                <p className="text-sm text-destructive">{errors.difficultyLevel.message}</p>
              )}
            </div>
          </div>

          {/* Instructions */}
          <div className="space-y-4">
            <h3 className="font-semibold">Instructions & Safety</h3>

            <div className="space-y-2">
              <Label htmlFor="instructions">Instructions</Label>
              <Textarea
                id="instructions"
                placeholder="Step-by-step instructions for performing the exercise. Use separate lines for each step."
                {...register('instructions')}
                rows={4}
                disabled={isSubmitting}
                aria-invalid={errors.instructions ? 'true' : 'false'}
              />
              <p className="text-xs text-muted-foreground">
                Enter each step on a new line for clarity
              </p>
              {errors.instructions && (
                <p className="text-sm text-destructive">{errors.instructions.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="precautions">Precautions</Label>
              <Textarea
                id="precautions"
                placeholder="Safety precautions and warnings for this exercise"
                {...register('precautions')}
                rows={2}
                disabled={isSubmitting}
                aria-invalid={errors.precautions ? 'true' : 'false'}
              />
              {errors.precautions && (
                <p className="text-sm text-destructive">{errors.precautions.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="contraindications">Contraindications</Label>
              <Textarea
                id="contraindications"
                placeholder="Conditions or situations where this exercise should not be performed"
                {...register('contraindications')}
                rows={2}
                disabled={isSubmitting}
                aria-invalid={errors.contraindications ? 'true' : 'false'}
              />
              {errors.contraindications && (
                <p className="text-sm text-destructive">{errors.contraindications.message}</p>
              )}
            </div>
          </div>

          {/* Media URLs (Optional) */}
          <div className="space-y-4">
            <h3 className="font-semibold">Media (Optional)</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="videoUrl">Video URL</Label>
                <Input
                  id="videoUrl"
                  type="url"
                  placeholder="https://..."
                  {...register('videoUrl')}
                  disabled={isSubmitting}
                  aria-invalid={errors.videoUrl ? 'true' : 'false'}
                />
                {errors.videoUrl && (
                  <p className="text-sm text-destructive">{errors.videoUrl.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="imageUrl">Image URL</Label>
                <Input
                  id="imageUrl"
                  type="url"
                  placeholder="https://..."
                  {...register('imageUrl')}
                  disabled={isSubmitting}
                  aria-invalid={errors.imageUrl ? 'true' : 'false'}
                />
                {errors.imageUrl && (
                  <p className="text-sm text-destructive">{errors.imageUrl.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Sharing */}
          <div className="flex items-center gap-3 p-4 border rounded-lg">
            <Controller
              name="isShared"
              control={control}
              render={({ field }) => (
                <Checkbox
                  id="isShared"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
            <div>
              <Label htmlFor="isShared" className="font-normal cursor-pointer">
                Share this exercise with other clinicians in my organization
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Shared exercises appear in the organization's exercise library
              </p>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !requiredFieldsFilled}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Exercise
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
