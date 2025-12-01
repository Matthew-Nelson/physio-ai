import { query } from './db';
import * as crypto from 'crypto';
import {
  UserRepository as IUserRepository,
  CreateUserData,
  DbUser,
  SessionRepository as ISessionRepository,
  CreateSessionData,
  Session,
  AuditService as IAuditService,
  SecurityEvent
} from '@physio-ai/auth';

/**
 * Database implementation of UserRepository interface
 */
export class UserRepository implements IUserRepository {
  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<DbUser | null> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (!result.rows[0]) {
      return null;
    }

    return this.mapRowToDbUser(result.rows[0]);
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<DbUser | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );

    if (!result.rows[0]) {
      return null;
    }

    return this.mapRowToDbUser(result.rows[0]);
  }

  /**
   * Create new user
   */
  async create(userData: CreateUserData): Promise<DbUser> {
    // Split name into first_name and last_name
    const nameParts = userData.name.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || nameParts[0] || '';

    const result = await query(
      `INSERT INTO users (
        email, password_hash, first_name, last_name, role, organization_id,
        mfa_secret, mfa_enabled, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *`,
      [
        userData.email,
        userData.passwordHash,
        firstName,
        lastName,
        userData.role, // MVP: maps to role column in database
        userData.organizationId || null,
        userData.mfaSecret || null,
        userData.mfaEnabled || false
      ]
    );

    return this.mapRowToDbUser(result.rows[0]);
  }

  /**
   * Update user
   */
  async update(id: string, updates: Partial<DbUser>): Promise<DbUser | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    // Build dynamic update query
    if (updates.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(updates.email);
    }
    if (updates.password_hash !== undefined) {
      fields.push(`password_hash = $${paramIndex++}`);
      values.push(updates.password_hash);
    }
    if (updates.name !== undefined) {
      // Split name into first_name and last_name
      const nameParts = updates.name.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || nameParts[0] || '';
      fields.push(`first_name = $${paramIndex++}`);
      values.push(firstName);
      fields.push(`last_name = $${paramIndex++}`);
      values.push(lastName);
    }
    if (updates.role !== undefined) {
      fields.push(`role = $${paramIndex++}`);
      values.push(updates.role);
    }
    if (updates.organization_id !== undefined) {
      fields.push(`organization_id = $${paramIndex++}`);
      values.push(updates.organization_id);
    }
    if (updates.mfa_secret !== undefined) {
      fields.push(`mfa_secret = $${paramIndex++}`);
      values.push(updates.mfa_secret);
    }
    if (updates.mfa_enabled !== undefined) {
      fields.push(`mfa_enabled = $${paramIndex++}`);
      values.push(updates.mfa_enabled);
    }
    if (updates.last_login !== undefined) {
      fields.push(`last_login = $${paramIndex++}`);
      values.push(updates.last_login);
    }
    if (updates.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(updates.is_active);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    // Always update the updated_at timestamp
    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return result.rows[0] ? this.mapRowToDbUser(result.rows[0]) : null;
  }

  /**
   * Delete user
   */
  async delete(id: string): Promise<void> {
    await query('DELETE FROM users WHERE id = $1', [id]);
  }

  /**
   * Map database row to DbUser interface
   */
  private mapRowToDbUser(row: any): DbUser {
    return {
      id: row.id,
      email: row.email,
      password_hash: row.password_hash,
      name: `${row.first_name} ${row.last_name}`,
      first_name: row.first_name,
      last_name: row.last_name,
      role: row.role, // MVP: read from role column
      organization_id: row.organization_id,

      // Professional info (for clinicians)
      license_number: row.license_number,
      license_state: row.license_state,
      license_expiry: row.license_expiry,

      // Security
      mfa_secret: row.mfa_secret,
      mfa_enabled: row.mfa_enabled || false,
      last_login: row.last_login,
      is_active: row.is_active !== undefined ? row.is_active : true,

      // HIPAA training
      hipaa_training_completed: row.hipaa_training_completed || false,
      hipaa_training_date: row.hipaa_training_date,

      // Audit
      created_at: row.created_at,
      updated_at: row.updated_at
    };
  }
}

