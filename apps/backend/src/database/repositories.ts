import { query } from './db';

/**
 * User Repository
 * These functions handle all database operations for users
 */

export interface User {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: 'THERAPIST' | 'PATIENT';
  created_at: Date;
  updated_at: Date;
}

export const UserRepository = {
  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  },

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  },

  /**
   * Create new user
   */
  async create(email: string, passwordHash: string, name: string, role: 'THERAPIST' | 'PATIENT'): Promise<User> {
    const result = await query(
      'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING *',
      [email, passwordHash, name, role]
    );
    return result.rows[0];
  },

  /**
   * Update user
   */
  async update(id: string, updates: Partial<Pick<User, 'name' | 'email'>>): Promise<User | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.name) {
      fields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }
    if (updates.email) {
      fields.push(`email = $${paramIndex++}`);
      values.push(updates.email);
    }

    if (fields.length === 0) {
      return await UserRepository.findById(id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  },
};

/**
 * Exercise Repository
 */

export interface Exercise {
  id: string;
  name: string;
  description: string | null;
  instructions: string[] | null;
  created_at: Date;
  updated_at: Date;
}

export interface ExerciseAngle {
  id: string;
  exercise_id: string;
  joint: string;
  min_angle: number;
  max_angle: number;
  description: string | null;
}

export const ExerciseRepository = {
  /**
   * Get all exercises
   */
  async findAll(): Promise<Exercise[]> {
    const result = await query('SELECT * FROM exercises ORDER BY name');
    return result.rows;
  },

  /**
   * Get exercise by ID
   */
  async findById(id: string): Promise<Exercise | null> {
    const result = await query('SELECT * FROM exercises WHERE id = $1', [id]);
    return result.rows[0] || null;
  },

  /**
   * Get ideal angles for an exercise
   */
  async getAngles(exerciseId: string): Promise<ExerciseAngle[]> {
    const result = await query(
      'SELECT * FROM exercise_angles WHERE exercise_id = $1',
      [exerciseId]
    );
    return result.rows;
  },
};

/**
 * Session Repository
 */

export interface ExerciseSession {
  id: string;
  user_id: string;
  exercise_id: string;
  performed_at: Date;
  rep_count: number;
  average_form_score: number;
  duration: number | null;
  feedback: string[] | null;
  created_at: Date;
}

export interface JointMetric {
  id: string;
  session_id: string;
  joint: string;
  angle: number;
  timestamp: number;
}

export const SessionRepository = {
  /**
   * Get sessions for a user
   */
  async findByUser(userId: string): Promise<ExerciseSession[]> {
    const result = await query(
      'SELECT * FROM exercise_sessions WHERE user_id = $1 ORDER BY performed_at DESC',
      [userId]
    );
    return result.rows;
  },

  /**
   * Get all sessions (for therapists)
   */
  async findAll(): Promise<ExerciseSession[]> {
    const result = await query(
      'SELECT * FROM exercise_sessions ORDER BY performed_at DESC'
    );
    return result.rows;
  },

  /**
   * Get session by ID
   */
  async findById(id: string): Promise<ExerciseSession | null> {
    const result = await query(
      'SELECT * FROM exercise_sessions WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  },

  /**
   * Create new session
   */
  async create(
    userId: string,
    exerciseId: string,
    repCount: number,
    averageFormScore: number,
    feedback: string[],
    duration?: number
  ): Promise<ExerciseSession> {
    const result = await query(
      `INSERT INTO exercise_sessions
       (user_id, exercise_id, rep_count, average_form_score, feedback, duration)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, exerciseId, repCount, averageFormScore, feedback, duration]
    );
    return result.rows[0];
  },

  /**
   * Add joint metrics to a session
   */
  async addJointMetrics(
    sessionId: string,
    metrics: Array<{ joint: string; angle: number; timestamp: number }>
  ): Promise<void> {
    for (const metric of metrics) {
      await query(
        'INSERT INTO joint_metrics (session_id, joint, angle, timestamp) VALUES ($1, $2, $3, $4)',
        [sessionId, metric.joint, metric.angle, metric.timestamp]
      );
    }
  },

  /**
   * Get joint metrics for a session
   */
  async getJointMetrics(sessionId: string): Promise<JointMetric[]> {
    const result = await query(
      'SELECT * FROM joint_metrics WHERE session_id = $1 ORDER BY timestamp',
      [sessionId]
    );
    return result.rows;
  },
};


