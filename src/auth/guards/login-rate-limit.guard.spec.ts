import type { ExecutionContext } from '@nestjs/common';
import { HttpException, HttpStatus } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it } from '@jest/globals';

import { LoginRateLimitGuard } from './login-rate-limit.guard';

/** ConfigService ya validado: devuelve el default que le pidan. */
const configService = {
  get: <T>(_key: string, fallback: T): T => fallback,
} as unknown as ConfigService;

const contextFor = (ip: string): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ ip }) }),
  }) as unknown as ExecutionContext;

describe('LoginRateLimitGuard', () => {
  const originalLimit = process.env.LOGIN_THROTTLE_LIMIT;
  const originalTtl = process.env.LOGIN_THROTTLE_TTL_MS;

  afterEach(() => {
    if (originalLimit === undefined) {
      delete process.env.LOGIN_THROTTLE_LIMIT;
    } else {
      process.env.LOGIN_THROTTLE_LIMIT = originalLimit;
    }

    if (originalTtl === undefined) {
      delete process.env.LOGIN_THROTTLE_TTL_MS;
    } else {
      process.env.LOGIN_THROTTLE_TTL_MS = originalTtl;
    }
  });

  it('toma el límite vigente en el entorno en cada request', () => {
    process.env.LOGIN_THROTTLE_LIMIT = '2';
    process.env.LOGIN_THROTTLE_TTL_MS = '60000';

    const guard = new LoginRateLimitGuard(configService);
    const context = contextFor('10.0.0.1');

    expect(guard.canActivate(context)).toBe(true);
    expect(guard.canActivate(context)).toBe(true);

    let blocked: unknown;
    try {
      guard.canActivate(context);
    } catch (error: unknown) {
      blocked = error;
    }

    expect(blocked).toBeInstanceOf(HttpException);
    expect((blocked as HttpException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it('cuenta por IP: una IP bloqueada no afecta a otra', () => {
    process.env.LOGIN_THROTTLE_LIMIT = '1';
    process.env.LOGIN_THROTTLE_TTL_MS = '60000';

    const guard = new LoginRateLimitGuard(configService);

    expect(guard.canActivate(contextFor('10.0.0.1'))).toBe(true);
    expect(guard.canActivate(contextFor('10.0.0.2'))).toBe(true);
    expect(() => guard.canActivate(contextFor('10.0.0.1'))).toThrow(
      HttpException,
    );
  });
});
