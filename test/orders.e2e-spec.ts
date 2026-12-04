import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { OrderStatus } from '@prisma/client';
import request from 'supertest';

import { hashPassword } from '../src/common/password';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { resetDatabase } from './db';

const EMAIL = 'duenio@test.local';
const PASSWORD = 'secreto-de-test';

/** Mismo número escrito de tres formas distintas. */
const PHONE_NATIONAL = '0351 15 300-0000';
const PHONE_E164 = '+5493513000000';

describe('Orders (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let repairTypeId: string;
  let orderId: string;
  let customerId: string;

  const authorized = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDatabase(prisma);

    await prisma.user.create({
      data: { email: EMAIL, passwordHash: await hashPassword(PASSWORD) },
    });

    const repairType = await prisma.repairType.create({
      data: { name: 'Cambio de suela', defaultPrice: 30000 },
    });
    repairTypeId = repairType.id;

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);

    token = login.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('exige token en las rutas de órdenes', async () => {
    await request(app.getHttpServer()).get('/orders').expect(401);
  });

  it('crea la orden, registra el estado inicial y normaliza el teléfono', async () => {
    const response = await request(app.getHttpServer())
      .post('/orders')
      .set(authorized())
      .send({
        customer: { name: 'Ana Gómez', phone: PHONE_NATIONAL },
        repairTypeId,
        description: 'Zapatillas con la suela despegada.',
        price: 30000,
        deposit: 10000,
      })
      .expect(201);

    orderId = response.body.id as string;
    customerId = response.body.customer.id as string;

    expect(response.body.number).toBe(1);
    expect(response.body.status).toBe(OrderStatus.RECIBIDO);
    expect(response.body.customer.phone).toBe(PHONE_E164);
    expect(response.body.deposit).toBe(10000);
    expect(response.body.readyAt).toBeNull();
    expect(response.body.pickedUpAt).toBeNull();
    expect(response.body.history).toHaveLength(1);
    expect(response.body.history[0]).toMatchObject({
      from: null,
      to: OrderStatus.RECIBIDO,
    });
  });

  it('reutiliza el cliente cuando cambia el formato del mismo teléfono', async () => {
    const response = await request(app.getHttpServer())
      .post('/orders')
      .set(authorized())
      .send({
        customer: { name: 'Ana Gómez', phone: '+54 9 351 300-0000' },
        description: 'Botas para cambiar el taco.',
        price: 14000,
      })
      .expect(201);

    expect(response.body.customer.id).toBe(customerId);
    expect(await prisma.customer.count()).toBe(1);
  });

  it('rechaza seña mayor al precio', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .set(authorized())
      .send({
        customer: { name: 'Bruno Díaz', phone: '0351 15 400-0001' },
        description: 'Prueba de seña inválida.',
        price: 10000,
        deposit: 20000,
      })
      .expect(400);
  });

  it('rechaza propiedades desconocidas, incluido status', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .set(authorized())
      .send({
        customer: { name: 'Bruno Díaz', phone: '0351 15 400-0001' },
        description: 'Prueba de status en el body.',
        price: 10000,
        status: 'LISTO',
      })
      .expect(400);
  });

  it('rechaza un cambio de estado inválido con 409 y mensaje claro', async () => {
    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.LISTO })
      .expect(409);

    expect(response.body.message).toContain(
      'No se puede pasar la orden #1 de RECIBIDO a LISTO',
    );
    expect(response.body.message).toContain('EN_TRABAJO, CANCELADO');
  });

  it('avanza RECIBIDO → EN_TRABAJO y deja historial', async () => {
    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.EN_TRABAJO })
      .expect(200);

    expect(response.body.status).toBe(OrderStatus.EN_TRABAJO);
    expect(response.body.readyAt).toBeNull();
    expect(response.body.history).toHaveLength(2);
    expect(response.body.history[1]).toMatchObject({
      from: OrderStatus.RECIBIDO,
      to: OrderStatus.EN_TRABAJO,
    });
  });

  it('pasa a LISTO, setea readyAt y aparece en ready-pending', async () => {
    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.LISTO })
      .expect(200);

    expect(response.body.status).toBe(OrderStatus.LISTO);
    expect(response.body.readyAt).not.toBeNull();

    const pending = await request(app.getHttpServer())
      .get('/orders/ready-pending?days=0')
      .set(authorized())
      .expect(200);

    expect(pending.body).toHaveLength(1);
    expect(pending.body[0].id).toBe(orderId);
  });

  it('registra el aviso al cliente', async () => {
    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/notified`)
      .set(authorized())
      .expect(200);

    expect(response.body.notifiedAt).not.toBeNull();
  });

  it('al volver a EN_TRABAJO limpia readyAt y notifiedAt', async () => {
    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.EN_TRABAJO })
      .expect(200);

    expect(response.body.status).toBe(OrderStatus.EN_TRABAJO);
    expect(response.body.readyAt).toBeNull();
    expect(response.body.notifiedAt).toBeNull();
  });

  it('completa el flujo hasta RETIRADO con el historial entero', async () => {
    await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.LISTO })
      .expect(200);

    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.RETIRADO })
      .expect(200);

    expect(response.body.status).toBe(OrderStatus.RETIRADO);
    expect(response.body.pickedUpAt).not.toBeNull();
    expect(
      (response.body.history as { to: OrderStatus }[]).map((entry) => entry.to),
    ).toEqual([
      OrderStatus.RECIBIDO,
      OrderStatus.EN_TRABAJO,
      OrderStatus.LISTO,
      OrderStatus.EN_TRABAJO,
      OrderStatus.LISTO,
      OrderStatus.RETIRADO,
    ]);
  });

  it('no deja mover una orden retirada', async () => {
    const response = await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: OrderStatus.EN_TRABAJO })
      .expect(409);

    expect(response.body.message).toContain(
      'No se puede pasar la orden #1 de RETIRADO a EN_TRABAJO',
    );
  });

  it('lista con búsqueda por número, nombre y teléfono, y pagina', async () => {
    const byNumber = await request(app.getHttpServer())
      .get('/orders?q=1')
      .set(authorized())
      .expect(200);

    expect(byNumber.body.data).toHaveLength(1);
    expect(byNumber.body.data[0].id).toBe(orderId);
    expect(byNumber.body.meta).toMatchObject({ page: 1, total: 1 });

    // Nombre y teléfono son de Ana, que tiene dos órdenes cargadas.
    for (const q of ['Ana', '3000000', '+5493513000000']) {
      const found = await request(app.getHttpServer())
        .get(`/orders?q=${encodeURIComponent(q)}`)
        .set(authorized())
        .expect(200);

      expect(found.body.data).toHaveLength(2);
    }

    const byStatus = await request(app.getHttpServer())
      .get('/orders?status=RETIRADO')
      .set(authorized())
      .expect(200);

    expect(byStatus.body.data).toHaveLength(1);

    const emptyPage = await request(app.getHttpServer())
      .get('/orders?page=5')
      .set(authorized())
      .expect(200);

    expect(emptyPage.body.data).toHaveLength(0);
    expect(emptyPage.body.meta.total).toBe(2);
  });

  it('busca por teléfono aunque el número no entre en un Int4', async () => {
    // El teléfono con código de país superaba el rango de Order.number y
    // Prisma fallaba con "Unable to fit integer value ... into an INT4".
    for (const phone of ['+5493513000000', '3513000000', '351 300-0000']) {
      const response = await request(app.getHttpServer())
        .get(`/orders?q=${encodeURIComponent(phone)}`)
        .set(authorized())
        .expect(200);

      expect(response.body.meta.total).toBe(2);
    }

    // Un número enorme no es teléfono ni orden: 200 y vacío, nunca 500.
    const huge = await request(app.getHttpServer())
      .get(`/orders?q=${encodeURIComponent('99999999999999')}`)
      .set(authorized())
      .expect(200);

    expect(huge.body.data).toHaveLength(0);

    const byName = await request(app.getHttpServer())
      .get('/orders?q=Ana')
      .set(authorized())
      .expect(200);

    expect(byName.body.meta.total).toBe(2);

    // El número de orden real se sigue encontrando, con y sin "#".
    for (const q of ['1', '#1']) {
      const byNumber = await request(app.getHttpServer())
        .get(`/orders?q=${encodeURIComponent(q)}`)
        .set(authorized())
        .expect(200);

      expect(byNumber.body.meta.total).toBe(1);
      expect(byNumber.body.data[0].id).toBe(orderId);
    }
  });

  it('PATCH actualiza datos pero nunca el estado', async () => {
    const updated = await request(app.getHttpServer())
      .patch(`/orders/${orderId}`)
      .set(authorized())
      .send({ description: 'Suela cambiada y lustrada.' })
      .expect(200);

    expect(updated.body.description).toBe('Suela cambiada y lustrada.');

    await request(app.getHttpServer())
      .patch(`/orders/${orderId}`)
      .set(authorized())
      .send({ status: OrderStatus.CANCELADO })
      .expect(400);
  });

  it('devuelve 404 para una orden inexistente', async () => {
    await request(app.getHttpServer())
      .get('/orders/no-existe')
      .set(authorized())
      .expect(404);

    await request(app.getHttpServer())
      .post('/orders/no-existe/status')
      .set(authorized())
      .send({ to: OrderStatus.EN_TRABAJO })
      .expect(404);
  });

  it('rechaza un body de estado con un valor que no es del enum', async () => {
    await request(app.getHttpServer())
      .post(`/orders/${orderId}/status`)
      .set(authorized())
      .send({ to: 'ENTREGADO' })
      .expect(400);
  });
});
