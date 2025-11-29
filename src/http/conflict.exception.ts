import { HttpAppException } from '../base/http-app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ContextType } from '../constants/context-type.enum';
import { ErrorCode } from '../constants/error-codes.constant';
import { GrpcStatus } from '../constants/grpc-status.constant';
import { ExceptionOptions } from '../interfaces/exception-options.interface';
import { ContextDetector } from '../utils/context-detector';

/**
 * Unified ConflictException with automatic context detection.
 *
 * Automatically detects whether to throw HTTP 409, gRPC ALREADY_EXISTS, or WebSocket 1008.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new ConflictException(
 *   ErrorCode.EMAIL_ALREADY_EXISTS,
 *   'Email already registered',
 *   { email: 'user@example.com' }
 * );
 *
 * // Using factory method
 * throw ConflictException.emailAlreadyExists(
 *   'Email already in use',
 *   { email: 'user@example.com' }
 * );
 * ```
 */
export class ConflictException<TDetails extends Record<string, unknown> | undefined = undefined> {
  constructor(errorCode: string, message: string, details?: TDetails, options?: ExceptionOptions) {
    const context = options?.context ?? ContextDetector.detect();

    if (context === ContextType.RPC) {
      return new RpcConflictException(errorCode, message, details) as any;
    } else if (context === ContextType.WS) {
      return new WsConflictException(errorCode, message, details) as any;
    } else {
      return new HttpConflictException(errorCode, message, details) as any;
    }
  }

  /**
   * Factory method for duplicate email.
   *
   * @example
   * ```typescript
   * throw ConflictException.emailAlreadyExists(
   *   'Email is already registered',
   *   { email: 'user@example.com' }
   * );
   * ```
   */
  static emailAlreadyExists<T extends Record<string, unknown> | undefined = { email: string }>(
    message: string,
    details?: T,
    options?: ExceptionOptions,
  ): ConflictException<T> {
    return new ConflictException(ErrorCode.EMAIL_ALREADY_EXISTS, message, details, options);
  }

  /**
   * Factory method for duplicate username.
   *
   * @example
   * ```typescript
   * throw ConflictException.usernameAlreadyExists(
   *   'Username is already taken',
   *   { username: 'john_doe' }
   * );
   * ```
   */
  static usernameAlreadyExists<
    T extends Record<string, unknown> | undefined = { username: string },
  >(message: string, details?: T, options?: ExceptionOptions): ConflictException<T> {
    return new ConflictException(ErrorCode.USERNAME_ALREADY_EXISTS, message, details, options);
  }

  /**
   * Factory method for resource that cannot be deleted.
   *
   * @example
   * ```typescript
   * throw ConflictException.resourceCannotBeDeleted(
   *   'User has active subscriptions',
   *   { resourceType: 'User', reason: 'Active subscriptions exist' }
   * );
   * ```
   */
  static resourceCannotBeDeleted<
    T extends Record<string, unknown> | undefined = { resourceType: string; reason: string },
  >(message: string, details?: T, options?: ExceptionOptions): ConflictException<T> {
    return new ConflictException(ErrorCode.RESOURCE_CANNOT_BE_DELETED, message, details, options);
  }
}

/**
 * HTTP-specific ConflictException (409).
 */
class HttpConflictException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, statusCode: 409 });
  }
}

/**
 * RPC-specific ConflictException (gRPC ALREADY_EXISTS).
 */
class RpcConflictException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, grpcStatus: GrpcStatus.ALREADY_EXISTS });
  }
}

/**
 * WebSocket-specific ConflictException (WS 1008 - Policy Violation).
 */
class WsConflictException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, wsCode: 1008 });
  }
}
