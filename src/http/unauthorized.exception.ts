import { HttpAppException } from '../base/http-app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ContextType } from '../constants/context-type.enum';
import { ErrorCode } from '../constants/error-codes.constant';
import { GrpcStatus } from '../constants/grpc-status.constant';
import { ExceptionOptions } from '../interfaces/exception-options.interface';
import { ContextDetector } from '../utils/context-detector';

/**
 * Unified UnauthorizedException with automatic context detection.
 *
 * Automatically detects whether to throw HTTP 401, gRPC UNAUTHENTICATED, or WebSocket 1008.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new UnauthorizedException(
 *   ErrorCode.INVALID_CREDENTIALS,
 *   'Invalid credentials'
 * );
 *
 * // Using factory method
 * throw UnauthorizedException.invalidCredentials();
 * ```
 */
export class UnauthorizedException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> {
  constructor(errorCode: string, message: string, details?: TDetails, options?: ExceptionOptions) {
    const context = options?.context ?? ContextDetector.detect();

    if (context === ContextType.RPC) {
      return new RpcUnauthorizedException(errorCode, message, details) as any;
    } else if (context === ContextType.WS) {
      return new WsUnauthorizedException(errorCode, message, details) as any;
    } else {
      return new HttpUnauthorizedException(errorCode, message, details) as any;
    }
  }

  /**
   * Factory method for invalid credentials.
   *
   * @example
   * ```typescript
   * throw UnauthorizedException.invalidCredentials('Invalid username or password');
   * ```
   */
  static invalidCredentials(
    message: string = 'Invalid credentials',
    options?: ExceptionOptions,
  ): UnauthorizedException {
    return new UnauthorizedException(ErrorCode.INVALID_CREDENTIALS, message, undefined, options);
  }

  /**
   * Factory method for unverified account.
   *
   * @example
   * ```typescript
   * throw UnauthorizedException.accountNotVerified(
   *   'Account not verified',
   *   { email: 'user@example.com' }
   * );
   * ```
   */
  static accountNotVerified<T extends Record<string, unknown> | undefined = { email: string }>(
    message: string,
    details?: T,
    options?: ExceptionOptions,
  ): UnauthorizedException<T> {
    return new UnauthorizedException(ErrorCode.ACCOUNT_NOT_VERIFIED, message, details, options);
  }

  /**
   * Factory method for expired token.
   *
   * @example
   * ```typescript
   * throw UnauthorizedException.tokenExpired(
   *   'Token has expired',
   *   { expiredAt: '2024-01-01T00:00:00Z' }
   * );
   * ```
   */
  static tokenExpired<T extends Record<string, unknown> | undefined = { expiredAt: string }>(
    message: string,
    details?: T,
    options?: ExceptionOptions,
  ): UnauthorizedException<T> {
    return new UnauthorizedException(ErrorCode.TOKEN_EXPIRED, message, details, options);
  }

  /**
   * Factory method for invalid token.
   *
   * @example
   * ```typescript
   * throw UnauthorizedException.invalidToken('Token is invalid or malformed');
   * ```
   */
  static invalidToken(
    message: string = 'Invalid token',
    options?: ExceptionOptions,
  ): UnauthorizedException {
    return new UnauthorizedException(ErrorCode.INVALID_TOKEN, message, undefined, options);
  }
}

/**
 * HTTP-specific UnauthorizedException (401).
 */
class HttpUnauthorizedException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, statusCode: 401 });
  }
}

/**
 * RPC-specific UnauthorizedException (gRPC UNAUTHENTICATED).
 */
class RpcUnauthorizedException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, grpcStatus: GrpcStatus.UNAUTHENTICATED });
  }
}

/**
 * WebSocket-specific UnauthorizedException (WS 1008 - Policy Violation).
 */
class WsUnauthorizedException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, wsCode: 1008 });
  }
}
