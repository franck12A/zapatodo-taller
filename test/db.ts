import type { PrismaService } from '../src/prisma/prisma.service';

const TABLES = [
  'StockMovement',
  'Supply',
  'OrderStatusLog',
  'Order',
  'Customer',
  'RepairType',
  'User',
];

/**
 * Vacía las tablas de negocio de la base de test. La lista es una constante
 * del código (no hay input de usuario), por eso se usa $executeRawUnsafe.
 */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  const tableList = TABLES.map((table) => `"${table}"`).join(', ');
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`,
  );
}
