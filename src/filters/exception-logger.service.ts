import { ExecutionContext, HttpException, Injectable, Logger } from '@nestjs/common';
import { Request } from 'express';
import { AppException } from '../base/app.exception';

/**
 * Service responsible for structured logging of exceptions with request context.
 *
 * This service provides centralized exception logging with rich contextual information
 * extracted from the request. It formats log messages consistently and uses appropriate
 * log levels based on the severity of the exception (4xx vs 5xx errors).
 *
 * Key responsibilities:
 * - Extract request context (method, URL, IP address)
 * - Format structured log messages
 * - Use appropriate log levels based on error type
 * - Include exception type and message information
 * - Provide consistent logging format across the application
 *
 * @class ExceptionLogger
 * @injectable
 *
 * @example
 * ```typescript
 * // In a filter
 * constructor(private readonly logger: ExceptionLogger) {}
 *
 * this.logger.logException(exception, context);
 * ```
 */
@Injectable()
export class ExceptionLogger {
  /**
   * NestJS Logger instance for structured logging.
   * Context is set to 'ExceptionLogger' to identify log source.
   */
  private readonly logger = new Logger(ExceptionLogger.name);

  /**
   * Logs an exception with full request context and metadata.
   *
   * This method extracts request information from the ExecutionContext,
   * formats a structured log message, and logs it with the appropriate level.
   * For 5xx errors (server errors), it uses 'error' level. For 4xx errors
   * (client errors), it uses 'warn' level.
   *
   * The log includes:
   * - HTTP method and URL
   * - Client IP address
   * - Exception type
   * - Exception message
   * - HTTP status code (if available)
   *
   * @param exception - The exception to log (can be AppException, HttpException, or Error)
   * @param context - The ExecutionContext containing request information
   *
   * @example
   * ```typescript
   * try {
   *   // ... some code that throws
   * } catch (exception) {
   *   this.logger.logException(exception, context);
   * }
   * ```
   */
  public logException(exception: unknown, context: ExecutionContext): void {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request>();

    const logMessage = this.formatLogMessage(exception, request);
    const statusCode = this.extractStatusCode(exception);

    // Determine log level based on status code
    // 5xx errors are logged as errors, 4xx as warnings
    const isServerError = statusCode >= 500;

    if (isServerError) {
      this.logger.error(logMessage, this.getStackTrace(exception));
    } else {
      this.logger.warn(logMessage);
    }

    // Log additional structured context for analysis
    this.logStructuredContext(exception, request, statusCode);
  }

  /**
   * Formats a human-readable log message from an exception and request.
   *
   * Creates a concise, informative log message that includes:
   * - HTTP method and URL
   * - Client IP address
   * - Exception type name
   * - Exception message
   *
   * @private
   * @param exception - The exception to format
   * @param request - The Express Request object
   * @returns A formatted log message string
   *
   * @example
   * ```typescript
   * // Returns something like:
   * // "POST /api/users from 192.168.1.1 - NotFoundException: User not found"
   * ```
   */
  private formatLogMessage(exception: unknown, request: Request): string {
    const method = request.method;
    const url = request.url;
    const ip = this.extractClientIp(request);
    const exceptionType = this.getExceptionType(exception);
    const message = this.getExceptionMessage(exception);

    return `${method} ${url} from ${ip} - ${exceptionType}: ${message}`;
  }

  /**
   * Logs structured context information for advanced analysis and monitoring.
   *
   * This method logs additional context in a structured JSON format that can be
   * easily parsed by log aggregation systems. It includes request metadata,
   * exception details, and error code information.
   *
   * @private
   * @param exception - The exception to log
   * @param request - The Express Request object
   * @param statusCode - The HTTP status code
   */
  private logStructuredContext(exception: unknown, request: Request, statusCode: number): void {
    const context = {
      timestamp: new Date().toISOString(),
      method: request.method,
      url: request.url,
      ip: this.extractClientIp(request),
      userAgent: request.headers['user-agent'],
      statusCode,
      exceptionType: this.getExceptionType(exception),
      errorCode: this.getErrorCode(exception),
      message: this.getExceptionMessage(exception),
    };

    this.logger.debug(`Exception context: ${JSON.stringify(context)}`);
  }

  /**
   * Extracts the client IP address from the request.
   *
   * Checks multiple headers in order of preference to handle proxies and load balancers:
   * 1. x-forwarded-for (most common proxy header)
   * 2. x-real-ip (alternative proxy header)
   * 3. request.ip (direct connection)
   *
   * @private
   * @param request - The Express Request object
   * @returns The client IP address or 'unknown' if not found
   */
  private extractClientIp(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (request.headers['x-real-ip'] as string) ||
      request.ip ||
      'unknown'
    );
  }

  /**
   * Extracts the HTTP status code from various exception types.
   *
   * @private
   * @param exception - The exception to extract status from
   * @returns The HTTP status code, or 500 if not determinable
   */
  private extractStatusCode(exception: unknown): number {
    if (this.isAppException(exception)) {
      return exception.getStatusCode();
    }

    if (this.isHttpException(exception)) {
      return exception.getStatus();
    }

    return 500; // Internal Server Error for unknown exceptions
  }

  /**
   * Gets a descriptive exception type name.
   *
   * @private
   * @param exception - The exception to get type from
   * @returns The exception type name
   */
  private getExceptionType(exception: unknown): string {
    if (exception instanceof Error) {
      return exception.constructor.name;
    }

    return typeof exception === 'object' && exception !== null
      ? exception.constructor.name
      : 'UnknownError';
  }

  /**
   * Extracts the error message from various exception types.
   *
   * @private
   * @param exception - The exception to extract message from
   * @returns The error message
   */
  private getExceptionMessage(exception: unknown): string {
    if (exception instanceof Error) {
      return exception.message;
    }

    if (typeof exception === 'string') {
      return exception;
    }

    return 'An unexpected error occurred';
  }

  /**
   * Extracts the error code from AppException instances.
   *
   * @private
   * @param exception - The exception to extract error code from
   * @returns The error code or undefined
   */
  private getErrorCode(exception: unknown): string | undefined {
    if (this.isAppException(exception)) {
      return exception.errorCode;
    }

    return undefined;
  }

  /**
   * Gets the stack trace from an exception.
   *
   * @private
   * @param exception - The exception to get stack trace from
   * @returns The stack trace or undefined
   */
  private getStackTrace(exception: unknown): string | undefined {
    if (exception instanceof Error) {
      return exception.stack;
    }

    return undefined;
  }

  /**
   * Type guard to check if exception is an AppException.
   *
   * @private
   * @param exception - The exception to check
   * @returns True if exception is an AppException
   */
  private isAppException(exception: unknown): exception is AppException {
    return exception instanceof AppException;
  }

  /**
   * Type guard to check if exception is an HttpException.
   *
   * @private
   * @param exception - The exception to check
   * @returns True if exception is an HttpException
   */
  private isHttpException(exception: unknown): exception is HttpException {
    return exception instanceof HttpException;
  }
}