/**
 * Database implementation of SessionRepository interface
 */
export class SessionRepository implements ISessionRepository {
  /**
   * Hash token for storage (SHA-256)
   */
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Create new session
   */
  async create(sessionData: CreateSessionData): Promise<Session> {
    const tokenHash = this.hashToken(sessionData.token);
    const refreshTokenHash = sessionData.refreshToken ? this.hashToken(sessionData.refreshToken) : null;

    const result = await query(
      `INSERT INTO user_sessions (
        user_id, organization_id, token_hash, refresh_token_hash, expires_at,
        ip_address, user_agent, created_at, last_accessed_at
      ) VALUES ($1, (SELECT organization_id FROM users WHERE id = $1), $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *`,
      [
        sessionData.userId,
        tokenHash,
        refreshTokenHash,
        sessionData.expiresAt,
        sessionData.ipAddress || null,
        sessionData.userAgent || null
      ]
    );

    return this.mapRowToSession(result.rows[0], sessionData.token, sessionData.refreshToken);
  }

  /**
   * Find session by token
   */
  async findByToken(token: string): Promise<Session | null> {
    const tokenHash = this.hashToken(token);
    const result = await query(
      'SELECT * FROM user_sessions WHERE token_hash = $1',
      [tokenHash]
    );

    if (!result.rows[0]) {
      return null;
    }

    return this.mapRowToSession(result.rows[0], token, undefined);
  }

  /**
   * Find session by refresh token
   */
  async findByRefreshToken(refreshToken: string): Promise<Session | null> {
    const refreshTokenHash = this.hashToken(refreshToken);
    const result = await query(
      'SELECT * FROM user_sessions WHERE refresh_token_hash = $1',
      [refreshTokenHash]
    );

    if (!result.rows[0]) {
      return null;
    }

    return this.mapRowToSession(result.rows[0], undefined, refreshToken);
  }

