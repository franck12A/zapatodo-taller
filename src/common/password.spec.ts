import { afterEach, describe, expect, it } from '@jest/globals';

import { DEFAULT_BCRYPT_ROUNDS, getBcryptRounds } from './password';

describe('getBcryptRounds', () => {
  const original = process.env.BCRYPT_ROUNDS;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.BCRYPT_ROUNDS;
    } else {
      process.env.BCRYPT_ROUNDS = original;
    }
  });

  it('usa 12 rondas por defecto (el costo de producción)', () => {
    delete process.env.BCRYPT_ROUNDS;

    expect(getBcryptRounds()).toBe(12);
    expect(DEFAULT_BCRYPT_ROUNDS).toBe(12);
  });

  it('respeta el valor del entorno', () => {
    process.env.BCRYPT_ROUNDS = '4';

    expect(getBcryptRounds()).toBe(4);
  });

  it('ignora valores inválidos en lugar de debilitar el hash', () => {
    for (const value of ['1', '0', 'abc', '16', '']) {
      process.env.BCRYPT_ROUNDS = value;

      expect(getBcryptRounds()).toBe(12);
    }
  });
});
