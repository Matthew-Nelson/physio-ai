/**
 * Auth Domain Types
 *
 * Type definitions for authentication (JWT-based auth, session management).
 */

/**
 * Authentication result returned after login/refresh
 */
export interface AuthResult {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    organizationId?: string;
    phone?: string;
    mfaEnabled?: boolean;
    lastLogin?: string;
    isActive?: boolean;
    emailVerified?: boolean;
    createdAt?: string;
    updatedAt?: string;
  };
  token: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Input for authentication
 */
export interface AuthenticateInput {
  email: string;
  password: string;
}

/**
 * Input for token refresh
 */
export interface RefreshTokenInput {
  refreshToken: string;
}

/**
 * Input for password change
 */
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}
