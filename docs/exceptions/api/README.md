# API Reference

Complete API documentation for the NestJS Exception System.

## Quick Navigation

### Core Components

- **[Base Classes](./base-classes.md)** - Abstract base classes for exceptions
- **[HTTP Exceptions](./http-exceptions.md)** - HTTP-specific exception classes
- **[RPC Exceptions](./rpc-exceptions.md)** - RPC/gRPC exception classes
- **[WebSocket Exceptions](./ws-exceptions.md)** - WebSocket exception classes

### Type Definitions

- **[Interfaces](./interfaces.md)** - TypeScript interfaces
- **[Constants](./constants.md)** - Error codes, enums, and constants

### Utilities

- **[Context Detection](./context-detection.md)** - Context detection utilities
- **[Filters & Transformers](./filters.md)** - Exception filters and transformers

## Import Paths

All exports are available from the main index:

```typescript
import {
  // Base Classes
  AppException,
  HttpAppException,
  RpcAppException,
  WsAppException,

  // HTTP Exceptions
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,

  // Interfaces
  ErrorResponse,
  ExceptionMetadata,
  ExceptionOptions,
  RpcExceptionMetadata,
  WsExceptionMetadata,
  ValidationErrorDetails,
  AuthenticationErrorDetails,
  ResourceErrorDetails,
  ConflictErrorDetails,

  // Constants
  ErrorCode,
  ContextType,
  GrpcStatus,

  // Utils
  ContextDetector,
  ContextDetectionStrategy,
  ExecutionContextStrategy,
  AsyncStorageStrategy,
  StackTraceStrategy,

  // Filters
  GlobalExceptionFilter,
  ExceptionLogger,
  ExceptionTransformer,
} from './exceptions';
```

## Common Patterns

### Basic Exception Throwing

```typescript
import { NotFoundException, ErrorCode } from '@altbzh/nestjs-exceptions';

throw new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', {
  resourceType: 'User',
  resourceId: 123,
});
```

### Using Factory Methods

```typescript
import { BadRequestException } from '@altbzh/nestjs-exceptions';

throw BadRequestException.validationFailed('Invalid email format', {
  field: 'email',
  constraint: 'isEmail',
});
```

### Type-Safe Error Details

```typescript
interface CustomDetails {
  field: string;
  value: unknown;
}

throw new BadRequestException<CustomDetails>(ErrorCode.INVALID_FIELD_VALUE, 'Invalid value', {
  field: 'age',
  value: -5,
});
```

### Manual Context Override

```typescript
import { NotFoundException, ErrorCode, ContextType } from '@altbzh/nestjs-exceptions';

throw new NotFoundException(
  ErrorCode.RESOURCE_NOT_FOUND,
  'User not found',
  { userId: 123 },
  { context: ContextType.HTTP }, // Manual override
);
```

## Response Format

