# Architecture Overview

This document provides a comprehensive overview of the exception system's architecture, design patterns, and implementation details.

## Table of Contents

- [Design Principles](#design-principles)
- [System Architecture](#system-architecture)
- [Class Hierarchy](#class-hierarchy)
- [Context Detection System](#context-detection-system)
- [Exception Flow](#exception-flow)
- [Component Interactions](#component-interactions)
- [Performance Considerations](#performance-considerations)

## Design Principles

### 1. Single Responsibility Principle (SRP)

Each class has a clear, focused responsibility:

- **Base Classes**: Define exception structure and common behavior
- **HTTP Exceptions**: Handle HTTP-specific error responses
- **Context Detector**: Determine execution context
- **Exception Filter**: Catch and format exceptions
- **Exception Logger**: Log exceptions with context
- **Exception Transformer**: Transform exceptions to standard format

### 2. Open/Closed Principle (OCP)

The system is:

- **Open for extension**: Easy to add new exception types
- **Closed for modification**: Core behavior remains stable

```typescript
// ✅ Extend without modifying core
class CustomException extends HttpAppException<CustomDetails> {
  constructor(details: CustomDetails) {
    super({
      errorCode: 'custom_error',
      message: 'Custom error occurred',
      details,
      statusCode: 418, // I'm a teapot
    });
  }
}
```

### 3. Dependency Injection

All components use constructor injection:

```typescript
@Injectable()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly transformer: ExceptionTransformer,
    private readonly logger: ExceptionLogger,
  ) {}
}
```

### 4. Type Safety

Full TypeScript support with generics:

```typescript
// Strongly typed error details
interface UserErrorDetails {
  userId: number;
  action: string;
}

throw new NotFoundException<UserErrorDetails>(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', {
  userId: 123,
  action: 'delete',
});
```

## System Architecture

```
┌────────────────────────────────────────────────────────────┐
│                    Application Layer                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Controllers  │  │   Services   │  │    Guards    │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          └──────────────────┴──────────────────┘
                             │ throw exception
                             ▼
┌────────────────────────────────────────────────────────────┐
│              Unified Exception Layer                        │
│  ┌──────────────────────────────────────────────────┐      │
│  │         Exception Classes                         │      │
│  │  BadRequestException, NotFoundException, etc.     │      │
│  │                                                    │      │
│  │  Constructor receives:                            │      │
│  │  - errorCode: string                              │      │
│  │  - message: string                                │      │
│  │  - details?: TDetails                             │      │
│  │  - options?: ExceptionOptions                     │      │
│  └────────────────┬─────────────────────────────────┘      │
│                   │                                         │
│                   ▼                                         │
│  ┌──────────────────────────────────────────────────┐      │
│  │         Context Detection                         │      │
│  │  ContextDetector.detect()                         │      │
│  │                                                    │      │
│  │  Strategy Pattern:                                │      │
│  │  1. ExecutionContextStrategy (Priority: 100)     │      │
│  │  2. AsyncStorageStrategy (Priority: 50)          │      │
│  │  3. StackTraceStrategy (Priority: 10)            │      │
│  │                                                    │      │
│  │  Returns: ContextType.HTTP | RPC | WS            │      │
│  └────────────────┬─────────────────────────────────┘      │
│                   │                                         │
│                   ▼                                         │
│  ┌──────────────────────────────────────────────────┐      │
│  │    Context-Specific Exception Creation           │      │
│  │                                                    │      │
│  │  ┌────────────┐  ┌────────────┐  ┌───────────┐  │      │
│  │  │    HTTP    │  │    RPC     │  │    WS     │  │      │
│  │  │            │  │            │  │           │  │      │
│  │  │ Extends    │  │ Extends    │  │ Extends   │  │      │
│  │  │ HttpApp    │  │ RpcApp     │  │ WsApp     │  │      │
│  │  │ Exception  │  │ Exception  │  │ Exception │  │      │
│  │  └────────────┘  └────────────┘  └───────────┘  │      │
│  └──────────────────────────────────────────────────┘      │
└────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌────────────────────────────────────────────────────────────┐
│              GlobalExceptionFilter                          │
│  ┌──────────────────────────────────────────────────┐      │
│  │  catch(exception, host)                           │      │
│  │                                                    │      │
│  │  1. Detect context type from host                │      │
│  │     - host.getType() → 'http' | 'rpc' | 'ws'     │      │
│  │                                                    │      │
│  │  2. Route to appropriate handler:                │      │
│  │     - handleHttpException()                       │      │
│  │     - handleRpcException()                        │      │
│  │     - handleWsException()                         │      │
│  └────────────┬───────────────────────────────────────      │
│               │                                             │
│               ▼                                             │
│  ┌──────────────────────────────────────────────────┐      │
│  │     Exception Processing Pipeline                 │      │
│  │                                                    │      │
│  │  Step 1: Log Exception                           │      │
│  │  ┌────────────────────────────────────────┐      │      │
│  │  │ ExceptionLogger.logException()         │      │      │
│  │  │ - Extract request context              │      │      │
│  │  │ - Format log message                   │      │      │
│  │  │ - Determine log level (error/warn)     │      │      │
│  │  │ - Log with structured context          │      │      │
│  │  └────────────────────────────────────────┘      │      │
│  │                                                    │      │
│  │  Step 2: Transform Exception                     │      │
│  │  ┌────────────────────────────────────────┐      │      │
│  │  │ ExceptionTransformer.transform()       │      │      │
│  │  │ - Transform to ErrorResponse format    │      │      │
│  │  │ - Extract error code and message       │      │      │
│  │  │ - Include/exclude details (dev/prod)   │      │      │
│  │  │ - Add ISO 8601 timestamp               │      │      │
│  │  └────────────────────────────────────────┘      │      │
│  │                                                    │      │
│  │  Step 3: Send Response                           │      │
│  │  ┌────────────────────────────────────────┐      │      │
│  │  │ HTTP: response.status().json()         │      │      │
│  │  │ RPC: throw new RpcException()          │      │      │
│  │  │ WS: throw new WsException()            │      │      │
│  │  └────────────────────────────────────────┘      │      │
│  └──────────────────────────────────────────────────┘      │
└────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌────────────────────────────────────────────────────────────┐
│                    Client Response                          │
│  ┌──────────────────────────────────────────────────┐      │
│  │  ErrorResponse<TDetails>                          │      │
│  │  {                                                │      │
│  │    error: string,        // Error code           │      │
│  │    message: string,      // Human-readable       │      │
│  │    details: TDetails,    // Context-specific     │      │
│  │    timestamp: string     // ISO 8601             │      │
│  │  }                                                │      │
│  └──────────────────────────────────────────────────┘      │
└────────────────────────────────────────────────────────────┘
```

## Class Hierarchy

### Base Exception Classes

```
                     Error (native)
                        │
                        ├─ AppException (abstract)
                        │   └─ Custom domain exceptions
                        │
                        ├─ HttpException (NestJS)
                        │   └─ HttpAppException (abstract)
                        │       ├─ BadRequestException
                        │       ├─ UnauthorizedException
                        │       ├─ ForbiddenException
                        │       ├─ NotFoundException
                        │       ├─ ConflictException
                        │       └─ InternalServerErrorException
                        │
                        ├─ RpcException (NestJS)
                        │   └─ RpcAppException (abstract)
                        │       └─ RPC variants of above
                        │
                        └─ WsException (NestJS)
                            └─ WsAppException (abstract)
                                └─ WS variants of above
```

### Inheritance Details

```typescript
// Base abstract class
export abstract class AppException<TDetails> extends Error {
  public readonly errorCode: string;
  public readonly message: string;
  public readonly details: TDetails;
  public readonly timestamp: Date;

  public abstract getStatusCode(): number;
  public toJSON(): ErrorResponse<TDetails>;
}

// HTTP implementation
export abstract class HttpAppException<TDetails> extends HttpException {
  public readonly errorCode: string;
  public readonly details: TDetails;
  public readonly timestamp: Date;

  public getStatusCode(): number;
  public toJSON(): ErrorResponse<TDetails>;
}

// Unified exception with automatic context detection
export class NotFoundException<TDetails> {
  constructor(
    errorCode: string,
    message: string,
    details?: TDetails,
    options?: ExceptionOptions
  ) {
    const context = options?.context ?? ContextDetector.detect();

    // Returns appropriate exception based on context
    if (context === ContextType.RPC) {
      return new RpcNotFoundException(...);
    } else if (context === ContextType.WS) {
      return new WsNotFoundException(...);
    } else {
      return new HttpNotFoundException(...);
    }
  }
}
```

## Context Detection System

### Strategy Pattern Implementation

The context detection uses the Strategy pattern with prioritized strategies:

```typescript
interface ContextDetectionStrategy {
  detect(): ContextType | null;
  readonly priority: number;
  readonly name: string;
}

// Strategies are tried in priority order (highest first)
class ContextDetector {
  private static strategies: ContextDetectionStrategy[] = [
    new ExecutionContextStrategy(), // Priority: 100
    new AsyncStorageStrategy(), // Priority: 50
    new StackTraceStrategy(), // Priority: 10
  ];
}
```

### Detection Flow

```
┌──────────────────────────────────────┐
│ ContextDetector.detect()             │
└──────────────┬───────────────────────┘
               │
               ▼
┌──────────────────────────────────────┐
│ Check WeakMap cache                  │
│ - Fast lookup for known contexts     │
└──────┬───────────────────────────────┘
       │ Cache miss
       ▼
┌──────────────────────────────────────┐
│ ExecutionContextStrategy (Priority 100)│
│ - Analyze NestJS ArgumentsHost       │
│ - Check stack trace for NestJS       │
│   indicators (RouterExplorer, etc.)  │
└──────┬───────────────────────────────┘
       │ Returns null if not detected
       ▼
┌──────────────────────────────────────┐
│ AsyncStorageStrategy (Priority 50)   │
│ - Check AsyncLocalStorage            │
│ - Requires manual setup              │
└──────┬───────────────────────────────┘
       │ Returns null if not set
       ▼
┌──────────────────────────────────────┐
│ StackTraceStrategy (Priority 10)     │
│ - Dev-only stack trace analysis      │
│ - Pattern matching for context       │
└──────┬───────────────────────────────┘
       │ Returns null if not detected
       ▼
┌──────────────────────────────────────┐
│ Default to ContextType.HTTP          │
└──────────────────────────────────────┘
```

### Performance Optimization

```typescript
// WeakMap caching for optimal performance
private static cache = new WeakMap<object, ContextType>();

static detect(): ContextType {
  const cacheKey = this.getCacheKey();

  // O(1) cache lookup
  if (cacheKey && this.cache.has(cacheKey)) {
    return this.cache.get(cacheKey)!;
  }

  // Detection and caching
  for (const strategy of this.strategies) {
    const result = strategy.detect();
    if (result !== null) {
      if (cacheKey) {
        this.cache.set(cacheKey, result);  // Automatic GC
      }
      return result;
    }
  }

  return ContextType.HTTP;  // Default
}
```

## Exception Flow

### 1. Exception Creation

```typescript
// Application code
throw new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', { userId: 123 });
```

### 2. Context Detection

```typescript
// Inside NotFoundException constructor
const context = ContextDetector.detect();
// Returns: ContextType.HTTP | RPC | WS
```

### 3. Context-Specific Exception

```typescript
// Factory pattern
if (context === ContextType.HTTP) {
  return new HttpNotFoundException(errorCode, message, details);
} else if (context === ContextType.RPC) {
  return new RpcNotFoundException(errorCode, message, details);
} else {
  return new WsNotFoundException(errorCode, message, details);
}
```

### 4. Filter Catching

```typescript
@Catch()
export class GlobalExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const contextType = host.getType<'http' | 'rpc' | 'ws'>();
    // Route to appropriate handler
  }
}
```

### 5. Exception Processing

```typescript
private handleHttpException(exception: unknown, host: ArgumentsHost): void {
  // 1. Log with context
  this.logger.logException(exception, host);

  // 2. Transform to ErrorResponse
  const errorResponse = this.transformer.transformAppException(exception);

  // 3. Send JSON response
  response.status(statusCode).json(errorResponse);
}
```

## Component Interactions

### Request Flow Diagram

```
Client Request
     │
     ▼
┌─────────────────┐
│   Controller    │ ← Injects services
└────────┬────────┘
         │ calls
         ▼
┌─────────────────┐
│    Service      │ ← Business logic
└────────┬────────┘
         │ throws
         ▼
┌─────────────────┐
│   Exception     │ ← Auto-detects context
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────┐
│   GlobalExceptionFilter             │
│  ┌─────────────────────────────┐   │
│  │ 1. ExceptionLogger          │   │
│  │    - Extract context        │   │
│  │    - Format log             │   │
│  │    - Write to logger        │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ 2. ExceptionTransformer     │   │
│  │    - Transform to ErrorResponse│ │
│  │    - Handle dev/prod mode   │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ 3. Response Sending         │   │
│  │    - Set status code        │   │
│  │    - Send JSON/throw        │   │
│  └─────────────────────────────┘   │
└────────┬────────────────────────────┘
         │
         ▼
   Client Response
   { error, message, details, timestamp }
```

## Performance Considerations

### 1. WeakMap Caching

```typescript
// Automatic garbage collection
private static cache = new WeakMap<object, ContextType>();

// No manual cleanup needed
// Memory automatically freed when context objects are GC'd
```

**Benefits:**

- O(1) lookup time
- No memory leaks
- Automatic cleanup

### 2. Strategy Priority Ordering

```typescript
// Most accurate strategies first
this.strategies.sort((a, b) => b.priority - a.priority);

// Avoid expensive operations if unnecessary
if (process.env.NODE_ENV === 'production') {
  return null; // Skip stack trace analysis in production
}
```

### 3. Lazy Initialization

```typescript
private static isInitialized = false;

private static initialize(): void {
  if (this.isInitialized) return;  // Only initialize once
  this.strategies = [...];
  this.isInitialized = true;
}
```

### 4. Minimal Object Creation

```typescript
// Reuse error response structure
public toJSON(): ErrorResponse<TDetails> {
  return {
    error: this.errorCode,       // No transformation
    message: this.message,        // Direct reference
    details: this.details,        // Shallow copy
    timestamp: this.timestamp.toISOString()
  };
}
```

## Extension Points

### 1. Custom Exception Classes

```typescript
export class PaymentException extends HttpAppException<PaymentDetails> {
  constructor(details: PaymentDetails) {
    super({
      errorCode: 'payment_failed',
      message: 'Payment processing failed',
      details,
      statusCode: 402, // Payment Required
    });
  }
}
```

### 2. Custom Context Detection Strategy

```typescript
export class CustomContextStrategy implements ContextDetectionStrategy {
  readonly priority = 75; // Between Execution and AsyncStorage
  readonly name = 'Custom';

  detect(): ContextType | null {
    // Custom detection logic
    if (customCondition) {
      return ContextType.RPC;
    }
    return null;
  }
}

// Register the strategy
ContextDetector.registerStrategy(new CustomContextStrategy());
```

### 3. Custom Error Details Interfaces

```typescript
interface CustomErrorDetails {
  transactionId: string;
  amount: number;
  currency: string;
  failureReason: string;
}

throw new BadRequestException<CustomErrorDetails>(
  ErrorCode.VALIDATION_FAILED,
  'Invalid payment details',
  {
    transactionId: 'tx_123',
    amount: 100.0,
    currency: 'USD',
    failureReason: 'Insufficient funds',
  },
);
```

## Security Considerations

### 1. Environment-Aware Error Details

```typescript
const isDevelopment = process.env.NODE_ENV === 'development';

const details = isDevelopment
  ? {
      originalError: error.message,
      stack: error.stack, // Only in dev
      context: fullContext,
    }
  : undefined; // Hidden in production
```

### 2. Sanitized Error Messages

```typescript
// ✅ Safe - Generic message
throw new InternalServerErrorException(
  ErrorCode.DATABASE_ERROR,
  'A database error occurred',
  { operation: 'findUser' }, // No sensitive data
);

// ❌ Unsafe - Exposes internals
throw new Error(`Query failed: ${sqlQuery}`); // Avoid!
```

### 3. Logged vs. Returned Information

```typescript
// Log full details
this.logger.error('Database connection failed', {
  host: config.dbHost,
  port: config.dbPort,
  error: error.stack,
});

// Return sanitized response
return {
  error: ErrorCode.SERVICE_UNAVAILABLE,
  message: 'Service temporarily unavailable',
  details: undefined, // No internal details exposed
  timestamp: new Date().toISOString(),
};
```

## Testing Strategies

### 1. Unit Testing Exceptions

```typescript
describe('NotFoundException', () => {
  it('should create HTTP exception in HTTP context', () => {
    // Mock context detection
    jest.spyOn(ContextDetector, 'detect').mockReturnValue(ContextType.HTTP);

    const exception = new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'Not found');

    expect(exception).toBeInstanceOf(HttpAppException);
  });
});
```

### 2. Integration Testing Filter

```typescript
describe('GlobalExceptionFilter', () => {
  it('should log and transform exceptions', () => {
    const filter = new GlobalExceptionFilter(transformer, logger);
    const exception = new NotFoundException(...);

    filter.catch(exception, mockHost);

    expect(logger.logException).toHaveBeenCalled();
    expect(transformer.transformAppException).toHaveBeenCalled();
  });
});
```

## Maintenance Guidelines

### 1. Adding New Exception Types

1. Extend base class for each context
2. Implement unified exception with context detection
3. Add error codes to ErrorCode enum
4. Create factory methods for common scenarios
5. Update documentation

### 2. Modifying Context Detection

1. Implement ContextDetectionStrategy interface
2. Set appropriate priority
3. Register via registerStrategy()
4. Add unit tests
5. Document detection logic

### 3. Version Compatibility

- Base classes are stable (rarely change)
- New exceptions are additive (backwards compatible)
- Context detection is extensible (no breaking changes)
- Error response format is standardized (stable contract)
