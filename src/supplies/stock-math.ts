import { Prisma } from '@prisma/client';

/** Valor de stock tal como viene de Prisma, de un DTO o de una consulta cruda. */
export type StockValue = Prisma.Decimal | number | string;

function toDecimal(value: StockValue): Prisma.Decimal {
  return new Prisma.Decimal(value.toString());
}

/**
 * El stock se guarda en Decimal(10, 2) y se responde como string con dos
 * decimales, así el cliente no depende de cómo serializa Prisma.
 */
export function toStockString(value: StockValue): string {
  return toDecimal(value).toFixed(2);
}

/** String apto para columnas Decimal, sin arrastrar la notación de un float. */
export function toStockDecimalString(value: StockValue): string {
  return toDecimal(value).toFixed(2);
}

/**
 * Diferencia de un ajuste, en Decimal y con signo: el movimiento guarda el
 * valor absoluto y la nota deja el antes y el después. No se usa aritmética
 * de `number` para no arrastrar el error de los flotantes.
 */
export function computeAdjustmentDifference(
  previous: StockValue,
  target: StockValue,
): Prisma.Decimal {
  return toDecimal(target).minus(toDecimal(previous));
}

/**
 * Nota del historial: el "de X a Y" del ajuste siempre va, y lo que haya
 * escrito el usuario se agrega al final en vez de reemplazarlo.
 */
export function composeMovementNote(
  automaticNote: string | undefined,
  userNote?: string,
): string | undefined {
  const own = userNote?.trim();

  if (!automaticNote) {
    return own || undefined;
  }

  return own ? `${automaticNote} — ${own}` : automaticNote;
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
