/**
 * Setup de los tests e2e.
 *
 * Los e2e corren SIEMPRE contra una base aparte (zapatodo_test): este archivo
 * exige TEST_DATABASE_URL, rechaza cualquier base cuyo nombre no termine en
 * "_test" y solo entonces pisa DATABASE_URL. La base de desarrollo no se toca
 * ni por accidente.
 */
import { config as loadEnv } from 'dotenv';

loadEnv();

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error(
    'Falta TEST_DATABASE_URL. Ver README → "Base de datos de tests": ' +
      'creá la base zapatodo_test y apuntá TEST_DATABASE_URL ahí.',
  );
}

const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, '');

if (!databaseName.endsWith('_test')) {
  throw new Error(
    `Los e2e solo corren contra una base *_test (recibida: "${databaseName}"). ` +
      'Revisá TEST_DATABASE_URL.',
  );
}

process.env.DATABASE_URL = testDatabaseUrl;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'secreto-exclusivo-para-tests-e2e';
process.env.JWT_EXPIRES_IN ??= '7d';
// Rondas bajas: acá el hash solo tiene que verificar, no resistir fuerza bruta.
// Se fuerza para que el .env del desarrollador no vuelva lentos los e2e.
process.env.BCRYPT_ROUNDS = '4';
// Límite alto por defecto: el .env del desarrollador puede traer uno chico y
// hacer fallar logins válidos de los specs que no prueban el rate limit. El
// único spec que prueba el 429 (auth-rate-limit) se pone su propio límite
// chico antes de crear la app.
process.env.LOGIN_THROTTLE_LIMIT = '1000';
process.env.LOGIN_THROTTLE_TTL_MS = '60000';
