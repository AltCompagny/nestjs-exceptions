/**
 * gRPC status codes following official gRPC specification.
 *
 * @see https://grpc.github.io/grpc/core/md_doc_statuscodes.html
 */
export enum GrpcStatus {
  /**
   * Not an error; returned on success.
   */
  OK = 0,

  /**
   * The operation was cancelled, typically by the caller.
   */
  CANCELLED = 1,

  /**
   * Unknown error.
   */
  UNKNOWN = 2,

  /**
   * The client specified an invalid argument.
   */
  INVALID_ARGUMENT = 3,

  /**
   * The deadline expired before the operation could complete.
   */
  DEADLINE_EXCEEDED = 4,

  /**
   * Some requested entity was not found.
   */
  NOT_FOUND = 5,

  /**
   * The entity that a client attempted to create already exists.
   */
  ALREADY_EXISTS = 6,

  /**
   * The caller does not have permission to execute the specified operation.
   */
  PERMISSION_DENIED = 7,

  /**
   * Some resource has been exhausted.
   */
  RESOURCE_EXHAUSTED = 8,

  /**
   * The operation was rejected because the system is not in a state required.
   */
  FAILED_PRECONDITION = 9,

  /**
   * The operation was aborted, typically due to a concurrency issue.
   */
  ABORTED = 10,

  /**
   * The operation was attempted past the valid range.
   */
  OUT_OF_RANGE = 11,

  /**
   * The operation is not implemented or is not supported/enabled.
   */
  UNIMPLEMENTED = 12,

  /**
   * Internal errors.
   */
  INTERNAL = 13,

  /**
   * The service is currently unavailable.
   */
  UNAVAILABLE = 14,

  /**
   * Unrecoverable data loss or corruption.
   */
  DATA_LOSS = 15,

  /**
   * The request does not have valid authentication credentials.
   */
  UNAUTHENTICATED = 16,
}
