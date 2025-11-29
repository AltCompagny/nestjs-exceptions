import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorResponse } from '../interfaces/error-response.interface';
import { ExceptionMetadata } from '../interfaces/exception-metadata.interface';

/**
 * Abstract HTTP exception class that bridges custom exceptions with NestJS.
 *
 * This class extends NestJS's HttpException and provides a standardized
 * structure for custom exceptions, ensuring consistent error handling
 * throughout the application.
 *
 * All HTTP-specific exception classes should extend this class to ensure
 * proper integration with NestJS's exception filter system.
 *
 * @template TDetails - Type of additional error details. Can be a Record, or undefined for no details.
 *                      Default is undefined to allow exceptions without details.
 *
 * @abstract
 * @class HttpAppException
 * @extends HttpException
 *
 * @example
 * ```typescript
 * // Define a concrete HTTP exception
 * class BadRequestException<TDetails extends Record<string, unknown> | undefined = undefined>
 *   extends HttpAppException<TDetails> {
 *   constructor(errorCode: string, message: string, details?: TDetails) {
 *     super({
 *       errorCode,
 *       message,
 *       details,
 *       statusCode: 400,
 *     });
 *   }
 * }
 *
 * // Use the exception
 * throw new BadRequestException(
 *   'invalid_field_value',
 *   'Email format is invalid',
 *   { field: 'email', constraint: 'isEmail' }
 * );
 * ```
 */
export abstract class HttpAppException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpException {
  /**
   * Unique error code identifier for this exception.
   */
  public readonly errorCode: string;

  /**
   * Additional context-specific details about the error.
   */
  public readonly details: TDetails;

  /**
   * ISO 8601 timestamp indicating when the error occurred.
   */
  public readonly timestamp: Date;

  /**
   * HTTP status code for this exception.
   */
  private readonly statusCode: number;

  /**
   * Creates an instance of HttpAppException.
   *
   * This constructor accepts exception metadata and initializes the
   * HttpException with the appropriate parameters to ensure proper
   * error handling in the NestJS framework.
   *
   * @param metadata - Exception metadata containing error code, message, details, and status code
   *
   * @example
   * ```typescript
   * super({
   *   errorCode: 'resource_not_found',
   *   message: 'User not found',
   *   details: { resourceType: 'User', resourceId: 123, action: 'read' },
   *   statusCode: 404
   * });
   * ```
   */
  protected constructor(metadata: ExceptionMetadata<TDetails>) {
    const statusCode = metadata.statusCode ?? HttpStatus.INTERNAL_SERVER_ERROR;

    // Initialize HttpException with the error response
    super(
      {
        error: metadata.errorCode,
        message: metadata.message,
        details: metadata.details,
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );

    this.errorCode = metadata.errorCode;
    this.details = metadata.details as TDetails;
    this.timestamp = new Date();
    this.statusCode = statusCode;

    // Set the prototype explicitly to maintain instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }

  /**
   * Gets the HTTP status code for this exception.
   *
   * @returns The HTTP status code (e.g., 400, 404, 500)
   *
   * @example
   * ```typescript
   * const exception = new NotFoundException('user_not_found', 'User not found');
   * console.log(exception.getStatusCode()); // 404
   * ```
   */
  public getStatusCode(): number {
    return this.statusCode;
  }

  /**
   * Converts the exception to a JSON-serializable error response format.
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
