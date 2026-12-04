import type { Prisma } from '@prisma/client';

/** Valor de stock tal como viene de Prisma, de un DTO o de una consulta cruda. */
export type StockValue = Prisma.Decimal | number | string;

function asNumber(value: StockValue): number {
  return Number(value.toString());
}

/**
 * El stock se guarda en Decimal(10, 2) y se responde como string con dos
 * decimales, así el cliente no depende de cómo serializa Prisma.
 */
export function toStockString(value: StockValue): string {
  return asNumber(value).toFixed(2);
}

/** String apto para columnas Decimal, sin arrastrar la notación de un float. */
export function toStockDecimalString(value: number): string {
  return value.toFixed(2);
}

/**
 * Diferencia de un ajuste, redondeada a centavos. Puede ser negativa: el
 * movimiento guarda el valor absoluto y la nota deja el antes y el después.
 */
export function computeAdjustmentDifference(
  previous: StockValue,
  target: StockValue,
): number {
  return Math.round((asNumber(target) - asNumber(previous)) * 100) / 100;
}

/** Texto del historial cuando el ajuste no trae nota propia. */
export function formatAdjustmentNote(
  previous: StockValue,
  target: StockValue,
): string {
  return `Ajuste de ${toStockString(previous)} a ${toStockString(target)}`;
}

/** Mensaje del 409 cuando el insumo está inactivo. */
export function buildInactiveSupplyMessage(supplyName: string): string {
  return (
    `El insumo "${supplyName}" está inactivo: ` +
    'activalo antes de registrar movimientos.'
  );
}

/** Mensaje del 409: cuánto hay, cuánto se pidió y en qué unidad. */
export function buildInsufficientStockMessage(
  supplyName: string,
  unit: string,
  available: StockValue,
  requested: StockValue,
): string {
  return (
    `Stock insuficiente de "${supplyName}": hay ${toStockString(available)} ${unit} ` +
    `y se intentaron sacar ${toStockString(requested)} ${unit}.`
  );
}
