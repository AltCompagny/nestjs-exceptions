import { GrpcStatus } from '../constants/grpc-status.constant';

/**
 * Metadata for constructing RPC exceptions.
 */
export interface RpcExceptionMetadata<TDetails = undefined> {
  /**
   * Unique error code identifier.
   */
  errorCode: string;

  /**
   * Human-readable error message.
   */
  message: string;

  /**
   * Additional context-specific details.
   */
  details?: TDetails;

  /**
   * gRPC status code (follows gRPC conventions).
   * Defaults to UNKNOWN (2) if not provided.
   *
   * @see https://grpc.github.io/grpc/core/md_doc_statuscodes.html
   */
  grpcStatus?: GrpcStatus;
}
