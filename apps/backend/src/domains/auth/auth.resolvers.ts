/**
 * Auth Resolvers
 *
 * GraphQL resolvers for authentication and session management.
 * Handles login, logout, token refresh, and password changes.
 */

import { HIPAAAuthService } from '../../auth';
import { query } from '../../database/db';
import { AuthResult, AuthenticateInput, RefreshTokenInput, ChangePasswordInput } from './auth.types';
import {
  AuthenticateSchema,
  RefreshTokenSchema,
  ChangePasswordSchema,
  AuthenticationError,
  NotFoundError,
} from '@physio-ai/utils';

/**
 * Auth context passed to resolvers
 */
export interface AuthContext {
  user?: {
    id: string;
    email: string;
    role: string;
    organization_id: string;
  };
  session?: {
    token: string;
  };
}

type ResolverParent = Record<string, never>;

/**
 * Map database user row to GraphQL User type
 */
function mapUser(row: {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  organization_id: string;
  phone?: string;
  mfa_enabled?: boolean;
  last_login?: Date | string;
  is_active?: boolean;
  email_verified?: boolean;
  created_at?: Date;
  updated_at?: Date;
}) {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    organizationId: row.organization_id,
    phone: row.phone,
    mfaEnabled: row.mfa_enabled ?? false,
    lastLogin: row.last_login instanceof Date
      ? row.last_login.toISOString()
      : row.last_login,
    isActive: row.is_active ?? true,
    emailVerified: row.email_verified ?? false,
    createdAt: row.created_at instanceof Date
      ? row.created_at.toISOString()
      : (row.created_at as string | undefined),
    updatedAt: row.updated_at instanceof Date
      ? row.updated_at.toISOString()
      : (row.updated_at as string | undefined),
  };
}

/**
 * Map auth service result to GraphQL AuthResult type
 */
function mapAuthResult(result: {
  token: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    first_name?: string;
    last_name?: string;
    name?: string;  // Legacy field for backwards compatibility
    role: string;
    organization_id?: string;
    phone?: string;
    mfa_enabled?: boolean;
    last_login?: Date | string;
    is_active?: boolean;
    email_verified?: boolean;
    created_at?: Date;
    updated_at?: Date;
  };
}): AuthResult {
  // Support both new schema (first_name/last_name) and legacy (name)
  const firstName = result.user.first_name || result.user.name?.split(' ')[0] || '';
  const lastName = result.user.last_name || result.user.name?.split(' ').slice(1).join(' ') || '';

  return {
    token: result.token,
    refreshToken: result.refreshToken,
    expiresIn: result.expiresIn,
    user: {
      id: result.user.id,
      email: result.user.email,
      firstName,
      lastName,
      role: result.user.role,
      organizationId: result.user.organization_id || '',
      phone: result.user.phone,
      mfaEnabled: result.user.mfa_enabled ?? false,
      lastLogin: result.user.last_login instanceof Date
        ? result.user.last_login.toISOString()
        : result.user.last_login,
      isActive: result.user.is_active ?? true,
      emailVerified: result.user.email_verified ?? false,
      createdAt: result.user.created_at instanceof Date
        ? result.user.created_at.toISOString()
        : (result.user.created_at as string | undefined),
      updatedAt: result.user.updated_at instanceof Date
        ? result.user.updated_at.toISOString()
        : (result.user.updated_at as string | undefined),
    },
  };
}

export const authResolvers = {
  Query: {
    /**
     * Get currently authenticated user
     */
    me: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: AuthContext
    ) => {
      if (!context.user) {
        throw AuthenticationError.missingToken();
      }

      // Fetch fresh user data from database
      const result = await query(
        'SELECT * FROM users WHERE id = $1',
        [context.user.id]
      );

      if (!result.rows[0]) {
        throw new NotFoundError('User', context.user.id);
      }

      return mapUser(result.rows[0]);
    },
  },

  Mutation: {
    /**
     * Authenticate user with email and password
     */
    authenticate: async (
      _parent: ResolverParent,
      args: AuthenticateInput
    ) => {
      // Validate input with Zod (runtime validation)
      const validated = AuthenticateSchema.parse(args);

      const result = await HIPAAAuthService.authenticate(validated.email, validated.password);
      if (!result) {
        throw AuthenticationError.invalidCredentials();
      }
      return mapAuthResult(result);
    },

    /**
     * Refresh access token using refresh token
     */
    refreshToken: async (
      _parent: ResolverParent,
      args: RefreshTokenInput
    ) => {
      // Validate input with Zod (runtime validation)
      const validated = RefreshTokenSchema.parse(args);

      const result = await HIPAAAuthService.refreshToken(validated.refreshToken);
      if (!result) {
        throw new AuthenticationError('Invalid refresh token');
      }
      return mapAuthResult(result);
    },

    /**
     * Logout current user session
     */
    logout: async (
      _parent: ResolverParent,
      _args: Record<string, never>,
      context: AuthContext
    ) => {
      if (!context.session?.token) {
        throw new AuthenticationError('No active session');
      }
      await HIPAAAuthService.logout(context.session.token);
      return true;
    },

    /**
     * Change user password
     */
    changePassword: async (
      _parent: ResolverParent,
      args: ChangePasswordInput,
      context: AuthContext
    ) => {
      if (!context.user) {
        throw AuthenticationError.missingToken();
      }

      // Validate input with Zod (runtime validation)
      const validated = ChangePasswordSchema.parse(args);

      await HIPAAAuthService.changePassword(
        context.user.id,
        validated.currentPassword,
        validated.newPassword
      );
      return true;
    },
  },
};
