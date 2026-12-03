import { OrderStatus } from '@prisma/client';

/**
 * Tabla única de transiciones de estado de una orden (SPEC §Reglas de negocio).
 * RETIRADO y CANCELADO son finales: no salen de ahí.
 */
export const ALLOWED_TRANSITIONS: Readonly<
  Record<OrderStatus, readonly OrderStatus[]>
> = {
  [OrderStatus.RECIBIDO]: [OrderStatus.EN_TRABAJO, OrderStatus.CANCELADO],
  [OrderStatus.EN_TRABAJO]: [OrderStatus.LISTO, OrderStatus.CANCELADO],
  [OrderStatus.LISTO]: [OrderStatus.RETIRADO, OrderStatus.EN_TRABAJO],
  [OrderStatus.RETIRADO]: [],
  [OrderStatus.CANCELADO]: [],
};

export type TransitionResult =
  | { ok: true; from: OrderStatus; to: OrderStatus }
  | {
      ok: false;
      from: OrderStatus;
      to: OrderStatus;
      allowed: readonly OrderStatus[];
    };

/**
 * Función pura: no toca base de datos ni conoce Nest. El service la usa para
 * decidir y el controller nunca decide transiciones por su cuenta.
 * Un "cambio" al mismo estado también es inválido: no está en la tabla.
 */
export function validateTransition(
  from: OrderStatus,
  to: OrderStatus,
): TransitionResult {
  const allowed = ALLOWED_TRANSITIONS[from];

  return allowed.includes(to)
    ? { ok: true, from, to }
    : { ok: false, from, to, allowed };
}

/** Mensaje del 409: dice qué se intentó y qué sí está permitido. */
export function buildTransitionConflictMessage(
  orderNumber: number,
  from: OrderStatus,
  to: OrderStatus,
  allowed: readonly OrderStatus[],
): string {
  const allowedText =
    allowed.length === 0
      ? `Desde ${from} no hay transiciones permitidas.`
      : `Desde ${from} solo se puede pasar a: ${allowed.join(', ')}.`;

  return `No se puede pasar la orden #${orderNumber} de ${from} a ${to}. ${allowedText}`;
}