  /**
   * Update session
   */
  async update(id: string, updates: Partial<Session>): Promise<Session | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (updates.token !== undefined) {
      fields.push(`token_hash = $${paramIndex++}`);
      values.push(this.hashToken(updates.token));
    }
    if (updates.refreshToken !== undefined) {
      fields.push(`refresh_token_hash = $${paramIndex++}`);
      values.push(this.hashToken(updates.refreshToken));
    }
    if (updates.expiresAt !== undefined) {
      fields.push(`expires_at = $${paramIndex++}`);
      values.push(updates.expiresAt);
    }
    if (updates.ipAddress !== undefined) {
      fields.push(`ip_address = $${paramIndex++}`);
      values.push(updates.ipAddress);
    }
    if (updates.userAgent !== undefined) {
      fields.push(`user_agent = $${paramIndex++}`);
      values.push(updates.userAgent);
    }
    if (updates.lastAccessedAt !== undefined) {
      fields.push(`last_accessed_at = $${paramIndex++}`);
      values.push(updates.lastAccessedAt);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    values.push(id);

    const result = await query(
      `UPDATE user_sessions SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return result.rows[0] ? this.mapRowToSession(result.rows[0], updates.token, updates.refreshToken) : null;
  }

  /**
   * Delete session
   */
  async delete(id: string): Promise<void> {
    await query('DELETE FROM user_sessions WHERE id = $1', [id]);
  }

  /**
   * Delete all sessions for a user
   */
  async deleteByUserId(userId: string): Promise<void> {
    await query('DELETE FROM user_sessions WHERE user_id = $1', [userId]);
  }

  /**
   * Find session by ID (helper method)
   */
  private async findById(id: string): Promise<Session | null> {
    const result = await query(
      'SELECT * FROM user_sessions WHERE id = $1',
      [id]
    );

    if (!result.rows[0]) {
      return null;
    }

    // Note: Can't retrieve original tokens from hashes, return placeholder
    return this.mapRowToSession(result.rows[0], '[HASHED]', '[HASHED]');
  }

  /**
   * Map database row to Session interface
   * @param row Database row
   * @param token Original token (if available, since we can't unhash)
   * @param refreshToken Original refresh token (if available)
   */
  private mapRowToSession(row: any, token?: string, refreshToken?: string): Session {
    return {
      id: row.id,
      userId: row.user_id,
      token: token || '[HASHED]',
      refreshToken: refreshToken || '[HASHED]',
      expiresAt: row.expires_at,
      createdAt: row.created_at,
      lastAccessedAt: row.last_accessed_at || row.created_at, // HIPAA requirement - session activity tracking
      ipAddress: row.ip_address,
      userAgent: row.user_agent
    };
  }
}

/**
 * Database implementation of AuditService interface
 */
export class AuditService implements IAuditService {
  /**
   * Log access event
   */
  async logAccess(userId: string, resource: string, action: string, details: any): Promise<void> {
    // Get user info for audit log (denormalized for audit integrity)
    const userResult = await query('SELECT role, email, organization_id FROM users WHERE id = $1', [userId]);
    const user = userResult.rows[0];

    if (!user) {
      console.warn(`Cannot log access for unknown user: ${userId}`);
      return;
    }

    // Get previous hash (FIXED: Migration 001 uses 'log_hash' and 'created_at')
    const prevHashResult = await query(
      'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
      [user.organization_id]
    );
    const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

    // Calculate hash
    const eventData = JSON.stringify({ userId, action, resource, timestamp: new Date() });
    const currentHash = crypto.createHash('sha256').update(eventData + previousHash).digest('hex');

    await query(
      `INSERT INTO audit_logs (
        user_id, user_role, user_email, action, resource_type, resource_id,
        organization_id, contains_phi, status, ip_address, user_agent,
        log_hash, previous_log_hash, risk_level
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        userId,
        user.role, // Denormalized - preserved even if user deleted
        user.email, // Denormalized - preserved even if user deleted
        action,
        resource, // resource_type
        details?.resourceId || null,
        user.organization_id,
        details?.containsPHI || false,
        'SUCCESS', // status
        details?.ipAddress || null,
        details?.userAgent || null,
        currentHash, // log_hash (FIXED)
        previousHash, // previous_log_hash (FIXED)
        'LOW' // risk_level
      ]
    );
  }

  /**
   * Log security event
   */
  async logSecurityEvent(event: SecurityEvent): Promise<void> {
    // Get user info if userId provided
    let user = null;
    if (event.userId) {
      const userResult = await query('SELECT role, email, organization_id FROM users WHERE id = $1', [event.userId]);
      user = userResult.rows[0];
    }

    // For system events, use system user
    const userId = event.userId || '00000000-0000-0000-0000-000000000000';
    const orgId = user?.organization_id || '00000000-0000-0000-0000-000000000000';

    // Get previous hash (per-organization for separate hash chains)
    // FIXED: Migration 001 uses 'log_hash' and 'created_at'
    const prevHashResult = await query(
      'SELECT log_hash FROM audit_logs WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 1',
      [orgId]
    );
    const previousHash = prevHashResult.rows[0]?.log_hash || 'GENESIS';

    // Calculate hash
    const eventData = JSON.stringify({
      userId,
      action: event.type,
      timestamp: new Date()
    });
    const hash = crypto.createHash('sha256').update(eventData + previousHash).digest('hex');

    await query(
      `INSERT INTO audit_logs (
        user_id, action, resource_type, resource_id,
        organization_id, contains_phi, status, ip_address, user_agent,
        log_hash, previous_log_hash, risk_level
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        userId,
        event.type,
        'security_event', // resource_type
        null, // resource_id
        orgId,
        false, // contains_phi - security events don't contain PHI
        'SUCCESS', // status
        event.ipAddress || null,
        event.userAgent || null,
        hash, // log_hash (FIXED)
        previousHash, // previous_log_hash (FIXED)
        'MEDIUM' // risk_level
      ]
    );
  }

}

// Export singleton instances
export const userRepository = new UserRepository();
export const sessionRepository = new SessionRepository();
export const auditService = new AuditService();
