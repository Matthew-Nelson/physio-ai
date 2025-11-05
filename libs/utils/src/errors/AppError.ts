/**
 * Base Application Error
 *
 * Base class for all custom application errors.
 * Includes error code, HTTP status code, and operational flag.
 *
 * Operational errors are expected errors that should be handled gracefully.
 * Non-operational errors are programmer errors (bugs) that should be logged.
 */
export class AppError extends Error {
  /**
   * Unique error code (e.g., 'VALIDATION_ERROR', 'NOT_FOUND')
   */
  public readonly code: string;

  /**
   * HTTP-equivalent status code (for REST-like semantics)
   */
  public readonly statusCode: number;

  /**
   * Whether this is an operational error (expected) vs programmer error (bug)
   */
  public readonly isOperational: boolean;

  /**
   * Additional structured data associated with the error
   */
  public readonly data?: Record<string, unknown>;

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    data?: Record<string, unknown>
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.data = data;

    // Maintains proper stack trace for where error was thrown (V8 only)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
