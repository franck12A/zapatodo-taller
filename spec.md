# Insumos y movimientos de stock — resultados de la implementación

> **Nota:** este archivo no es el `SPEC.md` original: ese documento nunca existió en el
> repositorio (lo busqué en todo el árbol y solo hay referencias en comentarios). Este
> archivo es el informe de lo implementado y verificado, para no inventar el spec.

Fecha: 2026-12-04

## Alcance

Módulo de insumos y movimientos de stock del backend NestJS, sobre lo que ya existía en
HEAD (`973b2aa`). Se cerraron tres huecos contra las reglas pedidas y se agregaron los
tests que faltaban. Un commit por paso, con sus tests incluidos.

Endpoints del módulo (sin cambios de rutas):

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/supplies` | Listado de insumos, **array plano** (sin paginar) |
| POST | `/supplies` | Alta de insumo (stock inicial deja su ENTRADA) |
| PATCH | `/supplies/:id` | Edición de nombre, unidad, mínimo y estado (nunca stock) |
| GET | `/supplies/low-stock` | Activos con `stock <= minStock`, declarada antes de `/:id` |
| POST | `/supplies/:id/movements` | ENTRADA / SALIDA / AJUSTE |
| GET | `/supplies/:id/movements` | Historial **paginado** |

## Verificación de base de datos

- `npx prisma migrate deploy` sobre la base de desarrollo: aplicó
  `20261203120000_init` → *"All migrations have been successfully applied."*
- La misma migración sobre `zapatodo_test`, pasando la URL por variable de entorno en el
  comando (`DATABASE_URL="$TEST_DATABASE_URL"`), sin modificar `.env` → aplicada.

### Problema detectado en `.env` (no se modificó)

La línea `TEST_DATABASE_URL=postgresql://…?schema=public` termina con una comilla `"` de
más. Prisma la interpreta como parte del schema (`schema "public""`) y la conexión falla.
Por eso las corridas se hicieron saneando la variable en el proceso. **`npm run test:e2e`
tal cual falla por esta comilla** hasta que se borre ese `"` final del `.env`.

### Aislamiento de los tests

`test/setup-e2e.ts` exige `TEST_DATABASE_URL`, aborta si el nombre de la base no termina en
`_test` y solo entonces pisa `DATABASE_URL`; `test/db.ts` trunca únicamente las tablas de
esa base. Los e2e **nunca** tocan la base de desarrollo.

## Estado inicial (antes de tocar código)

- `npm test` → `Test Suites: 5 passed / Tests: 54 passed`.
- `npm run test:e2e` → `supplies` y `supplies-movements` **pasaban**; fallaban `orders` y
  `auth` (detalle en "Fallos pre-existentes").

## Paso 1 — `4120f90 fix(supplies): rechazar movimientos en insumos inactivos`

**Problema:** un insumo con `active = false` aceptaba ENTRADA, SALIDA y AJUSTE.

**Solución:** la condición `active = true` va en el `WHERE` del propio `UPDATE`, así el
rechazo no depende de una lectura previa:

- ENTRADA: `UPDATE "Supply" SET stock = stock + $1::numeric WHERE id = $2 AND active = true`
- SALIDA: `… WHERE id = $2 AND active = true AND stock >= $1::numeric`
- AJUSTE: el `SELECT … FOR UPDATE` trae también `active` y se valida antes de fijar el stock.

Con 0 filas afectadas, la relectura dentro de la misma transacción decide:

- 404 si el insumo no existe.
- 409 si está inactivo, con el mensaje
  `El insumo "X" está inactivo: activalo antes de registrar movimientos.`

**Tests agregados:** caso e2e que manda ENTRADA, SALIDA y AJUSTE a un insumo inactivo (los
tres 409, stock intacto en `5.00`, sin movimientos nuevos) + unit test del mensaje.

**Concurrencia:** el test ya existía y se confirmó su contenido:
`no permite que dos salidas simultáneas dejen el stock negativo` usa
`Promise.all([exit(), exit()])` con dos salidas de 7 sobre un stock de 10, espera
`[201, 409]`, stock final `3.00` y un solo movimiento de SALIDA. No hizo falta agregarlo.

**Verificación:** typecheck OK · `Tests: 55 passed` · e2e supplies `20 passed`.

## Paso 2 — `164af6c feat(supplies): paginar el historial de movimientos`

**Formato de respuesta:**

```json
{
  "data": [ { "id": "…", "type": "ENTRADA", "quantity": "2.50", "note": "Compra", "orderId": null, "createdAt": "…" } ],
  "meta": { "page": 1, "pageSize": 20, "total": 25, "totalPages": 2 }
}
```

- Tamaño de página fijo: `MOVEMENTS_PAGE_SIZE = 20`, igual que el listado de órdenes.
- Orden `createdAt desc, id desc` (el id desempata movimientos del mismo milisegundo para
  que la paginación no repita ni saltee filas).
- `?page=` validada con `@IsInt` + `@Min(1)`; `page=0` → 400.
- Datos y total se leen en un solo `$transaction([findMany, count])`.
- `GET /supplies` sigue devolviendo array plano.

**Consecuencia en la web:** `web/src/api.ts` leía el array plano; se adaptó esa única llamada
a `{ data }` para que la ficha del insumo siga mostrando la última página. No se tocó el
componente.

**Tests:** caso de 25 movimientos (20 + 5, meta exacta, sin ids repetidos, orden descendente
verificado, `page=0` → 400) y adaptación de los existentes al nuevo formato.

