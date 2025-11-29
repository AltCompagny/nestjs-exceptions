# NestJS Exception System

A comprehensive, production-ready exception handling system for NestJS applications with automatic context detection for HTTP, RPC, and WebSocket environments.

## 📚 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
- [Documentation](#documentation)
- [Architecture](#architecture)
- [Installation](#installation)

## Overview

This exception system provides a unified approach to error handling across different execution contexts (HTTP, RPC, WebSocket) with automatic context detection, structured logging, and standardized error responses.

### Key Features

✨ **Automatic Context Detection**

- Intelligently detects HTTP, RPC, or WebSocket execution context
- No manual configuration required in most cases
- Fallback strategies for complex scenarios

🎯 **Type-Safe Exceptions**

- Fully typed with TypeScript generics
- Strongly-typed error details
- IntelliSense support throughout

🔄 **Unified Exception Classes**

- Single exception class works across all contexts
- Automatic transformation based on detected context
- Consistent API across HTTP, RPC, and WebSocket

📝 **Structured Logging**

- Rich request context in logs
- Appropriate log levels (error/warn) based on severity
- Structured JSON output for log aggregation systems

🛡️ **Production-Ready**

- Environment-aware error details (dev vs prod)
- Security-conscious (no stack traces in production)
- Performance-optimized with WeakMap caching

🎨 **Developer Experience**

- Factory methods for common errors
- Descriptive error codes
- Comprehensive documentation

## Quick Start

### Basic Usage

```typescript
import { BadRequestException, ErrorCode } from '@altbzh/nestjs-exceptions';

// Automatic context detection
throw new BadRequestException(ErrorCode.VALIDATION_FAILED, 'Email format is invalid', {
  field: 'email',
  constraint: 'isEmail',
});
```

### Using Factory Methods

```typescript
// Validation errors
throw BadRequestException.validationFailed('Email format is invalid', {
  field: 'email',
  constraint: 'isEmail',
});

// Authentication errors
throw UnauthorizedException.invalidCredentials();

// Resource errors
throw NotFoundException.resourceNotFound('User not found', {
  resourceType: 'User',
  resourceId: 123,
});
```

### Global Filter Setup

```typescript
// main.ts
import { NestFactory } from '@nestjs/core';
import { GlobalExceptionFilter } from '@altbzh/nestjs-exceptions';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Register global exception filter
  app.useGlobalFilters(app.get(GlobalExceptionFilter));

  await app.listen(3000);
}
```

## Documentation

### Guides

- **[Quick Start Guide](./guides/quick-start.md)** - Get started in 5 minutes
- **[Usage Examples](./guides/usage-examples.md)** - Common scenarios and patterns
- **[Context Detection](./guides/context-detection.md)** - Understanding automatic context detection
- **[Custom Exceptions](./guides/custom-exceptions.md)** - Creating your own exception classes

### API Reference

- **[Base Classes](./api/base-classes.md)** - Core exception classes
- **[HTTP Exceptions](./api/http-exceptions.md)** - HTTP-specific exceptions
- **[Interfaces](./api/interfaces.md)** - TypeScript interfaces
- **[Constants](./api/constants.md)** - Error codes and enums
- **[Utils](./api/utils.md)** - Context detection utilities
- **[Filters](./api/filters.md)** - Exception filters and transformers

### Architecture

- **[Architecture Overview](./architecture.md)** - System design and patterns

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Application Layer                        │
│  Controllers, Services, Guards, Interceptors                 │
└────────────────┬────────────────────────────────────────────┘
                 │ throw Exception
                 ▼
┌─────────────────────────────────────────────────────────────┐
│                   Unified Exception Layer                    │
│  BadRequestException, NotFoundException, etc.                │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Automatic Context Detection                   │   │
│  │  ContextDetector.detect() → HTTP/RPC/WS              │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────┬────────────────────────────────────────────┘
                 │
        ┌────────┴────────┬────────────┐
        ▼                 ▼            ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ HTTP Context │  │ RPC Context  │  │  WS Context  │
│              │  │              │  │              │
│ HTTP 400     │  │ gRPC INVALID │  │  WS 1008     │
│ HTTP 401     │  │ gRPC AUTH    │  │  WS 1008     │
│ HTTP 404     │  │ gRPC NOT_FOUND│  │  WS 1008     │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                 │
       └─────────────────┴─────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              GlobalExceptionFilter                           │
│  ┌────────────────────────────────────────────────────┐     │
│  │  1. Log exception with context                     │     │
│  │  2. Transform to ErrorResponse                     │     │
│  │  3. Send formatted response                        │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

## Installation

This library is part of the project and doesn't require separate installation. Simply import from the exceptions module:

```typescript
import {
  BadRequestException,
  NotFoundException,
  ErrorCode,
  GlobalExceptionFilter,
} from '@altbzh/nestjs-exceptions';
```

## Error Response Format

All exceptions produce a standardized error response:

```typescript
{
  error: string; // Error code (e.g., 'validation_failed')
  message: string; // Human-readable message
  details: object; // Context-specific details (optional)
  timestamp: string; // ISO 8601 timestamp
}
```

### Example Response

```json
{
  "error": "validation_failed",
  "message": "Email format is invalid",
  "details": {
    "field": "email",
    "constraint": "isEmail",
    "value": "not-an-email"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Context Support Matrix

| Exception Class              | HTTP Status | gRPC Status           | WebSocket Code |
| ---------------------------- | ----------- | --------------------- | -------------- |
| BadRequestException          | 400         | INVALID_ARGUMENT (3)  | 1008           |
| UnauthorizedException        | 401         | UNAUTHENTICATED (16)  | 1008           |
| ForbiddenException           | 403         | PERMISSION_DENIED (7) | 1008           |
| NotFoundException            | 404         | NOT_FOUND (5)         | 1008           |
| ConflictException            | 409         | ALREADY_EXISTS (6)    | 1008           |
| InternalServerErrorException | 500         | INTERNAL (13)         | 1011           |

## Best Practices

### 1. Use Factory Methods

```typescript
// ✅ Good - Clear and concise
throw BadRequestException.validationFailed('Invalid email', { field: 'email' });

// ❌ Avoid - More verbose
throw new BadRequestException(ErrorCode.VALIDATION_FAILED, 'Invalid email', { field: 'email' });
```

### 2. Provide Context in Details

```typescript
// ✅ Good - Includes context
throw NotFoundException.resourceNotFound('User not found', {
  resourceType: 'User',
  resourceId: 123,
  action: 'delete',
});
```

### 3. Use Predefined Error Codes

```typescript
// ✅ Good - Uses ErrorCode enum
throw new UnauthorizedException(ErrorCode.TOKEN_EXPIRED, 'Your session has expired');
```

### 4. Type Your Details

```typescript
// ✅ Good - Strongly typed details
interface ValidationDetails {
  field: string;
  constraint: string;
  value: unknown;
}

throw new BadRequestException<ValidationDetails>(ErrorCode.VALIDATION_FAILED, 'Validation failed', {
  field: 'email',
  constraint: 'isEmail',
  value: 'invalid',
});
```

## Contributing

When adding new exceptions or features:

1. Extend base classes ([`HttpAppException`](./api/base-classes.md#httpappexception), [`RpcAppException`](./api/base-classes.md#rpcappexception), [`WsAppException`](./api/base-classes.md#wsappexception))
2. Add error codes to [`ErrorCode`](./api/constants.md#errorcode) enum
3. Implement automatic context detection
4. Add factory methods for common scenarios
5. Update documentation with examples

## License

This is part of the main project. See the project's root LICENSE file for details.

## Support

For issues, questions, or contributions, please refer to the main project repository.
