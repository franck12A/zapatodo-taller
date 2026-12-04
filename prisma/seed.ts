/**
 * Seed de DEMO de Zapatodo Taller.
 *
 * Reglas de seguridad:
 * - Se niega a correr con NODE_ENV=production.
 * - Solo siembra sobre una base sin órdenes ni clientes. Si encuentra datos,
 *   aborta sin escribir nada en lugar de borrarlos: los datos del taller no se
 *   recrean nunca.
 * - Únicamente hace upsert de catálogo (usuario por email, tipos de arreglo e
 *   insumos por nombre), que no son datos operativos.
 * - Todos los datos son ficticios: nombres inventados y teléfonos de ejemplo.
 */
import { PrismaClient, type OrderStatus } from '@prisma/client';

import { hashPassword } from '../src/common/password';

const prisma = new PrismaClient();

const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

function abort(reason: string): never {
  console.error(`\n[seed] ${reason}\n`);
  process.exit(1);
}

const REPAIR_TYPES = [
  { name: 'Cambio de suela completa', defaultPrice: 32000 },
  { name: 'Cambio de taco', defaultPrice: 14000 },
  { name: 'Costura de corte', defaultPrice: 18000 },
  { name: 'Cambio de cierre', defaultPrice: 22000 },
  { name: 'Limpieza y lustrado', defaultPrice: 9000 },
] as const;

const SUPPLIES = [
  { name: 'Hilo encerado negro', unit: 'm', stock: '120.00', minStock: '40.00' },
  { name: 'Fana (media suela)', unit: 'u', stock: '18.00', minStock: '6.00' },
  { name: 'Suela de goma N°40', unit: 'u', stock: '9.00', minStock: '10.00' },
  { name: 'Cierre metálico 20 cm', unit: 'u', stock: '24.00', minStock: '12.00' },
  {
    name: 'Pegamento de contacto',
    unit: 'ml',
    stock: '850.00',
    minStock: '500.00',
  },
  { name: 'Clavos de zapatero', unit: 'u', stock: '180.00', minStock: '200.00' },
  { name: 'Plantilla de cuero', unit: 'u', stock: '14.00', minStock: '8.00' },
  {
    name: 'Crema de lustrar neutra',
    unit: 'ml',
    stock: '400.00',
    minStock: '250.00',
  },
] as const;

const CUSTOMERS = [
  { name: 'Ana Gómez', phone: '+5493514001001' },
  { name: 'Bruno Díaz', phone: '+5493514001002' },
  { name: 'Carla Ruiz', phone: '+5493514001003' },
  { name: 'Diego Sosa', phone: '+5493514001004' },
  { name: 'Elena Paz', phone: '+5493514001005' },
  { name: 'Facundo Molina', phone: '+5493514001006' },
] as const;

interface DemoOrder {
  customerIndex: number;
  repairType: string | null;
  description: string;
  price: number;
  deposit: number;
  status: OrderStatus;
  createdAt: Date;
  estimatedDate: Date | null;
  readyAt: Date | null;
  pickedUpAt: Date | null;
  notifiedAt: Date | null;
  history: { from: OrderStatus | null; to: OrderStatus; createdAt: Date }[];
}

