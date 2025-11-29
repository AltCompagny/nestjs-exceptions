/**
 * Context types for exception handling.
 * Used to determine whether to throw HTTP, RPC, or WebSocket exceptions.
 */
export enum ContextType {
  /**
   * HTTP/REST API context (default).
   */
  HTTP = 'http',

  /**
   * RPC/gRPC microservice context.
   */
  RPC = 'rpc',

  /**
   * WebSocket real-time communication context.
   */
  WS = 'ws',
}
