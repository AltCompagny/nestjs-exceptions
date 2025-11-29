/**
 * Standard error response format returned by all custom exceptions.
 *
 * This interface defines the structure of error responses sent to clients,
 * ensuring consistency across the entire application.
 *
 * @template TDetails - Type of additional error details (default: Record<string, unknown>)
 *
 * @example
 * ```typescript
 * const response: ErrorResponse<ValidationErrorDetails> = {
 *   error: 'validation_failed',
 *   message: 'Input validation failed',
 *   details: {
 *     field: 'email',
 *     constraint: 'isEmail',
 *     value: 'invalid-email'
 *   },
 *   timestamp: '2024-01-15T10:30:00.000Z'
 * };
 * ```
 */
export interface ErrorResponse<TDetails = Record<string, unknown>> {
  /**
   * Unique error code identifier for the error type.
   * Should be a constant string (e.g., 'account_not_verified', 'invalid_credentials').
   */
  readonly error: string;

  /**
   * Human-readable error message describing what went wrong.
   * Should be clear and actionable for developers and end users.
   */
  readonly message: string;

  /**
   * Additional context-specific details about the error.
   * Type is generic to allow for strongly-typed error details.
   */
  readonly details: TDetails;

  /**
   * ISO 8601 timestamp indicating when the error occurred.
   * Format: YYYY-MM-DDTHH:mm:ss.sssZ
   */
  readonly timestamp: string;
}
