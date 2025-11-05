/**
 * Exercise Repository Tests
 *
 * Tests for exercise repository including shared library functionality.
 */

import { query } from '../../../database/db';
import { exerciseRepository } from '../exercise.repository';
import { ExerciseCategory, DifficultyLevel, MovementType } from '../exercise.types';

describe('ExerciseRepository', () => {
  // Test data helper
  async function createTestData() {
    // Create organization
    const orgResult = await query(
      `INSERT INTO organizations (name, type, hipaa_agreed, hipaa_agreed_date)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      ['Test Clinic', 'SMALL_CLINIC', true, new Date()]
    );
    const organization = orgResult.rows[0];

    // Create user
    const userResult = await query(
      `INSERT INTO users (email, password_hash, name, role, organization_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      ['staff@test.com', 'hashedpass', 'Test Staff', 'CLINIC_ADMIN', organization.id]
    );
    const user = userResult.rows[0];

    return { organization, user };
  }

  // Clean up test data
  async function cleanupTestData() {
    await query('DELETE FROM exercises');
    await query('DELETE FROM users');
    await query('DELETE FROM organizations');
  }

  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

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
          instructions: ['Stand tall', 'Press overhead'],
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
          instructions: ['Stand near wall', 'Push away'],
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
          joint: 'Knee',
          movement: 'Flexion/Extension',
          movementType: MovementType.COMPOUND,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          equipmentNeeded: ['Barbell', 'Squat Rack'],
          instructions: ['Stand with feet shoulder-width', 'Lower down', 'Stand up'],
          precautions: ['Keep back straight', 'Don\'t let knees cave in'],
          contraindications: ['Knee injury', 'Back injury'],
          durationMinutes: 15,
          isShared: false,
        },
        organization.id,
        user.id
      );

      expect(exercise.joint).toBe('Knee');
      expect(exercise.movement).toBe('Flexion/Extension');
      expect(exercise.movementType).toBe(MovementType.COMPOUND);
      expect(exercise.equipmentNeeded).toEqual(['Barbell', 'Squat Rack']);
      expect(exercise.precautions).toEqual(['Keep back straight', 'Don\'t let knees cave in']);
      expect(exercise.contraindications).toEqual(['Knee injury', 'Back injury']);
      expect(exercise.durationMinutes).toBe(15);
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
          instructions: ['Lie on back', 'Raise legs'],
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
          instructions: ['Do it'],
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
          instructions: ['Stretch'],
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
      const { organization, user } = await createTestData();

      // Create second organization
      const org2Result = await query(
        `INSERT INTO organizations (name, type, hipaa_agreed, hipaa_agreed_date)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        ['Other Clinic', 'SMALL_CLINIC', true, new Date()]
      );
      const org2 = org2Result.rows[0];

      // Create exercise for org1
      await exerciseRepository.create(
        {
          name: 'Org1 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        organization.id,
        user.id
      );

      // Create exercise for org2
      await exerciseRepository.create(
        {
          name: 'Org2 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        org2.id,
        user.id
      );

      const exercises = await exerciseRepository.findAvailableForOrganization(organization.id);

      expect(exercises.some(e => e.name === 'Org1 Exercise')).toBe(true);
      expect(exercises.some(e => e.name === 'Org2 Exercise')).toBe(false);
    });
  });

  describe('findShared', () => {
    it('should return only shared exercises', async () => {
      const { organization, user } = await createTestData();

      // Create org-specific exercise
      await exerciseRepository.create(
        {
          name: 'Custom Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        organization.id,
        user.id
      );

      // Create shared exercises
      await exerciseRepository.create(
        {
          name: 'Shared Exercise 1',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Stretch'],
          isShared: true,
        },
        null,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Shared Exercise 2',
          category: ExerciseCategory.BALANCE,
          bodyPart: 'Core',
          difficultyLevel: DifficultyLevel.INTERMEDIATE,
          instructions: ['Balance'],
          isShared: true,
        },
        null,
        user.id
      );

      const exercises = await exerciseRepository.findShared();

      expect(exercises).toHaveLength(2);
      expect(exercises.every(e => e.isShared)).toBe(true);
      expect(exercises.some(e => e.name === 'Custom Exercise')).toBe(false);
    });
  });

  describe('findByCategory', () => {
    it('should return exercises filtered by category', async () => {
      const { organization, user } = await createTestData();

      await exerciseRepository.create(
        {
          name: 'Strength Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Lift'],
        },
        organization.id,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Flexibility Exercise',
          category: ExerciseCategory.FLEXIBILITY,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Stretch'],
        },
        organization.id,
        user.id
      );

      const strengthExercises = await exerciseRepository.findByCategory(
        ExerciseCategory.STRENGTH,
        organization.id
      );

      expect(strengthExercises).toHaveLength(1);
      expect(strengthExercises[0].name).toBe('Strength Exercise');
      expect(strengthExercises[0].category).toBe(ExerciseCategory.STRENGTH);
    });
  });

  describe('findByBodyPart', () => {
    it('should return exercises filtered by body part', async () => {
      const { organization, user } = await createTestData();

      await exerciseRepository.create(
        {
          name: 'Shoulder Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Shoulder',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Press'],
        },
        organization.id,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Leg Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Squat'],
        },
        organization.id,
        user.id
      );

      const shoulderExercises = await exerciseRepository.findByBodyPart('Shoulder', organization.id);

      expect(shoulderExercises).toHaveLength(1);
      expect(shoulderExercises[0].name).toBe('Shoulder Exercise');
      expect(shoulderExercises[0].bodyPart).toBe('Shoulder');
    });
  });

  describe('searchByName', () => {
    it('should return exercises matching search term', async () => {
      const { organization, user } = await createTestData();

      await exerciseRepository.create(
        {
          name: 'Push-Up',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Push up'],
        },
        organization.id,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Wall Push-Up',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Push against wall'],
        },
        organization.id,
        user.id
      );

      await exerciseRepository.create(
        {
          name: 'Squat',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Legs',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Squat down'],
        },
        organization.id,
        user.id
      );

      const results = await exerciseRepository.searchByName('push', organization.id);

      expect(results).toHaveLength(2);
      expect(results.every(e => e.name.toLowerCase().includes('push'))).toBe(true);
    });

    it('should be case insensitive', async () => {
      const { organization, user } = await createTestData();

      await exerciseRepository.create(
        {
          name: 'Push-Up',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Chest',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Push up'],
        },
        organization.id,
        user.id
      );

      const results = await exerciseRepository.searchByName('PUSH', organization.id);

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Push-Up');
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
          instructions: ['Do it'],
        },
        organization.id,
        user.id
      );

      const found = await exerciseRepository.findByIdForOrganization(created.id, organization.id);

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
    });

    it('should find shared exercise', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Shared Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
          isShared: true,
        },
        null,
        user.id
      );

      const found = await exerciseRepository.findByIdForOrganization(created.id, organization.id);

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
    });

    it('should not find other organizations exercise', async () => {
      const { organization, user } = await createTestData();

      // Create second organization
      const org2Result = await query(
        `INSERT INTO organizations (name, type, hipaa_agreed, hipaa_agreed_date)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        ['Other Clinic', 'SMALL_CLINIC', true, new Date()]
      );
      const org2 = org2Result.rows[0];

      const created = await exerciseRepository.create(
        {
          name: 'Org2 Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        org2.id,
        user.id
      );

      const found = await exerciseRepository.findByIdForOrganization(created.id, organization.id);

      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update exercise fields', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Original Name',
          description: 'Original description',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Original'],
        },
        organization.id,
        user.id
      );

      const updated = await exerciseRepository.update(
        created.id,
        {
          name: 'Updated Name',
          description: 'Updated description',
          difficultyLevel: DifficultyLevel.ADVANCED,
        },
        organization.id
      );

      expect(updated.name).toBe('Updated Name');
      expect(updated.description).toBe('Updated description');
      expect(updated.difficultyLevel).toBe(DifficultyLevel.ADVANCED);
      expect(updated.bodyPart).toBe('Arms'); // Unchanged
    });

    it('should not update exercise from different organization', async () => {
      const { organization, user } = await createTestData();

      // Create second organization
      const org2Result = await query(
        `INSERT INTO organizations (name, type, hipaa_agreed, hipaa_agreed_date)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        ['Other Clinic', 'SMALL_CLINIC', true, new Date()]
      );
      const org2 = org2Result.rows[0];

      const created = await exerciseRepository.create(
        {
          name: 'Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        org2.id,
        user.id
      );

      await expect(
        exerciseRepository.update(created.id, { name: 'Updated' }, organization.id)
      ).rejects.toThrow();
    });
  });

  describe('delete', () => {
    it('should delete exercise', async () => {
      const { organization, user } = await createTestData();

      const created = await exerciseRepository.create(
        {
          name: 'Exercise to Delete',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        organization.id,
        user.id
      );

      await exerciseRepository.delete(created.id, organization.id);

      const found = await exerciseRepository.findById(created.id);
      expect(found).toBeNull();
    });

    it('should not delete exercise from different organization', async () => {
      const { organization, user } = await createTestData();

      // Create second organization
      const org2Result = await query(
        `INSERT INTO organizations (name, type, hipaa_agreed, hipaa_agreed_date)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        ['Other Clinic', 'SMALL_CLINIC', true, new Date()]
      );
      const org2 = org2Result.rows[0];

      const created = await exerciseRepository.create(
        {
          name: 'Exercise',
          category: ExerciseCategory.STRENGTH,
          bodyPart: 'Arms',
          difficultyLevel: DifficultyLevel.BEGINNER,
          instructions: ['Do it'],
        },
        org2.id,
        user.id
      );

      await expect(exerciseRepository.delete(created.id, organization.id)).rejects.toThrow();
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
          instructions: ['Do it'],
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
          instructions: ['Stretch'],
        },
        organization.id,
        user.id
      );

      const count = await exerciseRepository.count(organization.id);

      expect(count).toBe(2);
    });
  });
});
