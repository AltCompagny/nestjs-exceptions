import { WsException } from '@nestjs/websockets';
import { ErrorResponse } from '../interfaces/error-response.interface';
import { WsExceptionMetadata } from '../interfaces/ws-exception-metadata.interface';

/**
 * Base WebSocket exception class for real-time communication.
 *
 * Parallel to HttpAppException and RpcAppException but for WebSocket-based communication.
 * Extends NestJS's WsException for seamless integration with WebSocket gateways.
 *
 * @template TDetails - Type of additional error details
 *
 * @example
 * ```typescript
 * // Define a concrete WebSocket exception
 * class InvalidSubscriptionException extends WsAppException<{ topicId: string }> {
 *   constructor(topicId: string) {
 *     super({
 *       errorCode: 'invalid_subscription',
 *       message: 'Cannot subscribe to the specified topic',
 *       details: { topicId },
 *       wsCode: 1008 // Policy Violation
 *     });
 *   }
 * }
 *
 * // Use the exception in a WebSocket gateway
 * throw new InvalidSubscriptionException('non-existent-topic');
 * ```
 */
export abstract class WsAppException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends WsException {
  public readonly errorCode: string;
  public readonly message: string;
  public readonly details: TDetails;
  public readonly timestamp: Date;
  private readonly wsCode: number;

  protected constructor(metadata: WsExceptionMetadata<TDetails>) {
    const errorPayload = {
      code: metadata.errorCode,
      message: metadata.message,
      details: metadata.details,
      timestamp: new Date().toISOString(),
      wsCode: metadata.wsCode ?? 1011, // Internal Error by default
    };

    super(errorPayload);

    this.errorCode = metadata.errorCode;
    this.message = metadata.message;
    this.details = metadata.details as TDetails;
    this.timestamp = new Date();
    this.wsCode = metadata.wsCode ?? 1011;

    Object.setPrototypeOf(this, new.target.prototype);
  }

  /**
   * Gets the WebSocket status code for this exception.
   *
   * @returns The WebSocket close frame status code
   *
   * @example
   * ```typescript
   * const exception = new InvalidSubscriptionException('topic-123');
   * const wsCode = exception.getWsCode(); // 1008 (Policy Violation)
   * ```
   */
  public getWsCode(): number {
    return this.wsCode;
  }

  /**
   * Converts the exception to a JSON-serializable error response format.
   *
   * @returns A standardized error response object
   *
   * @example
   * ```typescript
   * const exception = new InvalidSubscriptionException('topic-123');
   * const errorResponse = exception.toJSON();
   * // {
   * //   error: 'invalid_subscription',
   * //   message: 'Cannot subscribe to the specified topic',
   * //   details: { topicId: 'topic-123' },
   * //   timestamp: '2024-01-15T10:30:00.000Z'
   * // }
   * ```
   */
  public toJSON(): ErrorResponse<TDetails> {
    return {
      error: this.errorCode,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp.toISOString(),
    };
  }
}
