/**
 * Unified exceptions with automatic context detection.
 *
 * These exceptions automatically detect whether they're being thrown in an HTTP or RPC context
 * and instantiate the appropriate exception type (HttpAppException or RpcAppException).
 *
 * @module unified
 *
 * @example
 * ```typescript
 * // Auto-detection (recommended)
 * throw new NotFoundException(
 *   ErrorCode.RESOURCE_NOT_FOUND,
 *   'User not found',
 *   { userId: 123 }
 * );
 *
 * // Using factory methods
 * throw NotFoundException.resourceNotFound('User not found', { userId: 123 });
 * throw UnauthorizedException.invalidCredentials();
 * throw BadRequestException.validationFailed('Invalid email', { field: 'email' });
 *
 * // Manual context override (rare)
 * throw new NotFoundException(
 *   ErrorCode.RESOURCE_NOT_FOUND,
 *   'User not found',
 *   { userId: 123 },
 *   { context: ContextType.HTTP }
 * );
 * ```
 */

export * from './bad-request.exception';
export * from './conflict.exception';
export * from './forbidden.exception';
export * from './internal-server-error.exception';
export * from './not-found.exception';
export * from './unauthorized.exception';
