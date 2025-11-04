"use client";

import { useState } from 'react';
import { useMutation } from '@apollo/client';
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
} from '@physio-ai/ui';
import { Loader2, Plus, X } from 'lucide-react';
import { CREATE_EXERCISE_MUTATION, GET_EXERCISES } from '../../lib/graphql-queries';

interface CreateExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateExerciseModal({ open, onOpenChange }: CreateExerciseModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    joint: '',
    movement: '',
    movementType: '',
    bodyPart: '',
    difficultyLevel: '',
    durationMinutes: '',
    isShared: false,
  });

  const [instructions, setInstructions] = useState<string[]>(['']);
  const [precautions, setPrecautions] = useState<string[]>([]);
  const [contraindications, setContraindications] = useState<string[]>([]);
  const [equipmentNeeded, setEquipmentNeeded] = useState<string[]>([]);

  const [createExercise, { loading, error }] = useMutation(CREATE_EXERCISE_MUTATION, {
    refetchQueries: [{
      query: GET_EXERCISES,
      variables: {}, // Explicitly ensure no variables
    }],
    onCompleted: () => {
      // Reset form
      setFormData({
        name: '',
        description: '',
        category: '',
        joint: '',
        movement: '',
        movementType: '',
        bodyPart: '',
        difficultyLevel: '',
        durationMinutes: '',
        isShared: false,
      });
      setInstructions(['']);
      setPrecautions([]);
      setContraindications([]);
      setEquipmentNeeded([]);
      onOpenChange(false);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.category || !formData.difficultyLevel || !formData.bodyPart) {
      alert('Please fill in all required fields (Category, Difficulty, Body Part)');
      return;
    }

    // Ensure category and difficultyLevel are uppercase (they should already be from Select, but double-check)
    const categoryUpper = formData.category.toUpperCase().trim();
    const difficultyUpper = formData.difficultyLevel.toUpperCase().trim();

    // Validate enum values
    const validCategories = ['STRENGTH', 'FLEXIBILITY', 'BALANCE', 'CARDIO', 'OTHER'];
    const validDifficulties = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

    if (!validCategories.includes(categoryUpper)) {
      alert(`Invalid category: ${categoryUpper}. Must be one of: ${validCategories.join(', ')}`);
      return;
    }

    if (!validDifficulties.includes(difficultyUpper)) {
      alert(`Invalid difficulty: ${difficultyUpper}. Must be one of: ${validDifficulties.join(', ')}`);
      return;
    }

    const input = {
      name: formData.name,
      description: formData.description,
      category: categoryUpper as any, // Ensure uppercase for enum
      joint: formData.joint || null,
      movement: formData.movement || null,
      movementType: formData.movementType || null,
      bodyPart: formData.bodyPart,
      difficultyLevel: difficultyUpper as any, // Ensure uppercase for enum
      durationMinutes: formData.durationMinutes ? parseInt(formData.durationMinutes) : null,
      instructions: instructions.filter(i => i.trim() !== ''),
      precautions: precautions.filter(p => p.trim() !== ''),
      contraindications: contraindications.filter(c => c.trim() !== ''),
      equipmentNeeded: equipmentNeeded.filter(e => e.trim() !== ''),
      isShared: formData.isShared,
    };

    console.log('Submitting exercise with category:', categoryUpper, 'difficulty:', difficultyUpper);

    await createExercise({ variables: { input } });
  };

  const addArrayItem = (setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(prev => [...prev, '']);
  };

  const updateArrayItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    value: string
  ) => {
    setter(prev => prev.map((item, i) => (i === index ? value : item)));
  };

  const removeArrayItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number
  ) => {
    setter(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Exercise</DialogTitle>
          <DialogDescription>
            Add a new exercise to your library
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold">Basic Information</h3>

            <div>
              <Label htmlFor="name">Exercise Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value ? value.toUpperCase() : '' })}
                  required
                >
                  <SelectTrigger>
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
              </div>

              <div>
                <Label htmlFor="bodyPart">Body Part *</Label>
                <Select
                  value={formData.bodyPart}
                  onValueChange={(value) => setFormData({ ...formData, bodyPart: value })}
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
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="joint">Joint</Label>
                <Input
                  id="joint"
                  value={formData.joint}
                  onChange={(e) => setFormData({ ...formData, joint: e.target.value })}
                  placeholder="e.g. Knee"
                />
              </div>

              <div>
                <Label htmlFor="difficultyLevel">Difficulty *</Label>
                <Select
                  value={formData.difficultyLevel}
                  onValueChange={(value) => setFormData({ ...formData, difficultyLevel: value ? value.toUpperCase() : '' })}
                  required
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
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="movement">Movement</Label>
                <Input
                  id="movement"
                  value={formData.movement}
                  onChange={(e) => setFormData({ ...formData, movement: e.target.value })}
                  placeholder="e.g. Flexion"
                />
              </div>

              <div>
                <Label htmlFor="durationMinutes">Duration (minutes)</Label>
                <Input
                  id="durationMinutes"
                  type="number"
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({ ...formData, durationMinutes: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Instructions *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addArrayItem(setInstructions)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Step
              </Button>
            </div>
            {instructions.map((instruction, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={instruction}
                  onChange={(e) => updateArrayItem(setInstructions, index, e.target.value)}
                  placeholder={`Step ${index + 1}`}
                />
                {instructions.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeArrayItem(setInstructions, index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Equipment */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Equipment Needed</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addArrayItem(setEquipmentNeeded)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Equipment
              </Button>
            </div>
            {equipmentNeeded.map((equipment, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={equipment}
                  onChange={(e) => updateArrayItem(setEquipmentNeeded, index, e.target.value)}
                  placeholder="Equipment name"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeArrayItem(setEquipmentNeeded, index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Precautions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Precautions</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addArrayItem(setPrecautions)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Precaution
              </Button>
            </div>
            {precautions.map((precaution, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={precaution}
                  onChange={(e) => updateArrayItem(setPrecautions, index, e.target.value)}
                  placeholder="Precaution"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeArrayItem(setPrecautions, index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Contraindications */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Contraindications</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addArrayItem(setContraindications)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Contraindication
              </Button>
            </div>
            {contraindications.map((contraindication, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={contraindication}
                  onChange={(e) => updateArrayItem(setContraindications, index, e.target.value)}
                  placeholder="Contraindication"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeArrayItem(setContraindications, index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          {/* Sharing */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isShared"
              checked={formData.isShared}
              onChange={(e) => setFormData({ ...formData, isShared: e.target.checked })}
              className="rounded"
            />
            <Label htmlFor="isShared" className="font-normal">
              Share this exercise with other clinicians in my organization
            </Label>
          </div>

          {error && (
            <div className="text-red-600 text-sm">
              Error: {error.message}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Exercise'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}


