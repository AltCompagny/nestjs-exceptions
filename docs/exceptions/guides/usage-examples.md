# Usage Examples

Comprehensive examples for common exception handling scenarios.

## Table of Contents

- [Basic Usage](#basic-usage)
- [Validation Errors](#validation-errors)
- [Authentication & Authorization](#authentication--authorization)
- [Resource Operations](#resource-operations)
- [Server Errors](#server-errors)
- [Multi-Context Examples](#multi-context-examples)
- [Custom Exceptions](#custom-exceptions)
- [Testing Examples](#testing-examples)

## Basic Usage

### Simple Exception Throwing

```typescript
import { NotFoundException, ErrorCode } from '@altbzh/nestjs-exceptions';

@Injectable()
export class UserService {
  async findById(id: number): Promise<User> {
    const user = await this.userRepository.findOne(id);

    if (!user) {
      throw new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', {
        resourceType: 'User',
        resourceId: id,
      });
    }

    return user;
  }
}
```

### Using Factory Methods

```typescript
import { BadRequestException } from '@altbzh/nestjs-exceptions';

@Controller('users')
export class UserController {
  @Post()
  async create(@Body() dto: CreateUserDto) {
    if (!this.isValidEmail(dto.email)) {
      throw BadRequestException.validationFailed('Invalid email format', {
        field: 'email',
        constraint: 'isEmail',
        value: dto.email,
      });
    }

    return this.userService.create(dto);
  }
}
```

## Validation Errors

### Single Field Validation

```typescript
import { BadRequestException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class ProductService {
  async updatePrice(id: number, price: number): Promise<Product> {
    if (price < 0) {
      throw BadRequestException.invalidFieldValue('Price cannot be negative', {
        field: 'price',
        value: price,
      });
    }

    if (price > 1000000) {
      throw BadRequestException.invalidFieldValue('Price exceeds maximum allowed', {
        field: 'price',
        value: price,
        max: 1000000,
      });
    }

    return this.productRepository.update(id, { price });
  }
}
```

### Multiple Field Validation

```typescript
interface MultiFieldValidationDetails {
  errors: Array<{
    field: string;
    constraint: string;
    value: unknown;
  }>;
}

@Injectable()
export class RegistrationService {
  async register(dto: RegisterDto): Promise<User> {
    const errors: Array<{ field: string; constraint: string; value: unknown }> = [];

    if (!this.isValidEmail(dto.email)) {
      errors.push({
        field: 'email',
        constraint: 'isEmail',
        value: dto.email,
      });
    }

    if (dto.password.length < 8) {
      errors.push({
        field: 'password',
        constraint: 'minLength',
        value: dto.password.length,
      });
    }

    if (errors.length > 0) {
      throw new BadRequestException<MultiFieldValidationDetails>(
        ErrorCode.VALIDATION_FAILED,
        'Multiple validation errors',
        { errors },
      );
    }

    return this.userService.create(dto);
  }
}
```

### Required Field Validation

```typescript
import { BadRequestException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class OrderService {
  async create(dto: CreateOrderDto): Promise<Order> {
    const requiredFields = ['customerId', 'products', 'shippingAddress'];

    for (const field of requiredFields) {
      if (!dto[field]) {
        throw BadRequestException.missingRequiredField(`${field} is required`, { field });
      }
    }

    return this.orderRepository.save(dto);
  }
}
```

## Authentication & Authorization

### Invalid Credentials

```typescript
import { UnauthorizedException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class AuthService {
  async login(email: string, password: string): Promise<LoginResponse> {
    const user = await this.userRepository.findByEmail(email);

    if (!user || !(await this.comparePasswords(password, user.password))) {
      throw UnauthorizedException.invalidCredentials('Invalid email or password');
    }

    return this.generateTokens(user);
  }
}
```

### Token Validation

```typescript
import { UnauthorizedException, ErrorCode } from '@altbzh/nestjs-exceptions';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  async validate(payload: JwtPayload): Promise<User> {
    const user = await this.userService.findById(payload.sub);

    if (!user) {
      throw UnauthorizedException.invalidToken('Token is invalid or user no longer exists');
    }

    if (payload.exp < Date.now() / 1000) {
      throw UnauthorizedException.tokenExpired('Your session has expired', {
        expiredAt: new Date(payload.exp * 1000).toISOString(),
      });
    }

    return user;
  }
}
```

### Account Verification

```typescript
import { UnauthorizedException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user.isVerified) {
      throw UnauthorizedException.accountNotVerified('Please verify your email address', {
        email: user.email,
        verification_email_sent: true,
        resendUrl: '/auth/resend-verification',
      });
    }

    return true;
  }
}
```

### Permission Checks

```typescript
import { ForbiddenException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class PermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const requiredPermission = this.reflector.get<string>('permission', context.getHandler());

    if (!user.permissions.includes(requiredPermission)) {
      throw ForbiddenException.insufficientPermissions(
        'You do not have permission to perform this action',
        {
          action: requiredPermission,
          resource: context.getClass().name,
          userPermissions: user.permissions,
        },
      );
    }

    return true;
  }
}
```

## Resource Operations

### Resource Not Found

```typescript
import { NotFoundException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class BlogService {
  async findPost(id: number): Promise<Post> {
    const post = await this.postRepository.findOne(id);

    if (!post) {
      throw NotFoundException.resourceNotFound('Blog post not found', {
        resourceType: 'Post',
        resourceId: id,
        action: 'read',
      });
    }

    return post;
  }

  async deletePost(id: number): Promise<void> {
    const post = await this.findPost(id); // Throws if not found

    await this.postRepository.remove(post);
  }
}
```

### Resource Already Exists

```typescript
import { ConflictException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class UserService {
  async create(dto: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findByEmail(dto.email);

    if (existingUser) {
      throw ConflictException.emailAlreadyExists('An account with this email already exists', {
        email: dto.email,
        existingUserId: existingUser.id,
        loginUrl: '/auth/login',
      });
    }

    return this.userRepository.save(dto);
  }

  async createUsername(userId: number, username: string): Promise<User> {
    const existing = await this.userRepository.findByUsername(username);

    if (existing) {
      throw ConflictException.usernameAlreadyExists('This username is already taken', {
        username,
        suggestions: await this.generateUsernameSuggestions(username),
      });
    }

    return this.userRepository.update(userId, { username });
  }
}
```

### Resource Cannot Be Deleted

```typescript
import { ConflictException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class AccountService {
  async deleteAccount(userId: number): Promise<void> {
    const user = await this.userRepository.findOne(userId, {
      relations: ['activeSubscriptions', 'pendingOrders'],
    });

    if (user.activeSubscriptions.length > 0) {
      throw ConflictException.resourceCannotBeDeleted(
        'Account cannot be deleted while active subscriptions exist',
        {
          resourceType: 'User',
          resourceId: userId,
          reason: 'Active subscriptions must be cancelled first',
          activeSubscriptionCount: user.activeSubscriptions.length,
          subscriptionIds: user.activeSubscriptions.map((s) => s.id),
        },
      );
    }

    if (user.pendingOrders.length > 0) {
      throw ConflictException.resourceCannotBeDeleted(
        'Account cannot be deleted while pending orders exist',
        {
          resourceType: 'User',
          resourceId: userId,
          reason: 'Pending orders must be completed or cancelled',
          pendingOrderCount: user.pendingOrders.length,
        },
      );
    }

    await this.userRepository.remove(user);
  }
}
```

## Server Errors

### Database Errors

```typescript
import { InternalServerErrorException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class ProductService {
  async findAll(): Promise<Product[]> {
    try {
      return await this.productRepository.find();
    } catch (error) {
      throw InternalServerErrorException.databaseError('Failed to retrieve products', {
        operation: 'find',
        entity: 'Product',
        error: error.message,
      });
    }
  }

  async create(dto: CreateProductDto): Promise<Product> {
    try {
      return await this.productRepository.save(dto);
    } catch (error) {
      if (error.code === '23505') {
        // Unique violation
        throw new ConflictException(
          ErrorCode.RESOURCE_CONFLICT,
          'Product with this SKU already exists',
          { sku: dto.sku, dbError: error.detail },
        );
      }

      throw InternalServerErrorException.databaseError('Failed to create product', {
        operation: 'insert',
        entity: 'Product',
        error: error.message,
      });
    }
  }
}
```

### External Service Errors

```typescript
import { InternalServerErrorException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class PaymentService {
  async processPayment(paymentDto: PaymentDto): Promise<PaymentResult> {
    try {
      const result = await this.stripeClient.charges.create({
        amount: paymentDto.amount,
        currency: paymentDto.currency,
        source: paymentDto.token,
      });

      return result;
    } catch (error) {
      if (error.type === 'StripeCardError') {
        throw new BadRequestException(ErrorCode.INVALID_FIELD_VALUE, 'Card payment failed', {
          field: 'card',
          reason: error.message,
          code: error.code,
        });
      }

      throw InternalServerErrorException.serviceUnavailable(
        'Payment service is temporarily unavailable',
        {
          service: 'Stripe',
          error: error.message,
          retryAfter: 300, // seconds
        },
      );
    }
  }
}
```

### Timeout Handling

```typescript
import { InternalServerErrorException } from '@altbzh/nestjs-exceptions';

@Injectable()
export class ApiService {
  async fetchData(url: string): Promise<any> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
      });

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw InternalServerErrorException.externalServiceTimeout(
          'External API request timed out',
          {
            service: 'ExternalAPI',
            url,
            timeout: 5000,
            timestamp: new Date().toISOString(),
          },
        );
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
```

## Multi-Context Examples

### Unified Exception for All Contexts

```typescript
import { NotFoundException, ErrorCode } from '@altbzh/nestjs-exceptions';

// This same code works in HTTP, RPC, and WebSocket contexts
@Injectable()
export class UserService {
  async findById(id: number): Promise<User> {
    const user = await this.userRepository.findOne(id);

    if (!user) {
      // Automatically throws:
      // - HTTP 404 in REST controllers
      // - gRPC NOT_FOUND (5) in microservices
      // - WS 1008 in WebSocket gateways
      throw new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', { userId: id });
    }

    return user;
  }
}
```

### HTTP Controller Example

```typescript
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get(':id')
  async findOne(@Param('id') id: number): Promise<User> {
    // Throws HTTP 404 if not found
    return this.userService.findById(id);
  }
}
```

### RPC Controller Example

```typescript
@Controller()
export class UserRpcController {
  constructor(private readonly userService: UserService) {}

  @MessagePattern('user.findById')
  async findById(id: number): Promise<User> {
    // Throws gRPC NOT_FOUND (5) if not found
    return this.userService.findById(id);
  }
}
```

### WebSocket Gateway Example

```typescript
@WebSocketGateway()
export class UserGateway {
  constructor(private readonly userService: UserService) {}

  @SubscribeMessage('user.get')
  async handleGetUser(@MessageBody() id: number): Promise<User> {
    // Throws WS 1008 if not found
    return this.userService.findById(id);
  }
}
```

## Custom Exceptions

### Domain-Specific Exception

```typescript
import { HttpAppException, RpcAppException, WsAppException } from '@altbzh/nestjs-exceptions';
import { ContextType, ContextDetector } from '@altbzh/nestjs-exceptions';

interface OrderErrorDetails {
  orderId: string;
  status: string;
  reason: string;
}

export class OrderCannotBeCancelledException {
  constructor(orderId: string, status: string, reason: string) {
    const context = ContextDetector.detect();
    const details: OrderErrorDetails = { orderId, status, reason };

    if (context === ContextType.RPC) {
      return new RpcOrderCannotBeCancelled(details) as any;
    } else if (context === ContextType.WS) {
      return new WsOrderCannotBeCancelled(details) as any;
    } else {
      return new HttpOrderCannotBeCancelled(details) as any;
    }
  }
}

class HttpOrderCannotBeCancelled extends HttpAppException<OrderErrorDetails> {
  constructor(details: OrderErrorDetails) {
    super({
      errorCode: 'order_cannot_be_cancelled',
      message: 'Order cannot be cancelled in its current state',
      details,
      statusCode: 409,
    });
  }
}

class RpcOrderCannotBeCancelled extends RpcAppException<OrderErrorDetails> {
  constructor(details: OrderErrorDetails) {
    super({
      errorCode: 'order_cannot_be_cancelled',
      message: 'Order cannot be cancelled in its current state',
      details,
      grpcStatus: 9, // FAILED_PRECONDITION
    });
  }
}

class WsOrderCannotBeCancelled extends WsAppException<OrderErrorDetails> {
  constructor(details: OrderErrorDetails) {
    super({
      errorCode: 'order_cannot_be_cancelled',
      message: 'Order cannot be cancelled in its current state',
      details,
      wsCode: 1008,
    });
  }
}
```

### Using Custom Exception

```typescript
@Injectable()
export class OrderService {
  async cancelOrder(orderId: string): Promise<Order> {
    const order = await this.orderRepository.findOne(orderId);

    if (!order) {
      throw NotFoundException.resourceNotFound('Order not found', {
        resourceType: 'Order',
        resourceId: orderId,
      });
    }

    if (order.status === 'shipped') {
      throw new OrderCannotBeCancelledException(
        orderId,
        order.status,
        'Order has already been shipped and cannot be cancelled',
      );
    }

    if (order.status === 'completed') {
      throw new OrderCannotBeCancelledException(
        orderId,
        order.status,
        'Completed orders cannot be cancelled. Please request a refund instead.',
      );
    }

    order.status = 'cancelled';
    return this.orderRepository.save(order);
  }
}
```

## Testing Examples

### Testing Exception Throwing

```typescript
describe('UserService', () => {
  let service: UserService;
  let repository: MockRepository<User>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useClass: MockRepository,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get(getRepositoryToken(User));
  });

  describe('findById', () => {
    it('should throw NotFoundException when user not found', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw with correct error details', async () => {
      repository.findOne.mockResolvedValue(null);

      try {
        await service.findById(999);
      } catch (error) {
        expect(error).toBeInstanceOf(NotFoundException);
        expect(error.errorCode).toBe(ErrorCode.RESOURCE_NOT_FOUND);
        expect(error.details).toEqual({
          resourceType: 'User',
          resourceId: 999,
        });
      }
    });

    it('should return user when found', async () => {
      const mockUser = { id: 1, name: 'Test User' };
      repository.findOne.mockResolvedValue(mockUser);

      const result = await service.findById(1);
      expect(result).toEqual(mockUser);
    });
  });
});
```

### Testing Exception Filter

```typescript
describe('GlobalExceptionFilter', () => {
  let filter: GlobalExceptionFilter;
  let transformer: ExceptionTransformer;
  let logger: ExceptionLogger;

  beforeEach(() => {
    transformer = new ExceptionTransformer();
    logger = new ExceptionLogger();
    filter = new GlobalExceptionFilter(transformer, logger);
  });

  it('should handle NotFoundException correctly', () => {
    const exception = new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', {
      userId: 123,
    });

    const mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    const mockHost = {
      getType: () => 'http',
      switchToHttp: () => ({
        getResponse: () => mockResponse,
        getRequest: () => ({ url: '/users/123', method: 'GET' }),
      }),
    } as any;

    filter.catch(exception, mockHost);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: ErrorCode.RESOURCE_NOT_FOUND,
        message: 'User not found',
        details: { userId: 123 },
      }),
    );
  });
});
```

## Best Practices Summary

### 1. Always Provide Context

```typescript
// ✅ Good - Provides context
throw NotFoundException.resourceNotFound('User not found', {
  resourceType: 'User',
  resourceId: id,
  action: 'delete',
  requestedBy: currentUser.id,
});

// ❌ Insufficient
throw new NotFoundException(ErrorCode.RESOURCE_NOT_FOUND, 'Not found');
```

### 2. Use Appropriate Error Codes

```typescript
// ✅ Good - Specific error code
throw new UnauthorizedException(ErrorCode.TOKEN_EXPIRED, 'Your session has expired');

// ❌ Wrong error code
throw new UnauthorizedException(
  ErrorCode.INVALID_CREDENTIALS, // Wrong!
  'Your session has expired',
);
```

### 3. Handle Errors Gracefully

```typescript
// ✅ Good - Catches specific errors
try {
  await this.externalService.call();
} catch (error) {
  if (error instanceof TimeoutError) {
    throw InternalServerErrorException.externalServiceTimeout(...);
  }
  if (error instanceof NetworkError) {
    throw InternalServerErrorException.serviceUnavailable(...);
  }
  throw error;  // Re-throw unknown errors
}

// ❌ Swallows all errors
try {
  await this.externalService.call();
} catch (error) {
  // Silent failure
}
```

### 4. Type Your Details

```typescript
// ✅ Good - Strongly typed
interface PaymentErrorDetails {
  transactionId: string;
  amount: number;
  currency: string;
  reason: string;
}

throw new BadRequestException<PaymentErrorDetails>(
  ErrorCode.VALIDATION_FAILED,
  'Payment validation failed',
  {
    transactionId: 'tx_123',
    amount: 100.0,
    currency: 'USD',
    reason: 'Insufficient funds',
  },
);
```

## Next Steps

- **[API Reference](../api/README.md)** - Complete API documentation
- **[Architecture Overview](../architecture.md)** - System design
- **[Quick Start Guide](./quick-start.md)** - Get started quickly
