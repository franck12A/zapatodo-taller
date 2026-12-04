import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { MovementType } from '@prisma/client';
import request from 'supertest';

import { hashPassword } from '../src/common/password';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { resetDatabase } from './db';

const EMAIL = 'duenio@test.local';
const PASSWORD = 'secreto-de-test';

describe('Stock movements (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let hiloId: string;

  const authorized = () => ({ Authorization: `Bearer ${token}` });
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDatabase(prisma);

    await prisma.user.create({
      data: { email: EMAIL, passwordHash: await hashPassword(PASSWORD) },
    });

    const login = await request(server())
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);

    token = login.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('registra el stock inicial como una entrada del historial', async () => {
    const created = await request(server())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Hilo negro', unit: 'm', minStock: 5, stock: 10 })
      .expect(201);

    hiloId = created.body.id as string;

    expect(created.body.stock).toBe('10.00');

    const movements = await request(server())
      .get(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .expect(200);

    expect(movements.body.data).toHaveLength(1);
    expect(movements.body.meta).toMatchObject({ page: 1, total: 1 });
    expect(movements.body.data[0]).toMatchObject({
      type: MovementType.ENTRADA,
      quantity: '10.00',
      note: 'Stock inicial',
    });
  });

  it('suma una entrada al stock', async () => {
    const response = await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.ENTRADA, quantity: 2.5, note: 'Compra' })
      .expect(201);

    expect(response.body.supply.stock).toBe('12.50');
    expect(response.body.movement).toMatchObject({
      type: MovementType.ENTRADA,
      quantity: '2.50',
      note: 'Compra',
    });
  });

  it('rechaza una salida mayor al stock y no toca nada', async () => {
    const response = await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.SALIDA, quantity: 20 })
      .expect(409);

    expect(response.body.message).toBe(
      'Stock insuficiente de "Hilo negro": hay 12.50 m y se intentaron sacar 20.00 m.',
    );

    const supply = await prisma.supply.findUniqueOrThrow({
      where: { id: hiloId },
    });

    expect(supply.stock.toFixed(2)).toBe('12.50');
    expect(
      await prisma.stockMovement.count({
        where: { supplyId: hiloId, type: MovementType.SALIDA },
      }),
    ).toBe(0);
  });

  it('descuenta una salida dentro del stock', async () => {
    const response = await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.SALIDA, quantity: 2.5 })
      .expect(201);

    expect(response.body.supply.stock).toBe('10.00');
    expect(response.body.movement.quantity).toBe('2.50');
  });

  it('no permite que dos salidas simultáneas dejen el stock negativo', async () => {
    const created = await request(server())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Suela goma 40', unit: 'u', stock: 10 })
      .expect(201);

    const supplyId = created.body.id as string;
    const exit = () =>
      request(server())
        .post(`/supplies/${supplyId}/movements`)
        .set(authorized())
        .send({ type: MovementType.SALIDA, quantity: 7 });

    // Las dos piden 7 sobre un stock de 10: solo una puede pasar.
    const responses = await Promise.all([exit(), exit()]);
    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const supply = await prisma.supply.findUniqueOrThrow({
      where: { id: supplyId },
    });

    expect(supply.stock.toFixed(2)).toBe('3.00');
    expect(
      await prisma.stockMovement.count({
        where: { supplyId, type: MovementType.SALIDA },
      }),
    ).toBe(1);
  });

  it('rechaza ENTRADA, SALIDA y AJUSTE en un insumo inactivo', async () => {
    const created = await request(server())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Cera', unit: 'u', stock: 5, active: false })
      .expect(201);

    const supplyId = created.body.id as string;

    for (const payload of [
      { type: MovementType.ENTRADA, quantity: 1 },
      { type: MovementType.SALIDA, quantity: 1 },
      { type: MovementType.AJUSTE, stock: 2 },
    ]) {
      const response = await request(server())
        .post(`/supplies/${supplyId}/movements`)
        .set(authorized())
        .send(payload)
        .expect(409);

      expect(response.body.message).toBe(
        'El insumo "Cera" está inactivo: activalo antes de registrar movimientos.',
      );
    }

    const supply = await prisma.supply.findUniqueOrThrow({
      where: { id: supplyId },
    });

    // Sigue en 5 y solo tiene la ENTRADA del stock inicial.
    expect(supply.stock.toFixed(2)).toBe('5.00');
    expect(await prisma.stockMovement.count({ where: { supplyId } })).toBe(1);
  });

  it('ajusta el stock al valor pedido y registra la diferencia', async () => {
    const response = await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.AJUSTE, stock: 8 })
      .expect(201);

    expect(response.body.supply.stock).toBe('8.00');
    expect(response.body.movement).toMatchObject({
      type: MovementType.AJUSTE,
      quantity: '2.00',
      note: 'Ajuste de 10.00 a 8.00',
    });
  });

  it('registra la diferencia también cuando el ajuste sube el stock', async () => {
    const response = await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.AJUSTE, stock: 12, note: 'Recuento mensual' })
      .expect(201);

    expect(response.body.supply.stock).toBe('12.00');
    expect(response.body.movement).toMatchObject({
      quantity: '4.00',
      // La nota automática siempre va; la del usuario se agrega al final.
      note: 'Ajuste de 8.00 a 12.00 — Recuento mensual',
    });
  });

  it('ajusta el stock a cero y deja la diferencia completa', async () => {
    const created = await request(server())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Cordón fino', unit: 'm', stock: 6.25 })
      .expect(201);

    const response = await request(server())
      .post(`/supplies/${created.body.id}/movements`)
      .set(authorized())
      .send({ type: MovementType.AJUSTE, stock: 0 })
      .expect(201);

    expect(response.body.supply.stock).toBe('0.00');
    expect(response.body.movement).toMatchObject({
      type: MovementType.AJUSTE,
      quantity: '6.25',
      note: 'Ajuste de 6.25 a 0.00',
    });
  });

  it('ajusta a un valor con centavos sin perder precisión', async () => {
    const created = await request(server())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Remache', unit: 'u', stock: 1.1 })
      .expect(201);

    const response = await request(server())
      .post(`/supplies/${created.body.id}/movements`)
      .set(authorized())
      .send({ type: MovementType.AJUSTE, stock: 3.75 })
      .expect(201);

    expect(response.body.supply.stock).toBe('3.75');
    expect(response.body.movement).toMatchObject({
      quantity: '2.65',
      note: 'Ajuste de 1.10 a 3.75',
    });
  });

  it('acepta un pedido existente en el movimiento y rechaza uno inventado', async () => {
    const order = await request(server())
      .post('/orders')
      .set(authorized())
      .send({
        customer: { name: 'Ana Gómez', phone: '0351 15 300-0000' },
        description: 'Cambio de suela.',
        price: 30000,
      })
      .expect(201);

    const response = await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({
        type: MovementType.SALIDA,
        quantity: 1,
        orderId: order.body.id as string,
      })
      .expect(201);

    expect(response.body.movement.orderId).toBe(order.body.id);

    await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.SALIDA, quantity: 1, orderId: 'no-existe' })
      .expect(400);
  });

  it('rechaza movimientos con el payload del otro tipo', async () => {
    await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.AJUSTE, quantity: 3 })
      .expect(400);

    await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.SALIDA, stock: 3 })
      .expect(400);

    await request(server())
      .post(`/supplies/${hiloId}/movements`)
      .set(authorized())
      .send({ type: MovementType.SALIDA, quantity: 1.234 })
      .expect(400);
  });

  it('pagina el historial de a 20 movimientos, del más nuevo al más viejo', async () => {
    const created = await request(server())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Tachuela', unit: 'u' })
      .expect(201);

    const supplyId = created.body.id as string;

    for (let i = 1; i <= 25; i += 1) {
      await request(server())
        .post(`/supplies/${supplyId}/movements`)
        .set(authorized())
        .send({ type: MovementType.ENTRADA, quantity: 1, note: `Carga ${i}` })
        .expect(201);
    }

    const first = await request(server())
      .get(`/supplies/${supplyId}/movements`)
      .set(authorized())
      .expect(200);

    expect(first.body.data).toHaveLength(20);
    expect(first.body.meta).toEqual({
      page: 1,
      pageSize: 20,
      total: 25,
      totalPages: 2,
    });

    const timestamps = (first.body.data as { createdAt: string }[]).map(
      (movement) => Date.parse(movement.createdAt),
    );

    expect([...timestamps].sort((a, b) => b - a)).toEqual(timestamps);

    const second = await request(server())
      .get(`/supplies/${supplyId}/movements?page=2`)
      .set(authorized())
      .expect(200);

    expect(second.body.data).toHaveLength(5);
    expect(second.body.meta).toMatchObject({ page: 2, total: 25, totalPages: 2 });

    // Las dos páginas cubren el historial entero, sin repetir ni saltear.
    const ids = [
      ...(first.body.data as { id: string }[]),
      ...(second.body.data as { id: string }[]),
    ].map((movement) => movement.id);

    expect(new Set(ids).size).toBe(25);

    await request(server())
      .get(`/supplies/${supplyId}/movements?page=0`)
      .set(authorized())
      .expect(400);
  });

  it('devuelve 404 para un insumo inexistente', async () => {
    await request(server())
      .post('/supplies/no-existe/movements')
      .set(authorized())
      .send({ type: MovementType.ENTRADA, quantity: 1 })
      .expect(404);

    await request(server())
      .get('/supplies/no-existe/movements')
      .set(authorized())
      .expect(404);
  });
});
