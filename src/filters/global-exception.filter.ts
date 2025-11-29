import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { WsException } from '@nestjs/websockets';
import { Response } from 'express';
import { AppException } from '../base/app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ErrorResponse } from '../interfaces/error-response.interface';
import { ExceptionLogger } from './exception-logger.service';
import { ExceptionTransformer } from './exception-transformer';

/**
 * Global exception filter that catches all exceptions and transforms them into standardized error responses.
 *
 * This filter serves as the application's centralized error handling mechanism,
 * catching all unhandled exceptions and transforming them into consistent,
 * well-structured error responses. It integrates with the ExceptionTransformer
 * for response formatting and ExceptionLogger for structured logging.
 *
 * Key responsibilities:
 * - Catch all exceptions at the application level across HTTP, RPC, and WebSocket contexts
 * - Log exceptions with full request context
 * - Transform exceptions to standardized ErrorResponse format
 * - Set appropriate status codes for each context type
 * - Handle different exception types (AppException, framework exceptions, Error)
 * - Provide different error details for development vs production
 *
 * This filter supports three execution contexts:
 * - HTTP: Traditional REST API requests
 * - RPC: Microservices and gRPC communication
 * - WebSocket: Real-time bidirectional communication
 *
 * This filter is typically registered globally in main.ts to ensure
 * all exceptions are caught and handled consistently.
 *
 * @class GlobalExceptionFilter
 * @implements {ExceptionFilter}
 * @injectable
 *
 * @example
 * ```typescript
 * // In main.ts
 * const app = await NestFactory.create(AppModule);
 * app.useGlobalFilters(app.get(GlobalExceptionFilter));
 * ```
 */
