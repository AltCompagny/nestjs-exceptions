import { ErrorResponse } from '../interfaces/error-response.interface';

/**
 * Abstract base exception class for all custom application exceptions.
 *
 * This class provides the foundational structure for all custom exceptions in the application,
 * ensuring consistent error handling and reporting. It supports generic typing for error details,
 * allowing for strongly-typed, context-specific error information.
 *
 * All custom exceptions must extend this class either directly or through intermediate classes.
 *
 * @template TDetails - Type of additional error details. Can be a Record, or undefined for no details.
 *                      Default is undefined to allow exceptions without details.
 *
 * @abstract
 * @class AppException
 * @extends Error
 *
 * @example
 * ```typescript
 * // Define a concrete exception class
 * class ValidationException extends AppException<ValidationErrorDetails> {
 *   getStatusCode(): number {
 *     return 422;
 *   }
 * }
 *
 * // Use the exception
 * throw new ValidationException(
 *   'validation_failed',
 *   'Email format is invalid',
 *   { field: 'email', constraint: 'isEmail', value: 'not-an-email' }
 * );
 * ```
 */
export abstract class AppException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends Error {
  /**
   * Unique error code identifier for this exception.
   * Should be a constant string (e.g., 'account_not_verified', 'resource_not_found').
   */
  public readonly errorCode: string;

  /**
   * Human-readable error message describing what went wrong.
   * Inherited from Error class but redeclared for clarity and readonly modifier.
   */
  public readonly message: string;

  /**
   * Additional context-specific details about the error.
   * Strongly typed based on the generic parameter TDetails.
   * Will be undefined if no details are provided.
   */
  public readonly details: TDetails;

  /**
   * ISO 8601 timestamp indicating when the error occurred.
   * Captured at the moment of exception instantiation.
   */
  public readonly timestamp: Date;

  /**
   * Creates an instance of AppException.
   *
   * @param errorCode - Unique error code identifier
   * @param message - Human-readable error message
   * @param details - Optional context-specific error details
   *
   * @example
   * ```typescript
   * super('resource_not_found', 'User not found', {
   *   resourceType: 'User',
   *   resourceId: 123,
   *   action: 'read'
   * });
   * ```
   */
  protected constructor(errorCode: string, message: string, details: TDetails) {
    super(message);

    this.errorCode = errorCode;
    this.message = message;
    this.details = details;
    this.timestamp = new Date();

    // Maintains proper stack trace for where error was thrown (V8 only)
    if ((Error as any).captureStackTrace) {
      (Error as any).captureStackTrace(this, this.constructor);
    }

    // Set the prototype explicitly to maintain instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /**
   * Gets the HTTP status code for this exception.
   *
   * This method must be implemented by all concrete exception classes
   * to specify the appropriate HTTP status code for the error type.
   *
   * @returns The HTTP status code (e.g., 400, 404, 500)
   *
   * @abstract
   *
   * @example
   * ```typescript
   * getStatusCode(): number {
   *   return 404; // Not Found
   * }
   * ```
   */
  public abstract getStatusCode(): number;

  /**
   * Converts the exception to a JSON-serializable error response format.
   *
   * This method creates a standardized error response object that can be
   * sent to clients, logged, or used for debugging. The response includes
   * the error code, message, details, and timestamp in ISO 8601 format.
   *
   * @returns A standardized error response object
   *
   * @example
   * ```typescript
   * const errorResponse = exception.toJSON();
   * // {
   * //   error: 'validation_failed',
   * //   message: 'Email format is invalid',
   * //   details: { field: 'email', constraint: 'isEmail', value: 'not-an-email' },
   * //   timestamp: '2024-01-15T10:30:00.000Z'
   * // }
   * ```
   */
  public toJSON(): ErrorResponse<TDetails> {
    return {
      error: this.errorCode,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp.toISOString(),
    };
  }
}
