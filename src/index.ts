/**
 * Custom Exception System - Public API
 *
 * This module provides a comprehensive exception handling system for NestJS applications.
 * It includes base exception classes, HTTP-specific exceptions, interfaces, and constants.
 *
 * @module exceptions
 */

// ============================================
// Interfaces
// ============================================

/**
 * Standard error response format and metadata interfaces.
 */
export {
  AuthenticationErrorDetails,
  ConflictErrorDetails,
  ResourceErrorDetails,
  ValidationErrorDetails,
} from './interfaces/error-details.interface';
export { ErrorResponse } from './interfaces/error-response.interface';
export { ExceptionMetadata } from './interfaces/exception-metadata.interface';

/**
 * Options interface for exception creation with context override.
 * Allows manual context specification when auto-detection is insufficient.
 *
 * @example
 * ```typescript
 * throw new NotFoundException(
 *   ErrorCode.RESOURCE_NOT_FOUND,
 *   'User not found',
 *   { userId: 123 },
 *   { context: ContextType.HTTP }
 * );
 * ```
 */
export { ExceptionOptions } from './interfaces/exception-options.interface';

/**
 * RPC-specific exception metadata interface.
 * Used for constructing RPC exceptions with gRPC status codes.
 */
export { RpcExceptionMetadata } from './interfaces/rpc-exception-metadata.interface';

/**
 * WebSocket-specific exception metadata interface.
 * Used for constructing WebSocket exceptions with WS close codes.
 */
export { WsExceptionMetadata } from './interfaces/ws-exception-metadata.interface';

// ============================================
// Constants
// ============================================

/**
 * Error code constants and utilities.
 */
export { ErrorCode, isErrorCode } from './constants/error-codes.constant';

/**
 * Context type enum for identifying HTTP, RPC, or WebSocket execution contexts.
 * Used for manual context override in exception options.
 *
 * @example
 * ```typescript
 * import { ContextType } from '@your-org/exceptions';
 *
 * // Manual context specification
 * const options = { context: ContextType.RPC };
 * ```
 */
export { ContextType } from './constants/context-type.enum';

/**
 * gRPC status codes following official gRPC specification.
 * Used for setting appropriate status codes in RPC exceptions.
 *
 * @see https://grpc.github.io/grpc/core/md_doc_statuscodes.html
 *
 * @example
 * ```typescript
 * import { GrpcStatus } from '@your-org/exceptions';
 *
 * throw new RpcAppException({
 *   errorCode: 'user_not_found',
 *   message: 'User does not exist',
 *   grpcStatus: GrpcStatus.NOT_FOUND
 * });
 * ```
 */
export { GrpcStatus } from './constants/grpc-status.constant';

// ============================================
// Base Classes
// ============================================

/**
 * Abstract base exception classes.
 * These provide the foundation for all custom exceptions.
 */
export { AppException } from './base/app.exception';
export { HttpAppException } from './base/http-app.exception';

/**
 * RpcAppException - Base class for RPC/gRPC exceptions.
 * Extends NestJS RpcException for microservices communication.
 *
 * @example
 * ```typescript
 * class UserNotFoundRpcException extends RpcAppException<{ userId: number }> {
 *   constructor(userId: number) {
 *     super({
 *       errorCode: 'user_not_found',
 *       message: 'User does not exist',
 *       details: { userId },
 *       grpcStatus: GrpcStatus.NOT_FOUND
 *     });
 *   }
 * }
 * ```
 */
export { RpcAppException } from './base/rpc-app.exception';

/**
 * WsAppException - Base class for WebSocket exceptions.
 * Extends NestJS WsException for real-time communication.
 *
 * @example
 * ```typescript
 * class InvalidSubscriptionException extends WsAppException<{ topicId: string }> {
 *   constructor(topicId: string) {
 *     super({
 *       errorCode: 'invalid_subscription',
 *       message: 'Cannot subscribe to topic',
 *       details: { topicId },
 *       wsCode: 1008 // Policy Violation
 *     });
 *   }
 * }
 * ```
 */
export { WsAppException } from './base/ws-app.exception';

// ============================================
// HTTP Exception Classes
// ============================================

/**
 * HTTP-specific exception classes for common error scenarios.
 * Each class corresponds to a specific HTTP status code.
 */

/**
 * BadRequestException (400) - For invalid or malformed requests.
 * @see {@link BadRequestException}
 */
