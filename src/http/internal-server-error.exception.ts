import { HttpAppException } from '../base/http-app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ContextType } from '../constants/context-type.enum';
import { ErrorCode } from '../constants/error-codes.constant';
import { GrpcStatus } from '../constants/grpc-status.constant';
import { ExceptionOptions } from '../interfaces/exception-options.interface';
import { ContextDetector } from '../utils/context-detector';

/**
 * Unified InternalServerErrorException with automatic context detection.
 *
 * Automatically detects whether to throw HTTP 500, gRPC INTERNAL, or WebSocket 1011.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new InternalServerErrorException(
 *   ErrorCode.DATABASE_ERROR,
 *   'Database connection failed',
 *   { operation: 'findUser', error: 'Connection timeout' }
 * );
 *
 * // Using factory method
 * throw InternalServerErrorException.databaseError(
 *   'Failed to fetch user',
 *   { operation: 'findUser', error: 'Connection timeout' }
 * );
 * ```
 */
export class InternalServerErrorException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> {
  constructor(errorCode: string, message: string, details?: TDetails, options?: ExceptionOptions) {
    const context = options?.context ?? ContextDetector.detect();

    if (context === ContextType.RPC) {
      return new RpcInternalServerErrorException(errorCode, message, details) as any;
    } else if (context === ContextType.WS) {
      return new WsInternalServerErrorException(errorCode, message, details) as any;
    } else {
      return new HttpInternalServerErrorException(errorCode, message, details) as any;
    }
  }

  /**
   * Factory method for database errors.
   *
   * @example
   * ```typescript
   * throw InternalServerErrorException.databaseError(
   *   'Failed to execute query',
   *   { operation: 'INSERT', error: 'Duplicate key violation' }
   * );
   * ```
   */
  static databaseError<
    T extends Record<string, unknown> | undefined = { operation: string; error: string },
  >(message: string, details?: T, options?: ExceptionOptions): InternalServerErrorException<T> {
    return new InternalServerErrorException(ErrorCode.DATABASE_ERROR, message, details, options);
  }

  /**
   * Factory method for service unavailable.
   *
   * @example
   * ```typescript
   * throw InternalServerErrorException.serviceUnavailable(
   *   'Payment service is temporarily unavailable',
   *   { service: 'PaymentService' }
   * );
   * ```
   */
  static serviceUnavailable<T extends Record<string, unknown> | undefined = { service: string }>(
    message: string,
    details?: T,
    options?: ExceptionOptions,
  ): InternalServerErrorException<T> {
    return new InternalServerErrorException(
      ErrorCode.SERVICE_UNAVAILABLE,
      message,
      details,
      options,
    );
  }

  /**
   * Factory method for external service timeout.
   *
   * @example
   * ```typescript
   * throw InternalServerErrorException.externalServiceTimeout(
   *   'External API request timed out',
   *   { service: 'PaymentAPI', timeout: 30000 }
   * );
   * ```
   */
  static externalServiceTimeout<
    T extends Record<string, unknown> | undefined = { service: string; timeout: number },
  >(message: string, details?: T, options?: ExceptionOptions): InternalServerErrorException<T> {
    return new InternalServerErrorException(
      ErrorCode.EXTERNAL_SERVICE_TIMEOUT,
      message,
      details,
      options,
    );
  }
}

/**
 * HTTP-specific InternalServerErrorException (500).
 */
class HttpInternalServerErrorException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, statusCode: 500 });
  }
}

/**
 * RPC-specific InternalServerErrorException (gRPC INTERNAL).
 */
class RpcInternalServerErrorException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, grpcStatus: GrpcStatus.INTERNAL });
  }
}

/**
 * WebSocket-specific InternalServerErrorException (WS 1011 - Internal Error).
 */
class WsInternalServerErrorException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, wsCode: 1011 });
  }
}
