/**
 * Validation Error
 *
 * Thrown when input validation fails (e.g., Zod schema validation).
 * Includes field-level error details for frontend display.
 */
import { AppError } from './AppError.js';

export class ValidationError extends AppError {
  /**
   * Field-level validation errors
   * Key: field name (e.g., 'email', 'dateOfBirth')
   * Value: array of error messages for that field
   */
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(message: string, fieldErrors?: Record<string, string[]>) {
    super(
      message,
      'VALIDATION_ERROR',
      400, // Bad Request
      true, // Operational error
      { fieldErrors }
    );
    this.fieldErrors = fieldErrors;
  }

  /**
   * Create ValidationError from Zod error
   */
  static fromZodError(zodError: { flatten: () => { fieldErrors: Record<string, string[]> } }): ValidationError {
    const { fieldErrors } = zodError.flatten();
    return new ValidationError('Validation failed', fieldErrors);
  }
}