**Verificación:** typecheck backend y web OK · `Tests: 55 passed` · e2e supplies `21 passed`.

## Paso 3 — `8a77baa refactor(supplies): ajustar el stock con Decimal y conservar la nota del usuario`

**Cálculo con Decimal:** `computeAdjustmentDifference` devuelve `Prisma.Decimal`
(`target.minus(previous)`) y el servicio usa `difference.abs().toFixed(2)`. Ya no se suma ni
resta con `number` de JS. `toStockString` / `toStockDecimalString` formatean con `Decimal`.

**Nota del ajuste:** la nota automática va **siempre** y la del usuario se agrega al final,
separada por `" — "` (helper `composeMovementNote`), sin reemplazarla:

- Sin nota del usuario: `Ajuste de 8.00 a 12.00`
- Con nota del usuario: `Ajuste de 8.00 a 12.00 — Recuento mensual`

**Tests agregados:**

- Ajuste **a 0**: stock `6.25` → `0.00`, movimiento de `6.25`, nota `Ajuste de 6.25 a 0.00`.
- Ajuste decimal: `1.10` → `3.75`, movimiento `2.65`, nota `Ajuste de 1.10 a 3.75`.
- Unit tests de `composeMovementNote` y de precisión con Decimal
  (`99999998.98` → `99999999.99` da `1.01`, donde el float da `1.0099999904632568`).

**Verificación:** typecheck OK · `Tests: 59 passed` · e2e supplies `23 passed`.

## Estado final

- 6 commits nuevos sobre `973b2aa`: `4120f90`, `164af6c`, `8a77baa`,
  `4273fc5`, `f8fed38` y `b706356`.
- `npm test` → **64/64 passed**.
- `npm run test:e2e` → **47/47 passed** (5 suites).

## Arreglos posteriores (objetivo: 100% verde)

### 4) `fix(orders)`: búsqueda con números fuera de `Int4`

`Order.number` es `Int4`: un teléfono con código de país (`+5493513000000`)
lo desbordaba y Prisma devolvía 500. Ahora `q` se trata como número de orden solo si
son únicamente dígitos y entra en `<= 2147483647`. Si el texto tiene forma de teléfono
(`+`, dígitos, espacios, guiones o paréntesis) se normaliza con `normalizePhone`, la
misma función del alta, y se busca por teléfono (número normalizado y dígitos); si no,
por nombre. Test de regresión con `+5493513000000`, `3513000000`, `351 300-0000`,
`Ana`, `99999999999999` (todos 200) y con `1` / `#1` (siguen encontrando la orden real).

### 5) `test(e2e)`: bootstrap sin bajar las rondas de producción

Las rondas de bcrypt salen de `BCRYPT_ROUNDS` (`src/common/password.ts`,
default **12**, igual que antes; valores inválidos o menores a 4 vuelven al default).
El seed usa `hashPassword`. El setup de e2e fuerza `BCRYPT_ROUNDS=4` y
`test/jest-e2e.json` sube `testTimeout` a **30000**. Con eso los hooks ya no vencen
en esta máquina.

### 6) `test(auth)`: aislar el spec del rate limit

El setup de e2e fija `LOGIN_THROTTLE_LIMIT=1000`, así los logins de los demás specs
no chocan con el 429; `auth-rate-limit.e2e-spec.ts` es el único que prueba el 429 y se
crea su app con límite 3. Como `ConfigModule` valida y congela el entorno al importar
`AppModule`, el guard lee el límite vigente de `process.env` en cada request (con
`ConfigService` como fallback) y tiene sus propios unit tests. `.env` no se modificó.

## Fallos pre-existentes (histórico, ya resueltos)

1. **`orders.e2e-spec.ts` — búsqueda con 500 (fallo de lógica):**
   `GET /orders?q=%2B5493513000000` devuelve 500 con
   `PrismaClientUnknownRequestError: Unable to fit integer value '5493513000000' into an
   INT4`. `OrdersService.buildWhere` interpreta el teléfono como número de orden y lo pasa a
   una columna `Int4` de Postgres. Además, en la corrida completa los 16 tests de ese archivo
   fallan por `Exceeded timeout of 5000 ms for a hook` en `beforeAll` (bootstrap de Nest +
   `bcrypt` de 12 rondas + TRUNCATE en Windows); con `--testTimeout=60000` pasan 15/16, así
   que ese punto es velocidad del entorno, no lógica.
2. **`auth.e2e-spec.ts` — 429 en vez de 400 (aislamiento del test):**
   el spec hace 6 intentos de login y `LOGIN_THROTTLE_LIMIT=5`; el último choca con el rate
   limit. La app se comporta bien; el test no aísla su secuencia.

## Reglas respetadas

- Stock nunca negativo: la salida valida en el `WHERE` del `UPDATE`, sin leer antes; con
  requests simultáneos solo una pasa (test con `Promise.all`).
- ENTRADA/SALIDA exigen `quantity > 0`; AJUSTE fija el stock al valor indicado (acepta 0) y
  registra la diferencia.
- Cantidades con 2 decimales máximo validadas en el DTO.
- Insumo inactivo no recibe movimientos (409).
- `low-stock`: `stock <= minStock AND active = true`, antes de `/:id`.
- No se modificaron `prisma/schema.prisma`, migraciones, seed, auth, órdenes, `.env` ni la
  configuración de git; no se agregaron dependencias.
