/**
 * Error Classes
 *
 * Custom error classes for structured error handling across the application.
 * These errors can be thrown in backend resolvers and handled consistently
 * in both the GraphQL error formatter and frontend error handlers.
 */

export { AppError } from './AppError.js';
export { ValidationError } from './ValidationError.js';
export { NotFoundError } from './NotFoundError.js';
export { AuthenticationError } from './AuthenticationError.js';
export { AuthorizationError } from './AuthorizationError.js';