export { BadRequestException } from './http/bad-request.exception';

/**
 * UnauthorizedException (401) - For authentication failures.
 * @see {@link UnauthorizedException}
 */
export { UnauthorizedException } from './http/unauthorized.exception';

/**
 * ForbiddenException (403) - For authorization failures.
 * @see {@link ForbiddenException}
 */
export { ForbiddenException } from './http/forbidden.exception';

/**
 * NotFoundException (404) - For resource not found errors.
 * @see {@link NotFoundException}
 */
export { NotFoundException } from './http/not-found.exception';

/**
 * ConflictException (409) - For resource conflicts.
 * @see {@link ConflictException}
 */
export { ConflictException } from './http/conflict.exception';

/**
 * InternalServerErrorException (500) - For server errors.
 * @see {@link InternalServerErrorException}
 */
export { InternalServerErrorException } from './http/internal-server-error.exception';

// ============================================
// Context Detection Utilities
// ============================================

/**
 * Context detection utilities for automatic HTTP/RPC/WebSocket context identification.
 *
 * The ContextDetector automatically identifies the execution context using multiple
 * strategies. Results are cached for optimal performance.
 *
 * @example
 * ```typescript
 * import { ContextDetector, ContextType } from '@your-org/exceptions';
 *
 * // Auto-detect current context
 * const context = ContextDetector.detect();
 * // Returns ContextType.HTTP, ContextType.RPC, or ContextType.WS
 * ```
 */
export { ContextDetector } from './utils/context-detector';

/**
 * Strategy interface for implementing custom context detection logic.
 * Allows extending the detection system with custom strategies.
 *
 * @example
 * ```typescript
 * class CustomStrategy implements ContextDetectionStrategy {
 *   readonly priority = 75;
 *   readonly name = 'Custom';
 *
 *   detect(): ContextType | null {
 *     // Custom detection logic
 *     return ContextType.HTTP;
 *   }
 * }
 *
 * ContextDetector.registerStrategy(new CustomStrategy());
 * ```
 */
export { ContextDetectionStrategy } from './utils/context-detector';

/**
 * ExecutionContextStrategy - Primary context detection using NestJS ArgumentsHost.
 * Highest priority strategy that analyzes NestJS execution context.
 */
export { ExecutionContextStrategy } from './utils/context-detector';

/**
 * AsyncStorageStrategy - Context detection using Node.js AsyncLocalStorage.
 * Medium priority fallback when ExecutionContext is not available.
 * Requires manual context setup via setContext().
 */
export { AsyncStorageStrategy } from './utils/context-detector';

/**
 * StackTraceStrategy - Context detection via stack trace analysis.
 * Lowest priority, development-only strategy (disabled in production).
 */
export { StackTraceStrategy } from './utils/context-detector';

// ============================================
// Filter Services
// ============================================

/**
 * GlobalExceptionFilter - Application-wide exception handler.
 *
 * Catches all exceptions across HTTP, RPC, and WebSocket contexts,
 * logs them with full context, and transforms them into standardized
 * error responses.
 *
 * @example
 * ```typescript
 * // In main.ts
 * const app = await NestFactory.create(AppModule);
 * app.useGlobalFilters(app.get(GlobalExceptionFilter));
 * ```
 */
export { GlobalExceptionFilter } from './filters/global-exception.filter';

/**
 * ExceptionLogger - Structured logging service for exceptions.
 *
 * Provides centralized exception logging with rich request context,
 * appropriate log levels, and consistent formatting.
 *
 * @example
 * ```typescript
 * // In a custom filter
 * constructor(private readonly logger: ExceptionLogger) {}
 *
 * catch(exception: unknown, host: ArgumentsHost) {
 *   this.logger.logException(exception, host as ExecutionContext);
 * }
 * ```
 */
export { ExceptionLogger } from './filters/exception-logger.service';

/**
 * ExceptionTransformer - Exception transformation service.
 *
 * Transforms various exception types (AppException, HttpException, Error)
 * into standardized ErrorResponse format for consistent API responses.
 *
 * @example
 * ```typescript
 * // In a service or filter
 * constructor(private readonly transformer: ExceptionTransformer) {}
 *
 * const errorResponse = this.transformer.transformAppException(exception);
 * ```
 */
export { ExceptionTransformer } from './filters/exception-transformer';
