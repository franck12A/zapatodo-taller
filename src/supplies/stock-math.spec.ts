import { Prisma } from '@prisma/client';

import {
  buildInactiveSupplyMessage,
  buildInsufficientStockMessage,
  composeMovementNote,
  computeAdjustmentDifference,
  formatAdjustmentNote,
  toStockDecimalString,
  toStockString,
} from './stock-math';

describe('stock math', () => {
  describe('toStockString', () => {
    it('deja siempre dos decimales, venga de Decimal, number o string', () => {
      expect(toStockString(new Prisma.Decimal('12'))).toBe('12.00');
      expect(toStockString(7.5)).toBe('7.50');
      expect(toStockString('0.25')).toBe('0.25');
    });
  });

  describe('toStockDecimalString', () => {
    it('redondea a centavos sin notación científica', () => {
      expect(toStockDecimalString(3)).toBe('3.00');
      expect(toStockDecimalString(0.1 + 0.2)).toBe('0.30');
    });
  });

  describe('computeAdjustmentDifference', () => {
    it('devuelve la diferencia cuando el ajuste sube el stock', () => {
      expect(computeAdjustmentDifference('9.00', '12.00').toFixed(2)).toBe(
        '3.00',
      );
    });

    it('devuelve la diferencia negativa cuando el ajuste baja el stock', () => {
      expect(computeAdjustmentDifference('8.00', '2.50').toFixed(2)).toBe(
        '-5.50',
      );
    });

    it('no arrastra decimales de más', () => {
      expect(computeAdjustmentDifference('0.10', '0.30').toFixed(2)).toBe(
        '0.20',
      );
      expect(computeAdjustmentDifference('1.05', '2.10').toFixed(2)).toBe(
        '1.05',
      );
    });

    it('devuelve 0 cuando el ajuste deja el stock igual', () => {
      expect(
        computeAdjustmentDifference(
          new Prisma.Decimal('4.25'),
          4.25,
        ).isZero(),
      ).toBe(true);
    });

    it('trabaja con Decimal: el error del float no aparece', () => {
      // Con number, 99999999.99 - 99999998.98 da 1.0099999904632568.
      expect(
        computeAdjustmentDifference('99999998.98', '99999999.99').toFixed(2),
      ).toBe('1.01');
    });
  });

  describe('composeMovementNote', () => {
    it('usa la nota automática cuando el usuario no escribió nada', () => {
      expect(composeMovementNote('Ajuste de 9.00 a 12.00')).toBe(
        'Ajuste de 9.00 a 12.00',
      );
    });

    it('agrega la nota del usuario al final, sin reemplazar la automática', () => {
      expect(
        composeMovementNote('Ajuste de 9.00 a 12.00', ' Recuento mensual '),
      ).toBe('Ajuste de 9.00 a 12.00 — Recuento mensual');
    });

    it('deja la nota del usuario cuando no hay automática', () => {
      expect(composeMovementNote(undefined, 'Compra')).toBe('Compra');
      expect(composeMovementNote(undefined, '   ')).toBeUndefined();
    });
  });

  describe('formatAdjustmentNote', () => {
    it('documenta el antes y el después del ajuste', () => {
      expect(formatAdjustmentNote('9', '12')).toBe('Ajuste de 9.00 a 12.00');
    });
  });

  describe('buildInactiveSupplyMessage', () => {
    it('nombra el insumo inactivo y qué hacer', () => {
      expect(buildInactiveSupplyMessage('Cera')).toBe(
        'El insumo "Cera" está inactivo: activalo antes de registrar movimientos.',
      );
    });
  });

  describe('buildInsufficientStockMessage', () => {
    it('dice cuánto hay, cuánto se pidió y en qué unidad', () => {
      const message = buildInsufficientStockMessage('Hilo negro', 'm', '3', '5.5');

      expect(message).toBe(
        'Stock insuficiente de "Hilo negro": hay 3.00 m y se intentaron sacar 5.50 m.',
      );
    });
  });
});
