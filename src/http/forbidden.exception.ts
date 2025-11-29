import { HttpAppException } from '../base/http-app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ContextType } from '../constants/context-type.enum';
import { ErrorCode } from '../constants/error-codes.constant';
import { GrpcStatus } from '../constants/grpc-status.constant';
import { ExceptionOptions } from '../interfaces/exception-options.interface';
import { ContextDetector } from '../utils/context-detector';

/**
 * Unified ForbiddenException with automatic context detection.
 *
 * Automatically detects whether to throw HTTP 403, gRPC PERMISSION_DENIED, or WebSocket 1008.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new ForbiddenException(
 *   ErrorCode.INSUFFICIENT_PERMISSIONS,
 *   'Access denied',
 *   { action: 'delete', resource: 'user' }
 * );
 *
 * // Using factory method
 * throw ForbiddenException.insufficientPermissions(
 *   'Cannot delete user',
 *   { action: 'delete', resource: 'user' }
 * );
 * ```
 */
export class ForbiddenException<TDetails extends Record<string, unknown> | undefined = undefined> {
  constructor(errorCode: string, message: string, details?: TDetails, options?: ExceptionOptions) {
    const context = options?.context ?? ContextDetector.detect();

    if (context === ContextType.RPC) {
      return new RpcForbiddenException(errorCode, message, details) as any;
    } else if (context === ContextType.WS) {
      return new WsForbiddenException(errorCode, message, details) as any;
    } else {
      return new HttpForbiddenException(errorCode, message, details) as any;
    }
  }

  /**
   * Factory method for insufficient permissions.
   *
   * @example
   * ```typescript
   * throw ForbiddenException.insufficientPermissions(
   *   'User lacks required permissions',
   *   { action: 'delete', resource: 'post' }
   * );
   * ```
   */
  static insufficientPermissions<
    T extends Record<string, unknown> | undefined = { action: string; resource: string },
  >(message: string, details?: T, options?: ExceptionOptions): ForbiddenException<T> {
    return new ForbiddenException(ErrorCode.INSUFFICIENT_PERMISSIONS, message, details, options);
  }
}

/**
 * HTTP-specific ForbiddenException (403).
 */
class HttpForbiddenException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, statusCode: 403 });
  }
}

/**
 * RPC-specific ForbiddenException (gRPC PERMISSION_DENIED).
 */
class RpcForbiddenException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, grpcStatus: GrpcStatus.PERMISSION_DENIED });
  }
}

/**
 * WebSocket-specific ForbiddenException (WS 1008 - Policy Violation).
 */
class WsForbiddenException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, wsCode: 1008 });
  }
}