All exceptions produce standardized [`ErrorResponse`](./interfaces.md#errorresponse) objects:

```typescript
interface ErrorResponse<TDetails = Record<string, unknown>> {
  error: string; // Error code
  message: string; // Human-readable message
  details: TDetails; // Context-specific details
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

## HTTP Status Codes

| Exception Class                                                                     | HTTP Status | Description              |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------ |
| [`BadRequestException`](./http-exceptions.md#badrequestexception)                   | 400         | Invalid request data     |
| [`UnauthorizedException`](./http-exceptions.md#unauthorizedexception)               | 401         | Authentication required  |
| [`ForbiddenException`](./http-exceptions.md#forbiddenexception)                     | 403         | Insufficient permissions |
| [`NotFoundException`](./http-exceptions.md#notfoundexception)                       | 404         | Resource not found       |
| [`ConflictException`](./http-exceptions.md#conflictexception)                       | 409         | Resource conflict        |
| [`InternalServerErrorException`](./http-exceptions.md#internalservererrorexception) | 500         | Server error             |

## gRPC Status Codes

| Exception Class                                       | gRPC Status       | Code |
| ----------------------------------------------------- | ----------------- | ---- |
| [`BadRequestException`](./rpc-exceptions.md)          | INVALID_ARGUMENT  | 3    |
| [`UnauthorizedException`](./rpc-exceptions.md)        | UNAUTHENTICATED   | 16   |
| [`ForbiddenException`](./rpc-exceptions.md)           | PERMISSION_DENIED | 7    |
| [`NotFoundException`](./rpc-exceptions.md)            | NOT_FOUND         | 5    |
| [`ConflictException`](./rpc-exceptions.md)            | ALREADY_EXISTS    | 6    |
| [`InternalServerErrorException`](./rpc-exceptions.md) | INTERNAL          | 13   |

## WebSocket Close Codes

| Exception Class                                      | WS Code | Description      |
| ---------------------------------------------------- | ------- | ---------------- |
| Most exceptions                                      | 1008    | Policy Violation |
| [`InternalServerErrorException`](./ws-exceptions.md) | 1011    | Internal Error   |

## Error Codes

Complete list of predefined error codes:

### Authentication & Authorization

- `ACCOUNT_NOT_VERIFIED`
- `INVALID_CREDENTIALS`
- `INSUFFICIENT_PERMISSIONS`
- `INVALID_TOKEN`
- `TOKEN_EXPIRED`

### Resources

- `RESOURCE_NOT_FOUND`
- `RESOURCE_ALREADY_EXISTS`
- `RESOURCE_CANNOT_BE_DELETED`

### Validation

- `VALIDATION_FAILED`
- `MISSING_REQUIRED_FIELD`
- `INVALID_FIELD_VALUE`

### Conflicts

- `EMAIL_ALREADY_EXISTS`
- `USERNAME_ALREADY_EXISTS`
- `RESOURCE_CONFLICT`

### Server Errors

- `INTERNAL_SERVER_ERROR`
- `SERVICE_UNAVAILABLE`
- `DATABASE_ERROR`
- `EXTERNAL_SERVICE_TIMEOUT`

See [`ErrorCode`](./constants.md#errorcode) for complete documentation.

## Best Practices

### 1. Use Predefined Error Codes

```typescript
// ✅ Good
throw new UnauthorizedException(ErrorCode.TOKEN_EXPIRED, 'Session expired');

// ❌ Avoid
throw new UnauthorizedException(
  'token_expired', // String literal
  'Session expired',
);
```

### 2. Provide Context in Details

```typescript
// ✅ Good
throw NotFoundException.resourceNotFound('User not found', {
  resourceType: 'User',
  resourceId: 123,
  action: 'delete',
});

// ❌ Insufficient
throw new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'Not found');
```

### 3. Use Factory Methods

```typescript
// ✅ Good - Clear and concise
throw BadRequestException.validationFailed('Invalid email', { field: 'email' });

// ❌ Verbose
throw new BadRequestException(ErrorCode.VALIDATION_FAILED, 'Invalid email', { field: 'email' });
```

### 4. Type Your Details

```typescript
// ✅ Good - Type-safe
interface ValidationDetails {
  field: string;
  constraint: string;
}

throw new BadRequestException<ValidationDetails>(ErrorCode.VALIDATION_FAILED, 'Validation failed', {
  field: 'email',
  constraint: 'isEmail',
});
```

## TypeScript Support

### Full Type Inference

```typescript
// Details type is inferred
const exception = new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'Not found', {
  userId: 123,
  action: 'read',
});

// TypeScript knows details structure
const details = exception.details;
// details: { userId: number; action: string; }
```

### Generic Type Parameters

```typescript
// Explicit type parameter
class CustomException extends HttpAppException<CustomDetails> {
  constructor(details: CustomDetails) {
    super({
      errorCode: 'custom_error',
      message: 'Custom error',
      details,
      statusCode: 418,
    });
  }
}
```

## Next Steps

- **[Quick Start Guide](../guides/quick-start.md)** - Get started in 5 minutes
- **[Usage Examples](../guides/usage-examples.md)** - Common scenarios
- **[Architecture Overview](../architecture.md)** - System design
