import { HttpAppException } from '../base/http-app.exception';
import { RpcAppException } from '../base/rpc-app.exception';
import { WsAppException } from '../base/ws-app.exception';
import { ContextType } from '../constants/context-type.enum';
import { ErrorCode } from '../constants/error-codes.constant';
import { GrpcStatus } from '../constants/grpc-status.constant';
import { ExceptionOptions } from '../interfaces/exception-options.interface';
import { ContextDetector } from '../utils/context-detector';

/**
 * Unified BadRequestException with automatic context detection.
 *
 * Automatically detects whether to throw HTTP 400, gRPC INVALID_ARGUMENT, or WebSocket 1008.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new BadRequestException(
 *   ErrorCode.VALIDATION_FAILED,
 *   'Validation failed',
 *   { field: 'email', constraint: 'isEmail' }
 * );
 *
 * // Using factory method
 * throw BadRequestException.validationFailed(
 *   'Email format is invalid',
 *   { field: 'email', constraint: 'isEmail' }
 * );
 * ```
 */
export class BadRequestException<TDetails extends Record<string, unknown> | undefined = undefined> {
  constructor(errorCode: string, message: string, details?: TDetails, options?: ExceptionOptions) {
    const context = options?.context ?? ContextDetector.detect();

    if (context === ContextType.RPC) {
      return new RpcBadRequestException(errorCode, message, details) as any;
    } else if (context === ContextType.WS) {
      return new WsBadRequestException(errorCode, message, details) as any;
    } else {
      return new HttpBadRequestException(errorCode, message, details) as any;
    }
  }

  /**
   * Factory method for validation failures.
   *
   * @example
   * ```typescript
   * throw BadRequestException.validationFailed(
   *   'Email format is invalid',
   *   { field: 'email', constraint: 'isEmail' }
   * );
   * ```
   */
  static validationFailed<
    T extends Record<string, unknown> | undefined = { field: string; constraint: string },
  >(message: string, details?: T, options?: ExceptionOptions): BadRequestException<T> {
    return new BadRequestException(ErrorCode.VALIDATION_FAILED, message, details, options);
  }

  /**
   * Factory method for missing required fields.
   *
   * @example
   * ```typescript
   * throw BadRequestException.missingRequiredField(
   *   'Email is required',
   *   { field: 'email' }
   * );
   * ```
   */
  static missingRequiredField<T extends Record<string, unknown> | undefined = { field: string }>(
    message: string,
    details?: T,
    options?: ExceptionOptions,
  ): BadRequestException<T> {
    return new BadRequestException(ErrorCode.MISSING_REQUIRED_FIELD, message, details, options);
  }

  /**
   * Factory method for invalid field values.
   *
   * @example
   * ```typescript
   * throw BadRequestException.invalidFieldValue(
   *   'Age must be a positive number',
   *   { field: 'age', value: -5 }
   * );
   * ```
   */
  static invalidFieldValue<
    T extends Record<string, unknown> | undefined = { field: string; value: unknown },
  >(message: string, details?: T, options?: ExceptionOptions): BadRequestException<T> {
    return new BadRequestException(ErrorCode.INVALID_FIELD_VALUE, message, details, options);
  }
}

/**
 * HTTP-specific BadRequestException (400).
 */
class HttpBadRequestException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends HttpAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, statusCode: 400 });
  }
}

/**
 * RPC-specific BadRequestException (gRPC INVALID_ARGUMENT).
 */
class RpcBadRequestException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, grpcStatus: GrpcStatus.INVALID_ARGUMENT });
  }
}

/**
 * WebSocket-specific BadRequestException (WS 1008 - Policy Violation).
 */
class WsBadRequestException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsAppException<TDetails> {
  constructor(errorCode: string, message: string, details?: TDetails) {
    super({ errorCode, message, details, wsCode: 1008 });
  }
}
