import { Module } from '@nestjs/common';
import { ExceptionModule } from './modules/exception/exception.module';


/**
 * Root application module.
 *
 * This module imports:
 * - ExceptionModule: Global exception handling
 * - UserModule: Example user management with exception demonstrations
 * - ProductModule: Example product management with exception demonstrations
 */
@Module({
    imports: [
        ExceptionModule
    ],
    controllers: [],
    providers: [],
})
export class AppModule { }