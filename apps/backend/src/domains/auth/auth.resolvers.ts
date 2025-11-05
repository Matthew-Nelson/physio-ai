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
  name: string;
  role: string;
  organization_id: string;
  license_number?: string;
  license_state?: string;
  license_expiry?: Date | string;
  npi?: string;
  specialization?: string;
  mfa_enabled?: boolean;
  last_login?: Date | string;
  is_active?: boolean;
  hipaa_training_completed?: boolean;
  hipaa_training_date?: Date | string;
  created_at?: Date;
  updated_at?: Date;
}) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    organizationId: row.organization_id,
    licenseNumber: row.license_number,
    licenseState: row.license_state,
    licenseExpiry: row.license_expiry instanceof Date
      ? row.license_expiry.toISOString()
      : row.license_expiry,
    npi: row.npi,
    specialization: row.specialization,
    mfaEnabled: row.mfa_enabled ?? false,
    lastLogin: row.last_login instanceof Date
      ? row.last_login.toISOString()
      : row.last_login,
    isActive: row.is_active ?? true,
    hipaaTrainingCompleted: row.hipaa_training_completed ?? false,
    hipaaTrainingDate: row.hipaa_training_date instanceof Date
      ? row.hipaa_training_date.toISOString()
      : row.hipaa_training_date,
    createdAt: row.created_at instanceof Date
      ? row.created_at.toISOString()
      : row.created_at,
    updatedAt: row.updated_at instanceof Date
      ? row.updated_at.toISOString()
      : row.updated_at,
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
    name: string;
    role: string;
    organization_id?: string;  // Optional to match service response
    license_number?: string;
    license_state?: string;
    license_expiry?: Date | string;
    npi?: string;
    specialization?: string;
    mfa_enabled?: boolean;
    last_login?: Date | string;
    is_active?: boolean;
    hipaa_training_completed?: boolean;
    hipaa_training_date?: Date | string;
    created_at?: Date;
    updated_at?: Date;
  };
}): AuthResult {
  return {
    token: result.token,
    refreshToken: result.refreshToken,
    expiresIn: result.expiresIn,
    user: {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      organizationId: result.user.organization_id || '',
      licenseNumber: result.user.license_number,
      licenseState: result.user.license_state,
      licenseExpiry: result.user.license_expiry instanceof Date
        ? result.user.license_expiry.toISOString()
        : result.user.license_expiry,
      npi: result.user.npi,
      specialization: result.user.specialization,
      mfaEnabled: result.user.mfa_enabled ?? false,
      lastLogin: result.user.last_login instanceof Date
        ? result.user.last_login.toISOString()
        : result.user.last_login,
      isActive: result.user.is_active ?? true,
      hipaaTrainingCompleted: result.user.hipaa_training_completed ?? false,
      hipaaTrainingDate: result.user.hipaa_training_date instanceof Date
        ? result.user.hipaa_training_date.toISOString()
        : result.user.hipaa_training_date,
      createdAt: result.user.created_at instanceof Date
        ? result.user.created_at.toISOString()
        : result.user.created_at,
      updatedAt: result.user.updated_at instanceof Date
        ? result.user.updated_at.toISOString()
        : result.user.updated_at,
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