const ORDERS: DemoOrder[] = [
  {
    customerIndex: 0,
    repairType: 'Cambio de suela completa',
    description: 'Zapatillas Topper con la suela despegada en ambos pies.',
    price: 32000,
    deposit: 10000,
    status: 'RECIBIDO',
    createdAt: daysAgo(2),
    estimatedDate: daysAgo(-5),
    readyAt: null,
    pickedUpAt: null,
    notifiedAt: null,
    history: [{ from: null, to: 'RECIBIDO', createdAt: daysAgo(2) }],
  },
  {
    customerIndex: 1,
    repairType: 'Costura de corte',
    description: 'Borcegos de cuero con la costura del talón abierta.',
    price: 18000,
    deposit: 0,
    status: 'EN_TRABAJO',
    createdAt: daysAgo(4),
    estimatedDate: daysAgo(-1),
    readyAt: null,
    pickedUpAt: null,
    notifiedAt: null,
    history: [
      { from: null, to: 'RECIBIDO', createdAt: daysAgo(4) },
      { from: 'RECIBIDO', to: 'EN_TRABAJO', createdAt: daysAgo(3) },
    ],
  },
  {
    customerIndex: 2,
    repairType: 'Cambio de taco',
    description: 'Botas de vestir, tacos gastados; cambiar ambos.',
    price: 14000,
    deposit: 5000,
    status: 'LISTO',
    createdAt: daysAgo(7),
    estimatedDate: daysAgo(1),
    readyAt: daysAgo(1),
    pickedUpAt: null,
    notifiedAt: daysAgo(1),
    history: [
      { from: null, to: 'RECIBIDO', createdAt: daysAgo(7) },
      { from: 'RECIBIDO', to: 'EN_TRABAJO', createdAt: daysAgo(5) },
      { from: 'EN_TRABAJO', to: 'LISTO', createdAt: daysAgo(1) },
    ],
  },
  {
    customerIndex: 3,
    repairType: 'Cambio de cierre',
    description: 'Botinetas con cierre roto; reemplazar el cierre completo.',
    price: 22000,
    deposit: 0,
    status: 'LISTO',
    createdAt: daysAgo(6),
    estimatedDate: daysAgo(1),
    readyAt: daysAgo(2),
    pickedUpAt: null,
    notifiedAt: null,
    history: [
      { from: null, to: 'RECIBIDO', createdAt: daysAgo(6) },
      { from: 'RECIBIDO', to: 'EN_TRABAJO', createdAt: daysAgo(4) },
      { from: 'EN_TRABAJO', to: 'LISTO', createdAt: daysAgo(2) },
    ],
  },
  {
    customerIndex: 4,
    repairType: 'Limpieza y lustrado',
    description: 'Zapatos de cuero negro para evento; limpieza y lustre.',
    price: 9000,
    deposit: 0,
    status: 'RETIRADO',
    createdAt: daysAgo(12),
    estimatedDate: daysAgo(6),
    readyAt: daysAgo(5),
    pickedUpAt: daysAgo(4),
    notifiedAt: daysAgo(5),
    history: [
      { from: null, to: 'RECIBIDO', createdAt: daysAgo(12) },
      { from: 'RECIBIDO', to: 'EN_TRABAJO', createdAt: daysAgo(9) },
      { from: 'EN_TRABAJO', to: 'LISTO', createdAt: daysAgo(5) },
      { from: 'LISTO', to: 'RETIRADO', createdAt: daysAgo(4) },
    ],
  },
  {
    customerIndex: 5,
    repairType: null,
    description: 'Zapatillas de running: el cliente canceló el ensanche.',
    price: 16000,
    deposit: 0,
    status: 'CANCELADO',
    createdAt: daysAgo(9),
    estimatedDate: daysAgo(3),
    readyAt: null,
    pickedUpAt: null,
    notifiedAt: null,
    history: [
      { from: null, to: 'RECIBIDO', createdAt: daysAgo(9) },
      { from: 'RECIBIDO', to: 'CANCELADO', createdAt: daysAgo(8) },
    ],
  },
];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    abort('NODE_ENV=production: el seed de demo no se ejecuta en producción.');
  }

  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    abort('Faltan SEED_ADMIN_EMAIL y/o SEED_ADMIN_PASSWORD en el entorno.');
  }

  const [orderCount, customerCount] = await Promise.all([
    prisma.order.count(),
    prisma.customer.count(),
  ]);

  if (orderCount > 0 || customerCount > 0) {
    abort(
      `La base ya tiene ${orderCount} orden(es) y ${customerCount} cliente(s). ` +
        'El seed de demo solo corre sobre una base vacía para no pisar datos reales. ' +
        'Usá una base nueva o vaciá "Order" y "Customer" a mano.',
    );
  }

  // 12 rondas por defecto (BCRYPT_ROUNDS); nunca menos en producción.
  const passwordHash = await hashPassword(password);

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash },
  });

  for (const repairType of REPAIR_TYPES) {
    await prisma.repairType.upsert({
      where: { name: repairType.name },
      update: { defaultPrice: repairType.defaultPrice },
      create: { name: repairType.name, defaultPrice: repairType.defaultPrice },
    });
  }

  for (const supply of SUPPLIES) {
    await prisma.supply.upsert({
      where: { name: supply.name },
      update: { unit: supply.unit, stock: supply.stock, minStock: supply.minStock },
      create: {
        name: supply.name,
        unit: supply.unit,
        stock: supply.stock,
        minStock: supply.minStock,
      },
    });
  }

  const repairTypes = await prisma.repairType.findMany();
  const repairTypeIdByName = new Map(
    repairTypes.map((repairType) => [repairType.name, repairType.id]),
  );

  const customerIds: string[] = [];

  for (const customer of CUSTOMERS) {
    const created = await prisma.customer.create({
      data: { name: customer.name, phone: customer.phone },
    });
    customerIds.push(created.id);
  }

  for (const order of ORDERS) {
    const customerId = customerIds[order.customerIndex];

    if (!customerId) {
      throw new Error(`Cliente de demo inexistente en el índice ${order.customerIndex}.`);
    }

    const repairTypeId = order.repairType
      ? repairTypeIdByName.get(order.repairType) ?? null
      : null;

    await prisma.order.create({
      data: {
        customerId,
        repairTypeId,
        description: order.description,
        price: order.price,
        deposit: order.deposit,
        status: order.status,
        estimatedDate: order.estimatedDate,
        notifiedAt: order.notifiedAt,
        createdAt: order.createdAt,
        readyAt: order.readyAt,
        pickedUpAt: order.pickedUpAt,
        history: {
          create: order.history.map((entry) => ({
            from: entry.from,
            to: entry.to,
            createdAt: entry.createdAt,
          })),
        },
      },
    });
  }

  console.log(
    `[seed] Listo: 1 usuario, ${REPAIR_TYPES.length} tipos de arreglo, ` +
      `${SUPPLIES.length} insumos, ${CUSTOMERS.length} clientes y ${ORDERS.length} órdenes.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('[seed] Falló:', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