@Injectable()
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  /**
   * Creates an instance of GlobalExceptionFilter.
   *
   * Dependencies are injected via constructor to enable proper testing
   * and follow dependency injection best practices.
   *
   * @param transformer - Service for transforming exceptions to error responses
   * @param logger - Service for structured exception logging
   * @param configService - Optional service for environment detection
   *
   * @example
   * ```typescript
   * // Automatic injection by NestJS
   * constructor(
   *   private readonly transformer: ExceptionTransformer,
   *   private readonly logger: ExceptionLogger,
   *   private readonly configService?: ConfigService,
   * ) {}
   * ```
   */
  constructor(
    private readonly transformer: ExceptionTransformer,
    private readonly logger: ExceptionLogger,
  ) {}

  /**
   * Catches and handles all exceptions thrown in the application across all context types.
   *
   * This method is the main entry point for exception handling. It detects the
   * execution context type (HTTP, RPC, or WebSocket) and routes to the appropriate
   * handler method.
   *
   * Context routing:
   * - 'http': Routes to handleHttpException() for REST API requests
   * - 'rpc': Routes to handleRpcException() for microservices/gRPC
   * - 'ws': Routes to handleWsException() for WebSocket connections
   * - default: Falls back to HTTP handling for unknown context types
   *
   * @param exception - The exception that was thrown
   * @param host - ArgumentsHost providing access to context-specific objects
   *
   * @example
   * ```typescript
   * // This method is called automatically by NestJS when an exception is thrown
   * // HTTP context
   * throw new NotFoundException('user_not_found', 'User not found');
   * // -> Handled by handleHttpException()
   *
   * // RPC context
   * throw new RpcException({ code: 'NOT_FOUND', message: 'User not found' });
   * // -> Handled by handleRpcException()
   *
   * // WebSocket context
   * throw new WsException('invalid_subscription');
   * // -> Handled by handleWsException()
   * ```
   */
  public catch(exception: unknown, host: ArgumentsHost): void {
    const contextType = host.getType<'http' | 'rpc' | 'ws'>();

    switch (contextType) {
      case 'http':
        return this.handleHttpException(exception, host);
      case 'rpc':
        return this.handleRpcException(exception, host);
      case 'ws':
        return this.handleWsException(exception, host);
      default:
        // Fallback to HTTP for unknown context types
        return this.handleHttpException(exception, host);
    }
  }

  /**
   * Handles exceptions in HTTP context (REST API requests).
   *
   * This method processes HTTP-specific exceptions and sends JSON responses
   * to the client. It performs the following steps:
   * 1. Extracts HTTP context and response object
   * 2. Logs the exception with full context
   * 3. Determines exception type using type guards
   * 4. Transforms exception to standardized ErrorResponse
   * 5. Sets appropriate HTTP status code
   * 6. Sends JSON response to client
   *
   * Exception type handling:
   * - AppException: Custom application exceptions with predefined structure
   * - HttpException: NestJS built-in HTTP exceptions
   * - Unknown Error: Any other errors (treated as 500 Internal Server Error)
   *
   * @private
   * @param exception - The exception that was thrown
   * @param host - ArgumentsHost providing access to HTTP request/response
   *
   * @example
   * ```typescript
   * // Automatically called for HTTP exceptions
   * throw new BadRequestException('invalid_input', 'Invalid email format');
   * // Returns: HTTP 400 with { error: 'invalid_input', message: 'Invalid email format', ... }
   * ```
   */
  private handleHttpException(exception: unknown, host: ArgumentsHost): void {
    const httpContext = host.switchToHttp();
    const response = httpContext.getResponse<Response>();

    // Step 1: Log the exception with full context
    this.logger.logException(exception, host as ExecutionContext);

    // Step 2: Determine exception type and transform to ErrorResponse
    let errorResponse: ErrorResponse<Record<string, unknown> | undefined>;
    let statusCode: number;

    if (this.isAppException(exception)) {
      // Handle custom AppException
      errorResponse = this.transformer.transformAppException(exception);
      statusCode = exception.getStatusCode();
    } else if (this.isHttpException(exception)) {
      // Handle NestJS HttpException
      errorResponse = this.transformer.transformHttpException(exception);
      statusCode = exception.getStatus();
    } else {
      // Handle unknown errors
      const isDevelopment = this.isDevelopmentEnvironment();
      const error = exception instanceof Error ? exception : new Error(String(exception));
      errorResponse = this.transformer.transformUnknownError(error, isDevelopment);
      statusCode = 500;
    }

    // Step 3: Ensure timestamp is current
    errorResponse = {
      ...errorResponse,
      timestamp: new Date().toISOString(),
    };

    // Step 4: Send standardized error response
    response.status(statusCode).json(errorResponse);
  }

  /**
   * Handles exceptions in RPC context (microservices and gRPC).
   *
   * This method processes RPC-specific exceptions and throws properly formatted
   * RPC error responses. It transforms exceptions into a format compatible with
   * NestJS microservices and gRPC protocols.
   *
   * Exception type handling:
   * - RpcAppException: Custom RPC exceptions with gRPC status codes
   * - RpcException: NestJS built-in RPC exceptions
   * - Unknown Error: Any other errors (treated as gRPC UNKNOWN status)
   *
   * The error response includes:
   * - error: Error code or type identifier
   * - message: Human-readable error description
   * - details: Additional context-specific information
   * - timestamp: ISO 8601 timestamp
   * - grpcStatus: gRPC status code (for gRPC transports)
   *
   * @private
   * @param exception - The exception that was thrown
   * @param host - ArgumentsHost providing access to RPC context
   * @throws {RpcException} Always throws an RpcException with formatted error response
   *
   * @example
   * ```typescript
   * // Automatically called for RPC exceptions
   * throw new RpcAppException({
   *   errorCode: 'user_not_found',
   *   message: 'User does not exist',
   *   grpcStatus: 5 // NOT_FOUND
   * });
   * // Throws: RPC error with gRPC status 5
   * ```
   */
  private handleRpcException(exception: unknown, host: ArgumentsHost): void {
    // Log the exception with full context
    this.logger.logException(exception, host as ExecutionContext);

    // Determine exception type and create RPC error response
    let errorResponse: ErrorResponse<Record<string, unknown> | undefined>;

    if (this.isRpcAppException(exception)) {
      // Handle custom RpcAppException
      errorResponse = exception.toJSON();
    } else if (this.isRpcException(exception)) {
      // Handle NestJS RpcException
      const rpcError = exception.getError();
      errorResponse = {
        error:
          typeof rpcError === 'object' && rpcError !== null && 'code' in rpcError
            ? String((rpcError as { code: unknown }).code)
            : 'rpc_error',
        message:
          typeof rpcError === 'string'
            ? rpcError
            : typeof rpcError === 'object' && rpcError !== null && 'message' in rpcError
              ? String((rpcError as { message: unknown }).message)
              : 'An RPC error occurred',
        details:
          typeof rpcError === 'object' && rpcError !== null
            ? (rpcError as Record<string, unknown>)
            : undefined,
        timestamp: new Date().toISOString(),
      };
    } else {
      // Handle unknown errors
      const isDevelopment = this.isDevelopmentEnvironment();
      const error = exception instanceof Error ? exception : new Error(String(exception));
      errorResponse = this.transformer.transformUnknownError(error, isDevelopment);
    }

    // Ensure timestamp is current
    errorResponse = {
      ...errorResponse,
      timestamp: new Date().toISOString(),
    };

    // Throw RPC exception with formatted error response
    throw new RpcException(errorResponse);
  }

  /**
   * Handles exceptions in WebSocket context (real-time communication).
   *
   * This method processes WebSocket-specific exceptions and emits error events
   * to the connected client. It transforms exceptions into a format suitable for
   * WebSocket communication.
   *
   * Exception type handling:
   * - WsAppException: Custom WebSocket exceptions with WS close codes
   * - WsException: NestJS built-in WebSocket exceptions
   * - Unknown Error: Any other errors (treated as WS Internal Error)
   *
   * The error response includes:
   * - error: Error code or type identifier
   * - message: Human-readable error description
   * - details: Additional context-specific information
   * - timestamp: ISO 8601 timestamp
   *
   * The error is emitted to the WebSocket client, allowing the client-side
   * to handle it appropriately (e.g., display error message, reconnect, etc.)
   *
   * @private
   * @param exception - The exception that was thrown
   * @param host - ArgumentsHost providing access to WebSocket context
   * @throws {WsException} Always throws a WsException with formatted error response
   *
   * @example
   * ```typescript
   * // Automatically called for WebSocket exceptions
   * throw new WsAppException({
   *   errorCode: 'invalid_subscription',
   *   message: 'Cannot subscribe to non-existent topic',
   *   wsCode: 1008 // Policy Violation
   * });
   * // Throws: { error: 'invalid_subscription', message: '...', timestamp: '...' }
   * ```
   */
  private handleWsException(exception: unknown, host: ArgumentsHost): void {
    // Log the exception with full context
    this.logger.logException(exception, host as ExecutionContext);

    // Determine exception type and create WebSocket error response
    let errorResponse: ErrorResponse<Record<string, unknown> | undefined>;

    if (this.isWsAppException(exception)) {
      // Handle custom WsAppException
      errorResponse = exception.toJSON();
    } else if (this.isWsException(exception)) {
      // Handle NestJS WsException
      const wsError = exception.getError();
      errorResponse = {
        error:
          typeof wsError === 'object' && wsError !== null && 'code' in wsError
            ? String((wsError as { code: unknown }).code)
            : 'ws_error',
        message:
          typeof wsError === 'string'
            ? wsError
            : typeof wsError === 'object' && wsError !== null && 'message' in wsError
              ? String((wsError as { message: unknown }).message)
              : 'A WebSocket error occurred',
        details:
          typeof wsError === 'object' && wsError !== null
            ? (wsError as Record<string, unknown>)
            : undefined,
        timestamp: new Date().toISOString(),
      };
    } else {
      // Handle unknown errors
      const isDevelopment = this.isDevelopmentEnvironment();
      const error = exception instanceof Error ? exception : new Error(String(exception));
      errorResponse = this.transformer.transformUnknownError(error, isDevelopment);
    }

    // Ensure timestamp is current
    errorResponse = {
      ...errorResponse,
      timestamp: new Date().toISOString(),
    };

    // Throw WebSocket exception with formatted error response
    throw new WsException(errorResponse);
  }

  /**
   * Type guard to check if the error is an AppException.
   *
   * Uses instanceof check to determine if the exception is a custom
   * AppException. This allows for proper type narrowing in TypeScript.
   *
   * @private
   * @param error - The error to check
   * @returns True if the error is an AppException, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isAppException(error)) {
   *   // TypeScript knows error is AppException here
   *   const statusCode = error.getStatusCode();
   * }
   * ```
   */
  private isAppException(error: unknown): error is AppException {
    return error instanceof AppException;
  }

  /**
   * Type guard to check if the error is an HttpException.
   *
   * Uses instanceof check to determine if the exception is a NestJS
   * HttpException. This includes all built-in NestJS exceptions like
   * BadRequestException, NotFoundException, etc.
   *
   * @private
   * @param error - The error to check
   * @returns True if the error is an HttpException, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isHttpException(error)) {
   *   // TypeScript knows error is HttpException here
   *   const status = error.getStatus();
   * }
   * ```
   */
  private isHttpException(error: unknown): error is HttpException {
    return error instanceof HttpException;
  }

  /**
   * Type guard to check if the error is an RpcAppException.
   *
   * Uses instanceof check to determine if the exception is a custom
   * RpcAppException. This allows for proper type narrowing in TypeScript.
   *
   * @private
   * @param error - The error to check
   * @returns True if the error is an RpcAppException, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isRpcAppException(error)) {
   *   // TypeScript knows error is RpcAppException here
   *   const grpcStatus = error.getGrpcStatus();
   * }
   * ```
   */
  private isRpcAppException(error: unknown): error is RpcAppException {
    return error instanceof RpcAppException;
  }

  /**
   * Type guard to check if the error is an RpcException.
   *
   * Uses instanceof check to determine if the exception is a NestJS
   * RpcException. This includes all RPC-related exceptions from the
   * microservices package.
   *
   * @private
   * @param error - The error to check
   * @returns True if the error is an RpcException, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isRpcException(error)) {
   *   // TypeScript knows error is RpcException here
   *   const rpcError = error.getError();
   * }
   * ```
   */
  private isRpcException(error: unknown): error is RpcException {
    return error instanceof RpcException;
  }

  /**
   * Type guard to check if the error is a WsAppException.
   *
   * Uses instanceof check to determine if the exception is a custom
   * WsAppException. This allows for proper type narrowing in TypeScript.
   *
   * @private
   * @param error - The error to check
   * @returns True if the error is a WsAppException, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isWsAppException(error)) {
   *   // TypeScript knows error is WsAppException here
   *   const wsCode = error.getWsCode();
   * }
   * ```
   */
  private isWsAppException(error: unknown): error is WsAppException {
    return error instanceof WsAppException;
  }

  /**
   * Type guard to check if the error is a WsException.
   *
   * Uses instanceof check to determine if the exception is a NestJS
   * WsException. This includes all WebSocket-related exceptions from the
   * websockets package.
   *
   * @private
   * @param error - The error to check
   * @returns True if the error is a WsException, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isWsException(error)) {
   *   // TypeScript knows error is WsException here
   *   const wsError = error.getError();
   * }
   * ```
   */
  private isWsException(error: unknown): error is WsException {
    return error instanceof WsException;
  }

  /**
   * Determines if the application is running in development environment.
   *
   * Checks the NODE_ENV environment variable to determine the current
   * environment. Direct process.env access is used.
   *
   * In development mode, the filter includes additional error details
   * like stack traces to aid debugging. In production, it hides these
   * details to prevent information leakage.
   *
   * @private
   * @returns True if running in development mode, false otherwise
   *
   * @example
   * ```typescript
   * if (this.isDevelopmentEnvironment()) {
   *   // Include stack trace and detailed error information
   * } else {
   *   // Hide sensitive error details
   * }
   * ```
   */
  private isDevelopmentEnvironment(): boolean {
    return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined;
  }
}
