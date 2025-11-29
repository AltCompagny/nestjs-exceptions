import { RpcException } from '@nestjs/microservices';
import { ErrorResponse } from '../interfaces/error-response.interface';
import { RpcExceptionMetadata } from '../interfaces/rpc-exception-metadata.interface';

/**
 * Base RPC exception class for microservices and gRPC.
 *
 * Parallel to HttpAppException but for RPC-based communication.
 * Extends NestJS's RpcException for seamless integration.
 *
 * @template TDetails - Type of additional error details
 */
export abstract class RpcAppException<
  TDetails extends Record<string, unknown> | undefined = undefined,
> extends RpcException {
  public readonly errorCode: string;
  public readonly message: string;
  public readonly details: TDetails;
  public readonly timestamp: Date;
  private readonly grpcStatus: number;

  protected constructor(metadata: RpcExceptionMetadata<TDetails>) {
    const errorPayload = {
      code: metadata.errorCode,
      message: metadata.message,
      details: metadata.details,
      timestamp: new Date().toISOString(),
      grpcStatus: metadata.grpcStatus ?? 2, // UNKNOWN by default
    };

    super(errorPayload);

    this.errorCode = metadata.errorCode;
    this.message = metadata.message;
    this.details = metadata.details as TDetails;
    this.timestamp = new Date();
    this.grpcStatus = metadata.grpcStatus ?? 2;

    Object.setPrototypeOf(this, new.target.prototype);
  }

  /**
   * Gets the gRPC status code for this exception.
   *
   * @returns The gRPC status code
   */
  public getGrpcStatus(): number {
    return this.grpcStatus;
  }

  /**
   * Converts the exception to a JSON-serializable error response format.
   *
   * @returns A standardized error response object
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
