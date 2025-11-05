/**
 * Not Found Error
 *
 * Thrown when a requested resource does not exist.
 * Commonly used in repositories when findById returns null.
 */
import { AppError } from './AppError.js';

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const message = id
      ? `${resource} with id ${id} not found`
      : `${resource} not found`;

    super(
      message,
      'NOT_FOUND',
      404, // Not Found
      true, // Operational error
      { resource, id }
    );
  }
}
