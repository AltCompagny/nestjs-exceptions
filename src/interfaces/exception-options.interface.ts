import { ContextType } from '../constants/context-type.enum';

/**
 * Options for exception creation.
 */
export interface ExceptionOptions {
  /**
   * Override the automatically detected context.
   *
   * @default Auto-detected via ContextDetector
   *
   * @example
   * ```typescript
   * throw new NotFoundException(
   *   ErrorCode.RESOURCE_NOT_FOUND,
   *   'User not found',
   *   { userId: 123 },
   *   { context: ContextType.HTTP }
   * );
   * ```
   */
  context?: ContextType;
}
