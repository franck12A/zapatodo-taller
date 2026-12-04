import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, ApiError, onUnauthorized, setToken } from './api';

const fetchMock = vi.fn();

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('api', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    setToken(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hace login contra /auth/login y devuelve el cuerpo', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        accessToken: 'jwt',
        tokenType: 'Bearer',
        expiresIn: '7d',
        user: { email: 'taller@test.local' },
      }),
    );

    const response = await api.login('taller@test.local', 'secreto');

    expect(response.accessToken).toBe('jwt');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('un 401 sin token son credenciales inválidas, no sesión vencida', async () => {
    const handler = vi.fn();
    onUnauthorized(handler);
    fetchMock.mockResolvedValue(
      jsonResponse(401, { message: 'Email o contraseña incorrectos.' }),
    );

    await expect(api.login('a@b.c', 'mal')).rejects.toMatchObject({
      message: 'Email o contraseña incorrectos.',
      status: 401,
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it('un 401 con token avisa que la sesión venció', async () => {
    const handler = vi.fn();
    onUnauthorized(handler);
    setToken('jwt-vencido');
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Unauthorized' }));

    const error = await api.listSupplies().catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect((error as ApiError).message).toBe('Tu sesión venció. Entrá de nuevo.');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('traduce el 429 del rate limit a un mensaje claro', async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, {}));

    await expect(api.login('a@b.c', 'mal')).rejects.toMatchObject({
      message: 'Demasiados intentos. Esperá un minuto y volvé a probar.',
    });
  });

  it('avisa cuando no hay conexión con la API', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(api.listLowStock()).rejects.toMatchObject({
      status: 0,
      message: 'No se pudo conectar con el servidor. Revisá que la API esté corriendo.',
    });
  });
});
