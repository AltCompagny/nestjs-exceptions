/**
 * Application error codes.
 *
 * This enum provides a centralized definition of all error codes used throughout
 * the application. String enums ensure type safety while maintaining readable
 * string values at runtime for logging and debugging.
 *
 * Error codes follow the pattern: CATEGORY_SPECIFIC_ERROR
 * - Use UPPER_SNAKE_CASE for constant naming
 * - Use lowercase_snake_case for string values
 * - Group related error codes together
 *
 * @example
 * ```typescript
 * throw new UnauthorizedException(
 *   ErrorCode.ACCOUNT_NOT_VERIFIED,
 *   'Please verify your email address'
 * );
 * ```
 */
export enum ErrorCode {
  // ============================================
  // Authentication & Authorization Errors (4xx)
  // ============================================

  /**
   * Account exists but email verification is pending.
   * User needs to verify their email before accessing the system.
   */
  ACCOUNT_NOT_VERIFIED = 'account_not_verified',

  /**
   * Invalid authentication credentials provided.
   * Username/email or password is incorrect.
   */
  INVALID_CREDENTIALS = 'invalid_credentials',

  /**
   * User lacks required permissions for the requested action.
   * User is authenticated but not authorized.
   */
  INSUFFICIENT_PERMISSIONS = 'insufficient_permissions',

  /**
   * Authentication token is invalid or malformed.
   */
  INVALID_TOKEN = 'invalid_token',

  /**
   * Authentication token has expired.
   */
  TOKEN_EXPIRED = 'token_expired',

  // ============================================
  // Resource Errors (4xx)
  // ============================================

  /**
   * Requested resource does not exist in the system.
   */
  RESOURCE_NOT_FOUND = 'resource_not_found',

  /**
   * Resource already exists and cannot be created again.
   * Typically used for duplicate entries.
   */
  RESOURCE_ALREADY_EXISTS = 'resource_already_exists',

  /**
   * Resource cannot be deleted due to dependencies or constraints.
   */
  RESOURCE_CANNOT_BE_DELETED = 'resource_cannot_be_deleted',

  // ============================================
  // Validation Errors (4xx)
  // ============================================

  /**
   * Input validation failed.
   * One or more fields do not meet validation requirements.
   */
  VALIDATION_FAILED = 'validation_failed',

  /**
   * Required field is missing from the request.
   */
  MISSING_REQUIRED_FIELD = 'missing_required_field',

  /**
   * Field value is invalid or does not meet format requirements.
   */
  INVALID_FIELD_VALUE = 'invalid_field_value',

  // ============================================
  // Conflict Errors (4xx)
  // ============================================

  /**
   * Email address is already registered in the system.
   */
  EMAIL_ALREADY_EXISTS = 'email_already_exists',

  /**
   * Username is already taken by another user.
   */
  USERNAME_ALREADY_EXISTS = 'username_already_exists',

  /**
   * Resource conflict with existing data.
   * Generic conflict error for other scenarios.
   */
  RESOURCE_CONFLICT = 'resource_conflict',

  // ============================================
  // Server Errors (5xx)
  // ============================================

  /**
   * Unexpected internal server error occurred.
   * Generic error for unhandled exceptions.
   */
  INTERNAL_SERVER_ERROR = 'internal_server_error',

  /**
   * External service or API is unavailable.
   */
  SERVICE_UNAVAILABLE = 'service_unavailable',

  /**
   * Database operation failed.
   */
  DATABASE_ERROR = 'database_error',

  /**
   * Required external service did not respond in time.
   */
  EXTERNAL_SERVICE_TIMEOUT = 'external_service_timeout',
}

/**
 * Type guard to check if a string is a valid ErrorCode.
 *
 * @param code - The string to check
 * @returns True if the string is a valid ErrorCode value
 *
 * @example
 * ```typescript
 * if (isErrorCode(someString)) {
 *   // someString is guaranteed to be a valid error code
 *   throw new BadRequestException(someString, 'Error occurred');
 * }
 * ```
 */
export function isErrorCode(code: string): code is ErrorCode {
  return Object.values(ErrorCode).includes(code as ErrorCode);
}
