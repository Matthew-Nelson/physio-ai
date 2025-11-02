/**
 * Organization Guard Utilities
 *
 * Enforces multi-tenancy isolation and role-based access control.
 * All resolvers should use these guards to prevent cross-organization data access.
 *
 * HIPAA Critical: Multi-tenancy violations are serious security breaches.
 */

import {
  UnauthenticatedError,
  UnauthorizedError,
  OrganizationMismatchError,
} from './errors';

/**
 * User role enum
 */
export enum UserRole {
  PATIENT = 'PATIENT',
  CLINICIAN = 'CLINICIAN',
  CLINIC_ADMIN = 'CLINIC_ADMIN',
}

/**
 * Minimal user interface for guards
 */
export interface GuardUser {
  id: string;
  email: string;
  role: UserRole | string;
  organization_id: string;
}

/**
 * Resolver context interface
 */
export interface GuardContext {
  user: GuardUser | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Require authentication
 * Throws UnauthenticatedError if user not logged in
 *
 * @param context - GraphQL context
 * @returns Authenticated user
 * @throws UnauthenticatedError
 */
export function requireAuth(context: GuardContext): GuardUser {
  if (!context.user) {
    throw new UnauthenticatedError('You must be logged in to perform this action');
  }
  return context.user;
}

/**
 * Require specific role
 * Throws UnauthorizedError if user doesn't have required role
 *
 * @param context - GraphQL context
 * @param roles - Required role(s)
 * @returns Authenticated user with required role
 * @throws UnauthenticatedError | UnauthorizedError
 */
export function requireRole(
  context: GuardContext,
  roles: UserRole | UserRole[]
): GuardUser {
  const user = requireAuth(context);

  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  const hasRole = allowedRoles.some((role) => user.role === role);

  if (!hasRole) {
    const roleNames = allowedRoles.join(', ');
    throw new UnauthorizedError(
      `This action requires one of the following roles: ${roleNames}`
    );
  }

  return user;
}

/**
 * Require CLINICIAN role
 *
 * @param context - GraphQL context
 * @returns Authenticated clinician
 */
export function requireClinician(context: GuardContext): GuardUser {
  return requireRole(context, UserRole.CLINICIAN);
}

/**
 * Require CLINIC_ADMIN role
 *
 * @param context - GraphQL context
 * @returns Authenticated admin
 */
export function requireAdmin(context: GuardContext): GuardUser {
  return requireRole(context, UserRole.CLINIC_ADMIN);
}

/**
 * Require CLINIC_ADMIN or CLINICIAN role
 *
 * @param context - GraphQL context
 * @returns Authenticated staff member
 */
export function requireStaff(context: GuardContext): GuardUser {
  return requireRole(context, [UserRole.CLINICIAN, UserRole.CLINIC_ADMIN]);
}

/**
 * Check if user belongs to specific organization
 * Throws OrganizationMismatchError if mismatch
 *
 * @param user - User to check
 * @param organizationId - Required organization ID
 * @throws OrganizationMismatchError
 */
export function requireOrganization(
  user: GuardUser,
  organizationId: string
): void {
  if (user.organization_id !== organizationId) {
    throw new OrganizationMismatchError(
      'Access denied: resource belongs to a different organization'
    );
  }
}

/**
 * Check if user can access a resource
 * Combines auth check + organization check
 *
 * @param context - GraphQL context
 * @param resourceOrganizationId - Organization ID of the resource
 * @returns Authenticated user from same organization
 * @throws UnauthenticatedError | OrganizationMismatchError
 */
export function requireResourceAccess(
  context: GuardContext,
  resourceOrganizationId: string
): GuardUser {
  const user = requireAuth(context);
  requireOrganization(user, resourceOrganizationId);
  return user;
}

/**
 * Check if user is accessing their own data (for patients)
 *
 * @param context - GraphQL context
 * @param resourceUserId - User ID of the resource owner
 * @returns true if user owns the resource
 */
export function isOwner(context: GuardContext, resourceUserId: string): boolean {
  if (!context.user) return false;
  return context.user.id === resourceUserId;
}

/**
 * Require user to be owner or staff
 * Patients can only access their own data, staff can access any data in their org
 *
 * @param context - GraphQL context
 * @param resourceUserId - User ID of resource owner
 * @param resourceOrganizationId - Organization ID of resource
 * @returns Authenticated user
 */
export function requireOwnerOrStaff(
  context: GuardContext,
  resourceUserId: string,
  resourceOrganizationId: string
): GuardUser {
  const user = requireAuth(context);

  // Staff can access any resource in their organization
  if (user.role === UserRole.CLINICIAN || user.role === UserRole.CLINIC_ADMIN) {
    requireOrganization(user, resourceOrganizationId);
    return user;
  }

  // Patients can only access their own data
  if (user.role === UserRole.PATIENT) {
    if (user.id !== resourceUserId) {
      throw new UnauthorizedError('You can only access your own data');
    }
    requireOrganization(user, resourceOrganizationId);
    return user;
  }

  throw new UnauthorizedError('Invalid user role');
}

/**
 * Get organization ID from authenticated user
 * Convenience method for most common pattern
 *
 * @param context - GraphQL context
 * @returns Organization ID
 */
export function getOrganizationId(context: GuardContext): string {
  const user = requireAuth(context);
  return user.organization_id;
}

/**
 * Get user ID from authenticated user
 *
 * @param context - GraphQL context
 * @returns User ID
 */
export function getUserId(context: GuardContext): string {
  const user = requireAuth(context);
  return user.id;
}

/**
 * Check if user has role (without throwing)
 *
 * @param context - GraphQL context
 * @param roles - Role(s) to check
 * @returns true if user has role
 */
export function hasRole(
  context: GuardContext,
  roles: UserRole | UserRole[]
): boolean {
  if (!context.user) return false;

  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  return allowedRoles.some((role) => context.user?.role === role);
}

/**
 * Check if user is authenticated (without throwing)
 *
 * @param context - GraphQL context
 * @returns true if authenticated
 */
export function isAuthenticated(context: GuardContext): boolean {
  return context.user !== null;
}
