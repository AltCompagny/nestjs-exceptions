import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './exceptions/filters/global-exception.filter';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // Set global prefix for all routes
    app.setGlobalPrefix('api');

    // Register global exception filter
    // This enables centralized exception handling throughout the application
    app.useGlobalFilters(app.get(GlobalExceptionFilter));

    // Enable CORS if needed
    app.enableCors();

    const port = process.env.PORT || 3000;
    await app.listen(port);

    console.log(`Application is running on: http://localhost:${port}/api`);
}
bootstrap();