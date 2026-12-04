# zapatodo-taller

Sistema para taller de reparación de calzados.

## Puesta en marcha

```bash
cp .env.example .env      # completar credenciales y JWT_SECRET
npm install
docker compose up -d
npm run db:migrate
npm run db:seed           # solo sobre base vacía y nunca con NODE_ENV=production
npm run start:dev
```

## Interfaz web

La interfaz vive en `web/` (Vite + React) y consume esta misma API. En
desarrollo el servidor de Vite proxea `/api` a `http://localhost:3000`, así que
conviene tener el backend corriendo con `npm run start:dev`.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

Cada vista tiene su URL y aguanta un refresh o un link directo:
`/ordenes`, `/para-retirar`, `/insumos`, `/stock-bajo`. Cualquier otra ruta cae
en `/ordenes`.

La app es una **PWA instalable** (manifest, service worker y acceso offline del
shell). El service worker precachea solo los archivos estáticos: **las respuestas
de `/api` nunca se cachean**, para que el stock y las órdenes siempre sean frescos.
Para probarla hace falta el build de producción (`npm run preview`), porque en
desarrollo el service worker está desactivado.

Para generar el build estático: `npm run build` (queda en `web/dist`). Si la API
no se sirve bajo `/api`, se puede apuntar a otra URL con `VITE_API_URL`.

### íconos y tests

```bash
npm run icons      # regenera public/icons/*.png (script Node, sin dependencias)
npm test           # Vitest + Testing Library (router, cliente API y diálogos)
npm run typecheck
```

Los íconos salen de la misma marca que `public/favicon.svg`; si cambia la marca,
se toca `scripts/generate-icons.mjs` y se vuelve a correr `npm run icons`.

## Variables de entorno

| Variable | Obligatoria | Default | Para qué |
|---|---|---|---|
| `DATABASE_URL` | sí | — | conexión de Prisma |
| `JWT_SECRET` | sí (mín. 16 caracteres) | — | firma de los JWT; sin ella la app no arranca |
| `JWT_EXPIRES_IN` | no | `7d` | duración de la sesión (herramienta de un solo usuario) |
| `LOGIN_THROTTLE_LIMIT` | no | `5` | intentos de login por IP antes del 429 |
| `LOGIN_THROTTLE_TTL_MS` | no | `60000` | ventana del rate limit, en ms |
| `TRUST_PROXY` | no | `0` | `0`/`false` sin proxy, `1` un proxy, o el valor de Express (`loopback`, rangos) |
| `TEST_DATABASE_URL` | solo e2e | — | base aparte para los tests |

Todas las rutas salvo `POST /auth/login` exigen `Authorization: Bearer <token>`.

## Tests

```bash
npm test        # unitarios (transiciones, teléfonos, entorno)
npm run test:e2e
```

### Base de datos de tests

Los e2e **nunca** usan la base de desarrollo. `test/setup-e2e.ts` exige
`TEST_DATABASE_URL`, rechaza cualquier base cuyo nombre no termine en `_test` y
solo entonces pisa `DATABASE_URL`; además cada archivo limpia las tablas de
negocio en su `beforeAll` y la suite corre en serie (`--runInBand`).

1. Crear la base una sola vez:

   ```bash
   docker compose exec db psql -U zapatodo -d zapatodo -c 'CREATE DATABASE zapatodo_test;'
   ```

2. Apuntar `TEST_DATABASE_URL` a esa base en `.env` (ver `.env.example`).

3. Aplicar las migraciones a la base de test:

   ```bash
   DATABASE_URL="postgresql://zapatodo:clave@localhost:5432/zapatodo_test?schema=public" npm run db:deploy
   ```

   (o exportar `DATABASE_URL` antes de correr `npm run db:deploy`).

4. `npm run test:e2e`.
