import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';

import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { resetDatabase } from './db';

/**
 * Archivo aparte a propósito: cada app tiene su propia instancia del guard de
 * rate limit, así el contador de este test no comparte estado con los demás.
 */
describe('Rate limit del login (e2e)', () => {
  let app: INestApplication;
  let limit: number;

  beforeAll(async () => {
    // Su propia app y su propio límite chico: el 429 queda determinista y no
    // depende del límite alto que el setup deja para el resto de los e2e.
    process.env.LOGIN_THROTTLE_LIMIT = '3';
    process.env.LOGIN_THROTTLE_TTL_MS = '60000';

    app = await createTestApp();
    await resetDatabase(app.get(PrismaService));
    limit = Number(process.env.LOGIN_THROTTLE_LIMIT);
  });

  afterAll(async () => {
    await app.close();
  });

  it('bloquea con 429 después de demasiados intentos fallidos', async () => {
    const credentials = { email: 'nadie@test.local', password: 'incorrecta' };

    for (let attempt = 0; attempt < limit; attempt += 1) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send(credentials)
        .expect(401);
    }

    const blocked = await request(app.getHttpServer())
      .post('/auth/login')
      .send(credentials)
      .expect(429);

    expect(blocked.body.message).toContain('Demasiados intentos de login');
  });
});
