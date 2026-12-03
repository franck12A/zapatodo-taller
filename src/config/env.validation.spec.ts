import { describe, expect, it } from '@jest/globals';

import { validateEnv } from './env.validation';

const VALID_SECRET = 'secreto-de-prueba-con-largo-suficiente';

describe('validateEnv', () => {
  it('aplica los defaults documentados', () => {
    const env = validateEnv({ JWT_SECRET: VALID_SECRET });

    expect(env.JWT_EXPIRES_IN).toBe('7d');
    expect(env.LOGIN_THROTTLE_LIMIT).toBe(5);
    expect(env.LOGIN_THROTTLE_TTL_MS).toBe(60_000);
  });

  it('normaliza los numéricos que llegan como string', () => {
    const env = validateEnv({
      JWT_SECRET: VALID_SECRET,
      LOGIN_THROTTLE_LIMIT: '3',
      LOGIN_THROTTLE_TTL_MS: '30000',
    });

    expect(env.LOGIN_THROTTLE_LIMIT).toBe(3);
    expect(env.LOGIN_THROTTLE_TTL_MS).toBe(30_000);
  });

  it('falla si falta JWT_SECRET', () => {
    expect(() => validateEnv({})).toThrow(/JWT_SECRET es obligatorio/);
  });

  it('falla si JWT_SECRET es demasiado corto', () => {
    expect(() => validateEnv({ JWT_SECRET: 'corto' })).toThrow(
      /al menos 16 caracteres/,
    );
  });

  it('falla si el límite de login no es un entero positivo', () => {
    expect(() =>
      validateEnv({ JWT_SECRET: VALID_SECRET, LOGIN_THROTTLE_LIMIT: '0' }),
    ).toThrow(/LOGIN_THROTTLE_LIMIT/);
  });
});
