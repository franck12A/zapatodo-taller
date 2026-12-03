import { describe, expect, it } from '@jest/globals';

import { normalizePhone } from './phone';

describe('normalizePhone', () => {
  it('normaliza el formato nacional con 15', () => {
    expect(normalizePhone('0351 15 300-0000')).toBe('+5493513000000');
    expect(normalizePhone('0351153000000')).toBe('+5493513000000');
    expect(normalizePhone('351-15-300-0000')).toBe('+5493513000000');
  });

  it('normaliza el formato nacional sin 15 (área + número)', () => {
    expect(normalizePhone('3513000000')).toBe('+5493513000000');
    expect(normalizePhone('0351 422-2222')).toBe('+5493514222222');
  });

  it('normaliza el formato internacional argentino', () => {
    expect(normalizePhone('+54 9 351 300-0000')).toBe('+5493513000000');
    expect(normalizePhone('+5493513000000')).toBe('+5493513000000');
    expect(normalizePhone('5493513000000')).toBe('+5493513000000');
  });

  it('normaliza CABA con 15', () => {
    expect(normalizePhone('011 15 4000-0000')).toBe('+5491140000000');
  });

  it('respeta los números internacionales que no son 54', () => {
    expect(normalizePhone('+1 202 555 0143')).toBe('+12025550143');
    expect(normalizePhone('+56 9 1234 5678')).toBe('+56912345678');
    expect(normalizePhone('+44 20 7946 0958')).toBe('+442079460958');
  });

  it('recorta espacios sobrantes', () => {
    expect(normalizePhone('  +54 9 351 300-0000  ')).toBe('+5493513000000');
  });

  it('devuelve null para entradas que no se pueden interpretar', () => {
    expect(normalizePhone('')).toBeNull();
    expect(normalizePhone('   ')).toBeNull();
    expect(normalizePhone('sin telefono')).toBeNull();
    expect(normalizePhone('123')).toBeNull();
    expect(normalizePhone('0351 15 30')).toBeNull();
    expect(normalizePhone('+549351300000')).toBeNull();
  });
});
