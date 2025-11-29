/**
 * Metadata used to construct custom exceptions.
 *
 * This interface defines the parameters needed to create an exception instance,
 * providing a consistent way to pass exception configuration data.
 *
 * @template TDetails - Type of additional error details (default: Record<string, unknown>)
 *
 * @example
 * ```typescript
 * const metadata: ExceptionMetadata<ValidationErrorDetails> = {
 *   errorCode: 'validation_failed',
 *   message: 'Email format is invalid',
 *   details: {
 *     field: 'email',
 *     constraint: 'isEmail',
 *     value: 'not-an-email'
 *   },
 *   statusCode: 422
 * };
 * ```
 */
export interface ExceptionMetadata<TDetails = Record<string, unknown>> {
  /**
   * Unique error code identifier for the error type.
   * Should be a constant string (e.g., 'account_not_verified', 'resource_not_found').
   * This code can be used for internationalization or client-side error handling.
   */
  readonly errorCode: string;

  /**
   * Human-readable error message describing what went wrong.
   * Should be clear, concise, and actionable.
   */
  readonly message: string;

  /**
   * Optional additional context-specific details about the error.
   * Type is generic to allow for strongly-typed error details.
   * If not provided, details will be undefined in the exception.
   */
  readonly details?: TDetails;

  /**
   * Optional HTTP status code for the exception.
   * If provided, this will be used as the HTTP response status.
   * If not provided, the exception class's default status code will be used.
   */
  readonly statusCode?: number;
}
