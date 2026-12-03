import { describe, expect, it } from '@jest/globals';

import { parseTrustProxy } from './trust-proxy';

describe('parseTrustProxy', () => {
  it('trata vacío, "0" y "false" como deshabilitado', () => {
    expect(parseTrustProxy(undefined)).toBe(false);
    expect(parseTrustProxy('')).toBe(false);
    expect(parseTrustProxy('0')).toBe(false);
    expect(parseTrustProxy('FALSE')).toBe(false);
  });

  it('convierte "true" y los enteros', () => {
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy('2')).toBe(2);
  });

  it('deja pasar listas de proxies de Express tal cual', () => {
    expect(parseTrustProxy('loopback')).toBe('loopback');
    expect(parseTrustProxy('10.0.0.0/8, 172.16.0.0/12')).toBe(
      '10.0.0.0/8, 172.16.0.0/12',
    );
  });
});
