/**
 * Predefined error detail types for common error scenarios.
 *
 * These interfaces provide strongly-typed structures for error details,
 * ensuring consistency in error reporting across the application.
 */

/**
 * Details for validation errors.
 *
 * Used when input validation fails, providing information about
 * which field failed validation and why.
 *
 * @example
 * ```typescript
 * const details: ValidationErrorDetails = {
 *   field: 'email',
 *   constraint: 'isEmail',
 *   value: 'not-an-email'
 * };
 * ```
 */
export interface ValidationErrorDetails {
  /**
   * The name of the field that failed validation.
   */
  readonly field: string;

  /**
   * The validation constraint that was violated (e.g., 'isEmail', 'minLength', 'required').
   */
  readonly constraint: string;

  /**
   * The invalid value that was provided.
   * Can be any type (string, number, object, etc.).
   */
  readonly value: unknown;
}

/**
 * Details for authentication errors.
 *
 * Used when authentication fails or verification is required,
 * providing context about the authentication state.
 *
 * @example
 * ```typescript
 * const details: AuthenticationErrorDetails = {
 *   email: 'user@example.com',
 *   verification_email_sent: true,
 *   attempts_remaining: 2
 * };
 * ```
 */
export interface AuthenticationErrorDetails {
  /**
   * The email address associated with the authentication attempt.
   */
  readonly email: string;

  /**
   * Indicates whether a verification email was sent to the user.
   */
  readonly verification_email_sent: boolean;

  /**
   * Optional number of authentication attempts remaining before account lockout.
   * If undefined, no limit is enforced.
   */
  readonly attempts_remaining?: number;
}

/**
 * Details for resource-related errors.
 *
 * Used when operations on resources fail (not found, cannot create, cannot delete, etc.),
 * providing information about the resource and the attempted action.
 *
 * @example
 * ```typescript
 * const details: ResourceErrorDetails = {
 *   resourceType: 'User',
 *   resourceId: '123',
 *   action: 'delete'
 * };
 * ```
 */
export interface ResourceErrorDetails {
  /**
   * The type of resource (e.g., 'User', 'Post', 'Comment').
   */
  readonly resourceType: string;

  /**
   * The unique identifier of the resource.
   * Can be a string (UUID) or number (database ID).
   */
  readonly resourceId: string | number;

  /**
   * The action that was attempted on the resource (e.g., 'read', 'update', 'delete').
   */
  readonly action: string;
}

/**
 * Details for conflict errors.
 *
 * Used when a resource conflict occurs (e.g., duplicate entry, unique constraint violation),
 * providing information about the conflicting field and existing value.
 *
 * @example
 * ```typescript
 * const details: ConflictErrorDetails = {
 *   conflictingField: 'email',
 *   existingValue: 'user@example.com'
 * };
 * ```
 */
export interface ConflictErrorDetails {
  /**
   * The field that caused the conflict (e.g., 'email', 'username').
   */
  readonly conflictingField: string;

  /**
   * The existing value that conflicts with the attempted operation.
   */
  readonly existingValue: string | number;
}
