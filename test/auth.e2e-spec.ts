import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';

import { hashPassword } from '../src/common/password';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { resetDatabase } from './db';

const EMAIL = 'duenio@test.local';
const PASSWORD = 'secreto-de-test';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await resetDatabase(prisma);

    await prisma.user.create({
      data: { email: EMAIL, passwordHash: await hashPassword(PASSWORD) },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('devuelve un JWT con credenciales válidas', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(200);

    expect(typeof response.body.accessToken).toBe('string');
    expect(response.body.accessToken.split('.')).toHaveLength(3);
    expect(response.body.tokenType).toBe('Bearer');
    expect(response.body.expiresIn).toBe('7d');
    expect(response.body.user).toEqual({ email: EMAIL });
  });

  it('normaliza el email a minúsculas', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL.toUpperCase(), password: PASSWORD })
      .expect(200);
  });

  it('rechaza contraseña incorrecta con 401', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL, password: 'otra-cosa' })
      .expect(401);

    expect(response.body.message).toBe('Email o contraseña incorrectos.');
  });

  it('responde lo mismo para un email inexistente', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'nadie@test.local', password: PASSWORD })
      .expect(401);

    expect(response.body.message).toBe('Email o contraseña incorrectos.');
  });

  it('rechaza propiedades no declaradas en el body', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: EMAIL, password: PASSWORD, admin: true })
      .expect(400);
  });

  it('rechaza un email con formato inválido', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'no-es-un-email', password: PASSWORD })
      .expect(400);
  });
});
