import { HttpAppException } from '../base/http-app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ContextType } from '../constants/context-type.enum';
import { ErrorCode } from '../constants/error-codes.constant';
import { GrpcStatus } from '../constants/grpc-status.constant';
import { ExceptionOptions } from '../interfaces/exception-options.interface';
import { ContextDetector } from '../utils/context-detector';

/**
 * Unified NotFoundException with automatic context detection.
 *
 * Automatically detects whether to throw HTTP 404, gRPC NOT_FOUND, or WebSocket 1008 based on execution context.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new NotFoundException(
 *   ErrorCode.RESOURCE_NOT_FOUND,
 *   'User not found',
 *   { userId: 123 }
 * );
 *
 * // Manual override (rare)
 * throw new NotFoundException(
 *   ErrorCode.RESOURCE_NOT_FOUND,
 *   'User not found',
 *   { userId: 123 },
 *   { context: ContextType.HTTP }
 * );
 * ```
 */
export class NotFoundException<TDetails extends Record<string, unknown> | undefined = undefined> {
  constructor(errorCode: string, message: string, details?: TDetails, options?: ExceptionOptions) {
    // Determine context: use override or auto-detect
    const context = options?.context ?? ContextDetector.detect();

    // Return appropriate exception based on context
    if (context === ContextType.RPC) {
      return new RpcNotFoundException(errorCode, message, details) as any;
    } else if (context === ContextType.WS) {
      return new WsNotFoundException(errorCode, message, details) as any;
    } else {
      return new HttpNotFoundException(errorCode, message, details) as any;
    }
  }

  /**
   * Factory method for resource not found errors.
   *
   * @example
   * ```typescript
   * throw NotFoundException.resourceNotFound(
   *   'User not found',
   *   { resourceType: 'User', resourceId: 123 }
   * );
   * ```
   */
  static resourceNotFound<
    T extends Record<string, unknown> | undefined = {
      resourceType: string;
      resourceId: string | number;
    },
  >(message: string, details?: T, options?: ExceptionOptions): NotFoundException<T> {
    return new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, message, details, options);
  }
}

/**
 * HTTP-specific NotFoundException (404).
 */
class HttpNotFoundException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({
      errorCode,
      message,
      details,
      statusCode: 404,
    });
  }
}

/**
 * RPC-specific NotFoundException (gRPC NOT_FOUND).
 */
class RpcNotFoundException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({
      errorCode,
      message,
      details,
      grpcStatus: GrpcStatus.NOT_FOUND,
    });
  }
}

/**
 * WebSocket-specific NotFoundException (WS 1008 - Policy Violation).
 */
class WsNotFoundException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, wsCode: 1008 });
  }
}
