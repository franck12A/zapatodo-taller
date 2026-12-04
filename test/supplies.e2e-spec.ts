import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';

import { hashPassword } from '../src/common/password';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { resetDatabase } from './db';

const EMAIL = 'duenio@test.local';
const PASSWORD = 'secreto-de-test';

describe('Supplies (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let supplyId: string;

  const authorized = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDatabase(prisma);

    await prisma.user.create({
      data: { email: EMAIL, passwordHash: await hashPassword(PASSWORD) },
    });

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);

    token = login.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('exige token en las rutas de insumos', async () => {
    await request(app.getHttpServer()).get('/supplies').expect(401);

    await request(app.getHttpServer())
      .post('/supplies')
      .send({ name: 'Hilo negro', unit: 'm' })
      .expect(401);
  });

  it('da de alta un insumo con stock en cero', async () => {
    const response = await request(app.getHttpServer())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Hilo negro', unit: 'm', minStock: 5 })
      .expect(201);

    supplyId = response.body.id as string;

    expect(response.body).toMatchObject({
      name: 'Hilo negro',
      unit: 'm',
      stock: '0.00',
      minStock: '5.00',
      active: true,
    });
  });

  it('rechaza un nombre repetido', async () => {
    const response = await request(app.getHttpServer())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Hilo negro', unit: 'u' })
      .expect(409);

    expect(response.body.message).toContain(
      'Ya existe un insumo con el nombre "Hilo negro"',
    );
  });

  it('rechaza un insumo sin nombre o sin unidad', async () => {
    await request(app.getHttpServer())
      .post('/supplies')
      .set(authorized())
      .send({ unit: 'm' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Fana' })
      .expect(400);
  });

  it('lista los insumos ordenados por nombre', async () => {
    await request(app.getHttpServer())
      .post('/supplies')
      .set(authorized())
      .send({ name: 'Fana', unit: 'u' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/supplies')
      .set(authorized())
      .expect(200);

    expect(
      (response.body as { name: string }[]).map((supply) => supply.name),
    ).toEqual(['Fana', 'Hilo negro']);
  });

  it('actualiza los datos del insumo pero nunca el stock', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/supplies/${supplyId}`)
      .set(authorized())
      .send({ name: 'Hilo negro 40', minStock: 2 })
      .expect(200);

    expect(response.body).toMatchObject({
      name: 'Hilo negro 40',
      minStock: '2.00',
      stock: '0.00',
    });

    await request(app.getHttpServer())
      .patch(`/supplies/${supplyId}`)
      .set(authorized())
      .send({ stock: 99 })
      .expect(400);
  });

  it('devuelve 404 al actualizar un insumo inexistente', async () => {
    await request(app.getHttpServer())
      .patch('/supplies/no-existe')
      .set(authorized())
      .send({ minStock: 1 })
      .expect(404);
  });

  it('filtra el listado por estado', async () => {
    const inactive = await request(app.getHttpServer())
      .get('/supplies?active=false')
      .set(authorized())
      .expect(200);

    expect(inactive.body).toHaveLength(0);

    const active = await request(app.getHttpServer())
      .get('/supplies?active=true')
      .set(authorized())
      .expect(200);

    expect(active.body).toHaveLength(2);
  });

  it('lista solo los insumos activos con stock bajo', async () => {
    // Apaga los insumos de las pruebas anteriores para aislar la alerta.
    const existing = await request(app.getHttpServer())
      .get('/supplies')
      .set(authorized())
      .expect(200);

    for (const supply of existing.body as { id: string }[]) {
      await request(app.getHttpServer())
        .patch(`/supplies/${supply.id}`)
        .set(authorized())
        .send({ active: false })
        .expect(200);
    }

    const supplies = [
      // En el mínimo justo: entra en la alerta.
      { name: 'Cordón', unit: 'm', stock: 1, minStock: 1 },
      // Sin stock y con mínimo: entra.
      { name: 'Suela goma 40', unit: 'u', stock: 0, minStock: 3 },
      // Por encima del mínimo: no entra.
      { name: 'Fábrica de cuero', unit: 'm', stock: 10, minStock: 2 },
      // Inactivo: no entra aunque esté bajo.
      { name: 'Cera', unit: 'u', stock: 0, minStock: 5, active: false },
    ];

    for (const supply of supplies) {
      await request(app.getHttpServer())
        .post('/supplies')
        .set(authorized())
        .send(supply)
        .expect(201);
    }

    const response = await request(app.getHttpServer())
      .get('/supplies/low-stock')
      .set(authorized())
      .expect(200);

    expect(
      (response.body as { name: string; active: boolean }[]).map(
        (supply) => supply.name,
      ),
    ).toEqual(['Cordón', 'Suela goma 40']);

    expect(
      (response.body as { active: boolean }[]).every((supply) => supply.active),
    ).toBe(true);
  });
});
