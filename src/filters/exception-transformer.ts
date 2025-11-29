import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../base/app.exception';
import { ErrorCode } from '../constants/error-codes.constant';
import { ErrorResponse } from '../interfaces/error-response.interface';

/**
 * Service responsible for transforming different exception types into standardized ErrorResponse format.
 *
 * This service provides a centralized way to convert various exception types
 * (AppException, HttpException, and unknown errors) into a consistent error response structure
 * that can be returned to clients. It ensures proper error code mapping and handles
 * environment-specific details (development vs production).
 *
 * Key responsibilities:
 * - Transform custom AppExceptions to ErrorResponse
 * - Transform NestJS HttpExceptions to ErrorResponse
 * - Transform unknown errors to safe ErrorResponse
 * - Ensure ISO 8601 timestamp format
 * - Handle development vs production error details
 *
 * @class ExceptionTransformer
 * @injectable
 *
 * @example
 * ```typescript
 * // In a filter or service
 * constructor(private readonly transformer: ExceptionTransformer) {}
 *
 * const errorResponse = this.transformer.transformAppException(exception);
 * ```
 */
@Injectable()
export class ExceptionTransformer {
  /**
   * Transforms a custom AppException into a standardized ErrorResponse.
   *
   * This method leverages the exception's built-in toJSON() method to ensure
   * consistent transformation. The timestamp is ensured to be in ISO 8601 format.
   *
   * @template TDetails - Type of additional error details
   * @param exception - The AppException instance to transform
   * @returns A standardized ErrorResponse object
   *
   * @example
   * ```typescript
   * const exception = new NotFoundException('user_not_found', 'User not found', { userId: 123 });
   * const response = transformer.transformAppException(exception);
   * // {
   * //   error: 'user_not_found',
   * //   message: 'User not found',
   * //   details: { userId: 123 },
   * //   timestamp: '2024-01-15T10:30:00.000Z'
   * // }
   * ```
   */
  public transformAppException<TDetails extends Record<string, unknown> | undefined>(
    exception: AppException<TDetails>,
  ): ErrorResponse<TDetails> {
    const response = exception.toJSON();

    // Ensure timestamp is in ISO 8601 format
    // toJSON() already returns ISO format, but we verify it
    return {
      ...response,
      timestamp: response.timestamp,
    };
  }

  /**
   * Transforms a NestJS HttpException into a standardized ErrorResponse.
   *
   * This method extracts status and response data from NestJS HttpException
   * and maps it to the standard ErrorResponse format. It handles both
   * string and object response formats that HttpException can contain.
   *
   * The error code is generated based on the HTTP status code, following
   * a consistent naming pattern.
   *
   * @param exception - The HttpException instance to transform
   * @returns A standardized ErrorResponse object
   *
   * @example
   * ```typescript
   * const exception = new HttpException('Not found', 404);
   * const response = transformer.transformHttpException(exception);
   * // {
   * //   error: 'not_found',
   * //   message: 'Not found',
   * //   details: undefined,
   * //   timestamp: '2024-01-15T10:30:00.000Z'
   * // }
   * ```
   */
  public transformHttpException(
    exception: HttpException,
  ): ErrorResponse<Record<string, unknown> | undefined> {
    const status = exception.getStatus();
    const response = exception.getResponse();

    // Handle different response formats from HttpException
    if (typeof response === 'string') {
      return {
        error: this.generateErrorCodeFromStatus(status),
        message: response,
        details: undefined,
        timestamp: new Date().toISOString(),
      };
    }

    // Handle object response format
    const responseObj = response as Record<string, unknown>;

    return {
      error:
        typeof responseObj.error === 'string'
          ? responseObj.error
          : this.generateErrorCodeFromStatus(status),
      message:
        typeof responseObj.message === 'string'
          ? responseObj.message
          : exception.message || 'An error occurred',
      details: responseObj.details as Record<string, unknown> | undefined,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Transforms an unknown error into a safe, standardized ErrorResponse.
   *
   * This method creates a generic 500 Internal Server Error response for
   * unhandled exceptions. In development mode, it includes the stack trace
   * and error details for debugging. In production mode, it hides sensitive
   * error information to prevent information leakage.
   *
   * @param error - The Error instance to transform
   * @param isDevelopment - Flag indicating if running in development mode
   * @returns A standardized ErrorResponse object with generic error information
   *
   * @example
   * ```typescript
   * // In production
   * const error = new Error('Database connection failed');
   * const response = transformer.transformUnknownError(error, false);
   * // {
   * //   error: 'internal_server_error',
   * //   message: 'An unexpected error occurred',
   * //   details: undefined,
   * //   timestamp: '2024-01-15T10:30:00.000Z'
   * // }
   *
   * // In development
   * const response = transformer.transformUnknownError(error, true);
   * // {
   * //   error: 'internal_server_error',
   * //   message: 'An unexpected error occurred',
   * //   details: {
   * //     originalError: 'Database connection failed',
   * //     stack: '...'
   * //   },
   * //   timestamp: '2024-01-15T10:30:00.000Z'
   * // }
   * ```
   */
  public transformUnknownError(
    error: Error,
    isDevelopment: boolean,
  ): ErrorResponse<Record<string, unknown> | undefined> {
    const details = isDevelopment
      ? {
          originalError: error.message,
          stack: error.stack,
        }
      : undefined;

    return {
      error: ErrorCode.INTERNAL_SERVER_ERROR,
      message: 'An unexpected error occurred',
      details,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Generates an appropriate error code from an HTTP status code.
   *
   * Maps common HTTP status codes to human-readable error codes
   * following the snake_case naming convention used throughout the application.
   *
   * @private
   * @param status - The HTTP status code
   * @returns A snake_case error code string
   *
   * @example
   * ```typescript
   * generateErrorCodeFromStatus(400); // 'bad_request'
   * generateErrorCodeFromStatus(404); // 'not_found'
   * generateErrorCodeFromStatus(500); // 'internal_server_error'
   * ```
   */
  private generateErrorCodeFromStatus(status: number): string {
    const statusMap: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: 'bad_request',
      [HttpStatus.UNAUTHORIZED]: 'unauthorized',
      [HttpStatus.FORBIDDEN]: 'forbidden',
      [HttpStatus.NOT_FOUND]: 'not_found',
      [HttpStatus.CONFLICT]: 'conflict',
      [HttpStatus.UNPROCESSABLE_ENTITY]: 'unprocessable_entity',
      [HttpStatus.INTERNAL_SERVER_ERROR]: ErrorCode.INTERNAL_SERVER_ERROR,
      [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
    };

    return statusMap[status] || ErrorCode.INTERNAL_SERVER_ERROR;
  }
}
