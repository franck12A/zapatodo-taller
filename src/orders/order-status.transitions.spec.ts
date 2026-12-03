import { OrderStatus } from '@prisma/client';
import { describe, expect, it } from '@jest/globals';

import {
  ALLOWED_TRANSITIONS,
  buildTransitionConflictMessage,
  validateTransition,
} from './order-status.transitions';

const ALL_STATUSES = Object.values(OrderStatus);

/** Las 7 transiciones que el SPEC permite. */
const VALID_TRANSITIONS: [OrderStatus, OrderStatus][] = [
  [OrderStatus.RECIBIDO, OrderStatus.EN_TRABAJO],
  [OrderStatus.RECIBIDO, OrderStatus.CANCELADO],
  [OrderStatus.EN_TRABAJO, OrderStatus.LISTO],
  [OrderStatus.EN_TRABAJO, OrderStatus.CANCELADO],
  [OrderStatus.LISTO, OrderStatus.RETIRADO],
  [OrderStatus.LISTO, OrderStatus.EN_TRABAJO],
];

function isValidPair(from: OrderStatus, to: OrderStatus): boolean {
  return VALID_TRANSITIONS.some(([f, t]) => f === from && t === to);
}

const INVALID_TRANSITIONS = ALL_STATUSES.flatMap((from) =>
  ALL_STATUSES.filter((to) => !isValidPair(from, to)).map(
    (to) => [from, to] as const,
  ),
);

describe('validateTransition', () => {
  it.each(VALID_TRANSITIONS)('acepta %s → %s', (from, to) => {
    expect(validateTransition(from, to)).toEqual({ ok: true, from, to });
  });

  it.each(INVALID_TRANSITIONS)('rechaza %s → %s', (from, to) => {
    const result = validateTransition(from, to);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.allowed).toBe(ALLOWED_TRANSITIONS[from]);
    }
  });

  it('cubre las 25 combinaciones posibles', () => {
    expect(VALID_TRANSITIONS.length + INVALID_TRANSITIONS.length).toBe(25);
  });

  it('trata el cambio al mismo estado como inválido', () => {
    for (const status of ALL_STATUSES) {
      expect(validateTransition(status, status).ok).toBe(false);
    }
  });

  it('no permite salir de RETIRADO ni de CANCELADO', () => {
    expect(ALLOWED_TRANSITIONS[OrderStatus.RETIRADO]).toEqual([]);
    expect(ALLOWED_TRANSITIONS[OrderStatus.CANCELADO]).toEqual([]);
  });

  it('coincide con la tabla para cada estado de origen', () => {
    for (const from of ALL_STATUSES) {
      const allowed = ALLOWED_TRANSITIONS[from].filter((to) =>
        isValidPair(from, to),
      );
      expect(allowed).toEqual(ALLOWED_TRANSITIONS[from]);
    }
  });
});

describe('buildTransitionConflictMessage', () => {
  it('nombra el número de orden y la transición intentada', () => {
    const message = buildTransitionConflictMessage(
      12,
      OrderStatus.RETIRADO,
      OrderStatus.EN_TRABAJO,
      [],
    );

    expect(message).toContain('orden #12');
    expect(message).toContain('RETIRADO');
    expect(message).toContain('EN_TRABAJO');
    expect(message).toContain('no hay transiciones permitidas');
  });

  it('lista las salidas posibles cuando existe alguna', () => {
    const message = buildTransitionConflictMessage(
      3,
      OrderStatus.RECIBIDO,
      OrderStatus.LISTO,
      ALLOWED_TRANSITIONS[OrderStatus.RECIBIDO],
    );

    expect(message).toContain('EN_TRABAJO, CANCELADO');
  });
});
