/**
 * Metadata for constructing WebSocket exceptions.
 */
export interface WsExceptionMetadata<TDetails = undefined> {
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
   * WebSocket status code (follows WebSocket close frame conventions).
   * Defaults to 1011 (Internal Error) if not provided.
   *
   * @see https://datatracker.ietf.org/doc/html/rfc6455#section-7.4.1
   */
  wsCode?: number;
}
