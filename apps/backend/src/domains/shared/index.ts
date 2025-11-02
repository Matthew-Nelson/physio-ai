/**
 * Shared Domain Utilities
 *
 * This module exports all shared utilities used across domains.
 * Import from here for convenience:
 *
 * ```typescript
 * import {
 *   NotFoundError,
 *   requireAuth,
 *   AuditLogger,
 *   BaseRepository
 * } from '../shared';
 * ```
 */

// Error types
export * from './errors';

// Organization guard (access control)
export * from './organization-guard';

// Audit logging
export * from './audit-logger';

// Base repository
export * from './base-repository';

// Field resolver helpers
export * from './field-resolver-helpers';
