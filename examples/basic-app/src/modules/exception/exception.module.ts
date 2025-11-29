import { Global, Module } from '@nestjs/common';
import { ExceptionLogger } from '../../exceptions/filters/exception-logger.service';
import { ExceptionTransformer } from '../../exceptions/filters/exception-transformer';
import { GlobalExceptionFilter } from '../../exceptions/filters/global-exception.filter';

/**
 * Global module for exception handling configuration and providers.
 *
 * This module encapsulates all exception handling components and makes them
 * available throughout the application. By marking it as @Global(), all
 * registered providers can be injected anywhere without explicitly importing
 * this module in other feature modules.
 *
 * The module provides:
 * - ExceptionTransformer: Service for transforming exceptions to error responses
 * - ExceptionLogger: Service for structured exception logging
 * - GlobalExceptionFilter: Global filter for catching and handling all exceptions
 *
 * This module should be imported once in the root AppModule to enable
 * centralized exception handling across the entire application.
 *
 * @module ExceptionModule
 * @global
 *
 * @example
 * ```typescript
 * // In app.module.ts
 * @Module({
 *   imports: [
 *     ExceptionModule,
 *     // other modules...
 *   ],
 * })
 * export class AppModule {}
 * ```
 *
 * @example
 * ```typescript
 * // Using the filter in main.ts
 * const app = await NestFactory.create(AppModule);
 * app.useGlobalFilters(app.get(GlobalExceptionFilter));
 * await app.listen(3000);
 * ```
 *
 * @example
 * ```typescript
 * // Providers can be injected anywhere due to @Global()
 * @Injectable()
 * export class SomeService {
 *   constructor(
 *     private readonly exceptionLogger: ExceptionLogger,
 *   ) {}
 * }
 * ```
 */
@Global()
@Module({
    providers: [
        ExceptionTransformer,
        ExceptionLogger,
        GlobalExceptionFilter,
    ],
    exports: [
        ExceptionTransformer,
        ExceptionLogger,
        GlobalExceptionFilter,
    ],
})
export class ExceptionModule { }