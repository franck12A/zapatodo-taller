import type { Order, OrderStatus } from './types';

const money = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const quantity = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 2,
});

const date = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTime = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatMoney(value: number): string {
  return money.format(value);
}

export function formatQuantity(value: string | number): string {
  return quantity.format(typeof value === 'string' ? Number(value) : value);
}

export function formatDate(value: string | Date): string {
  return date.format(new Date(value));
}

export function formatDateTime(value: string | Date): string {
  return dateTime.format(new Date(value));
}

export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');

  if (digits.startsWith('549') && digits.length === 13) {
    return `+54 9 ${digits.slice(3, 6)} ${digits.slice(6, 9)}-${digits.slice(9)}`;
  }

  return raw;
}

export function pickupMessage(
  order: Pick<Order, 'number' | 'customer'>,
): string {
  return `Hola ${order.customer.name}, te escribimos de Zapatodo: tu pedido #${order.number} está listo para retirar.`;
}

/** Días completos transcurridos desde una fecha ISO. */
export function daysSince(iso: string): number {
  const elapsed = Date.now() - new Date(iso).getTime();

  return Math.max(0, Math.floor(elapsed / (24 * 60 * 60 * 1000)));
}

export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  RECIBIDO: 'Recibido',
  EN_TRABAJO: 'En trabajo',
  LISTO: 'Listo',
  RETIRADO: 'Retirado',
  CANCELADO: 'Cancelado',
};

export const STATUS_ORDER: OrderStatus[] = [
  'RECIBIDO',
  'EN_TRABAJO',
  'LISTO',
  'RETIRADO',
  'CANCELADO',
];

/** Transiciones ofrecidas en la UI, en el mismo orden de la tabla del backend. */
export const NEXT_ACTIONS: Record<
  OrderStatus,
  { to: OrderStatus; label: string; tone: 'primary' | 'quiet' | 'danger' }[]
> = {
  RECIBIDO: [
    { to: 'EN_TRABAJO', label: 'Empezar trabajo', tone: 'primary' },
    { to: 'CANCELADO', label: 'Cancelar orden', tone: 'danger' },
  ],
  EN_TRABAJO: [
    { to: 'LISTO', label: 'Marcar listo', tone: 'primary' },
    { to: 'CANCELADO', label: 'Cancelar orden', tone: 'danger' },
  ],
  LISTO: [
    { to: 'RETIRADO', label: 'Marcar retirado', tone: 'primary' },
    { to: 'EN_TRABAJO', label: 'Volver a trabajo', tone: 'quiet' },
  ],
  RETIRADO: [],
  CANCELADO: [],
};
