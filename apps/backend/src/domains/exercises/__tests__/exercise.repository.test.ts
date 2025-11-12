/**
 * Exercise Repository Tests
 *
 * Tests for exercise repository including shared library functionality.
 */

import { query } from '../../../database/db';
import { exerciseRepository } from '../exercise.repository';
import { ExerciseCategory, DifficultyLevel } from '../exercise.types';

describe('ExerciseRepository', () => {
  // Test data helper
  async function createTestData() {
    // Create organization with unique name
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_privacy_rule_agreed, hipaa_security_rule_compliant, baa_signed)
       VALUES ('Test Clinic ' || gen_random_uuid(), 'SMALL_CLINIC', true, true, true) RETURNING *`,
      []
    );
    const organization = orgResult.rows[0];

    // Create user with unique email
    const userResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id)
       VALUES ('staff-' || gen_random_uuid() || '@test.com', 'hashedpass', 'Test', 'Staff', 'CLINIC_ADMIN', $1) RETURNING *`,
      [organization.id]
    );
    const user = userResult.rows[0];

    return { organization, user };
  }

  describe('create', () => {
    it('should create organization-specific exercise', async () => {
      const { organization, user } = await createTestData();

      const exercise = await exerciseRepository.create(
        {
          name: 'Shoulder Press',
          description: 'Press weight overhead',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Shoulder',
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          instructions: 'Stand tall and press overhead',
          isShared: false,
        },
        organization.id,
        user.id
      );

      expect(exercise.id).toBeDefined();
      expect(exercise.name).toBe('Shoulder Press');
      expect(exercise.organizationId).toBe(organization.id);
      expect(exercise.isShared).toBe(false);
      expect(exercise.createdBy).toBe(user.id);
    });

    it('should create shared exercise with null organizationId', async () => {
      const { user } = await createTestData();

      const exercise = await exerciseRepository.create(
        {
          name: 'Wall Push-Up',
          description: 'Push-up against wall',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stand near wall and push away',
          isShared: true,
        },
        null, // Shared exercise
        user.id
      );

      expect(exercise.id).toBeDefined();
      expect(exercise.name).toBe('Wall Push-Up');
      expect(exercise.organizationId).toBeUndefined();
      expect(exercise.isShared).toBe(true);
    });

    it('should create exercise with all optional fields', async () => {
      const { organization, user } = await createTestData();

      const exercise = await exerciseRepository.create(
        {
          name: 'Squat',
          description: 'Lower body exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Legs',
          muscleGroups: ['Quadriceps', 'Glutes', 'Hamstrings'],
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          instructions: 'Stand with feet shoulder-width, lower down, and stand up',
          precautions: 'Keep back straight and knees aligned',
          contraindications: 'Knee or back injury',
          videoUrl: 'https://example.com/squat.mp4',
          imageUrl: 'https://example.com/squat.jpg',
          isShared: false,
        },
        organization.id,
        user.id
      );

      expect(exercise.name).toBe('Squat');
      expect(exercise.muscleGroups).toEqual(['Quadriceps', 'Glutes', 'Hamstrings']);
      expect(exercise.precautions).toBe('Keep back straight and knees aligned');
      expect(exercise.contraindications).toBe('Knee or back injury');
      expect(exercise.videoUrl).toBe('https://example.com/squat.mp4');
      expect(exercise.imageUrl).toBe('https://example.com/squat.jpg');
    });
  });

  describe('findById', () => {
    it('should find exercise by id', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Leg Raise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Core',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Lie on back and raise legs',
        },
        organization.id,
        user.id
      );

      const found = await exerciseRepository.findById(created.id);

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.name).toBe('Leg Raise');
    });

    it('should return null for non-existent exercise', async () => {
      const found = await exerciseRepository.findById('non-existent-id');
      expect(found).toBeNull();
    });
  });

  describe('findAvailableForOrganization', () => {
    it('should return organization-specific and shared exercises', async () => {
      const { organization, user } = await createTestData();

      // Create organization-specific exercise
      await exerciseRepository.create(
        {
          name: 'Custom Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        organization.id,
        user.id
      );

      // Create shared exercise
      await exerciseRepository.create(
        {
          name: 'Shared Exercise',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stretch',
          isShared: true,
        },
        null,
        user.id
      );

      const exercises = await exerciseRepository.findAvailableForOrganization(organization.id);

      expect(exercises).toHaveLength(2);
      expect(exercises.some(e => e.name === 'Custom Exercise')).toBe(true);
      expect(exercises.some(e => e.name === 'Shared Exercise')).toBe(true);
    });

    it('should not return other organizations exercises', async () => {
      const data1 = await createTestData();
      const data2 = await createTestData();

      // Create exercise for org 1
      await exerciseRepository.create(
        {
          name: 'Org 1 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        data1.organization.id,
        data1.user.id
      );

      // Create exercise for org 2
      await exerciseRepository.create(
        {
          name: 'Org 2 Exercise',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stretch',
        },
        data2.organization.id,
        data2.user.id
      );

      const exercises = await exerciseRepository.findAvailableForOrganization(data1.organization.id);

      // Should only see org 1's exercise (not org 2's)
      expect(exercises.some(e => e.name === 'Org 1 Exercise')).toBe(true);
      expect(exercises.some(e => e.name === 'Org 2 Exercise')).toBe(false);
    });
  });

  describe('findShared', () => {
    it('should return only shared exercises', async () => {
      const { organization, user } = await createTestData();

      // Create organization-specific exercise
      await exerciseRepository.create(
        {
          name: 'Org Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        organization.id,
        user.id
      );

      // Create shared exercise
      await exerciseRepository.create(
        {
          name: 'Shared Exercise',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stretch',
          isShared: true,
        },
        null,
        user.id
      );

      const exercises = await exerciseRepository.findShared();

      // Should only see shared exercise
      expect(exercises.every(e => e.isShared === true)).toBe(true);
      expect(exercises.some(e => e.name === 'Shared Exercise')).toBe(true);
      expect(exercises.some(e => e.name === 'Org Exercise')).toBe(false);
    });
  });

  describe('findByCategory', () => {
    it('should return exercises filtered by category', async () => {
      const { organization, user } = await createTestData();

      // Create strength exercise
      await exerciseRepository.create(
        {
          name: 'Push-up',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Lower and raise body',
        },
        organization.id,
        user.id
      );

      // Create flexibility exercise
      await exerciseRepository.create(
        {
          name: 'Hamstring Stretch',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stretch hamstrings',
        },
        organization.id,
        user.id
      );

      const exercises = await exerciseRepository.findByCategory(
        ExerciseCategory.STRENGTH,
        organization.id
      );

      expect(exercises.every(e => e.category === ExerciseCategory.STRENGTH)).toBe(true);
      expect(exercises.some(e => e.name === 'Push-up')).toBe(true);
      expect(exercises.some(e => e.name === 'Hamstring Stretch')).toBe(false);
    });
  });

  describe('findByBodyPart', () => {
    it('should return exercises filtered by body part', async () => {
      const { organization, user } = await createTestData();

      // Create shoulder exercise
      await exerciseRepository.create(
        {
          name: 'Shoulder Press',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Shoulder',
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          instructions: 'Press overhead',
        },
        organization.id,
        user.id
      );

      // Create leg exercise
      await exerciseRepository.create(
        {
          name: 'Squat',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          instructions: 'Lower and raise',
        },
        organization.id,
        user.id
      );

      const exercises = await exerciseRepository.findByBodyPart('Shoulder', organization.id);

      expect(exercises.every(e => e.bodyPart === 'Shoulder')).toBe(true);
      expect(exercises.some(e => e.name === 'Shoulder Press')).toBe(true);
      expect(exercises.some(e => e.name === 'Squat')).toBe(false);
    });
  });

  describe('searchByName', () => {
    it('should return exercises matching search term', async () => {
      const { organization, user } = await createTestData();

      await exerciseRepository.create(
        {
          name: 'Wall Push-Up',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Push against wall',
        },
        organization.id,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Squat',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          instructions: 'Lower down',
        },
        organization.id,
        user.id
      );

      const exercises = await exerciseRepository.searchByName('push', organization.id);

      expect(exercises.length).toBeGreaterThan(0);
      expect(exercises.some(e => e.name === 'Wall Push-Up')).toBe(true);
      expect(exercises.some(e => e.name === 'Squat')).toBe(false);
    });

    it('should be case insensitive', async () => {
      const { organization, user } = await createTestData();

      await exerciseRepository.create(
        {
          name: 'Wall Push-Up',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Push against wall',
        },
        organization.id,
        user.id
      );

      const exercises = await exerciseRepository.searchByName('WALL', organization.id);

      expect(exercises.length).toBeGreaterThan(0);
      expect(exercises.some(e => e.name === 'Wall Push-Up')).toBe(true);
    });
  });

  describe('findByIdForOrganization', () => {
    it('should find organization-specific exercise', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Custom Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        organization.id,
        user.id
      );

      const found = await exerciseRepository.findByIdForOrganization(
        created.id,
        organization.id
      );

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.name).toBe('Custom Exercise');
    });

    it('should find shared exercise', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Shared Exercise',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stretch',
          isShared: true,
        },
        null,
        user.id
      );

      const found = await exerciseRepository.findByIdForOrganization(
        created.id,
        organization.id
      );

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.name).toBe('Shared Exercise');
    });

    it('should not find other organizations exercise', async () => {
      const data1 = await createTestData();
      const data2 = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Org 1 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        data1.organization.id,
        data1.user.id
      );

      const found = await exerciseRepository.findByIdForOrganization(
        created.id,
        data2.organization.id
      );

      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update exercise fields', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Old Name',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Old instructions',
        },
        organization.id,
        user.id
      );

      const updated = await exerciseRepository.update(
        created.id,
        {
          name: 'New Name',
          instructions: 'New instructions',
        },
        organization.id,
        user.id
      );

      expect(updated.name).toBe('New Name');
      expect(updated.instructions).toBe('New instructions');
    });

    it('should not update exercise from different organization', async () => {
      const data1 = await createTestData();
      const data2 = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Org 1 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        data1.organization.id,
        data1.user.id
      );

      await expect(
        exerciseRepository.update(
          created.id,
          { name: 'Hacked' },
          data2.organization.id,
          data2.user.id
        )
      ).rejects.toThrow();
    });
  });

  describe('delete', () => {
    it('should delete exercise', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'To Delete',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        organization.id,
        user.id
      );

      await exerciseRepository.hardDelete(created.id, organization.id, 'Exercise');

      const found = await exerciseRepository.findById(created.id);
      expect(found).toBeNull();
    });

    it('should not delete exercise from different organization', async () => {
      const data1 = await createTestData();
      const data2 = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Org 1 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        data1.organization.id,
        data1.user.id
      );

      await expect(
        exerciseRepository.hardDelete(
          created.id,
          data2.organization.id,
          'Exercise'
        )
      ).rejects.toThrow();
    });
  });

  describe('count', () => {
    it('should return count of exercises for organization', async () => {
      const { organization, user } = await createTestData();

      // Create some exercises
      await exerciseRepository.create(
        {
          name: 'Exercise 1',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Do it',
        },
        organization.id,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Exercise 2',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: 'Stretch',
        },
        organization.id,
        user.id
      );

      const count = await exerciseRepository.countByOrganization(organization.id);

      expect(count).toBeGreaterThanOrEqual(2);
    });
  });
});
