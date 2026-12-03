/** Largo mínimo aceptable para el secreto de firma de los JWT. */
const MIN_JWT_SECRET_LENGTH = 16;

const DEFAULT_JWT_EXPIRES_IN = '7d';
const DEFAULT_LOGIN_THROTTLE_LIMIT = 5;
const DEFAULT_LOGIN_THROTTLE_TTL_MS = 60_000;

function toPositiveInt(
  raw: unknown,
  fallback: number,
  name: string,
  errors: string[],
): number {
  if (raw === undefined || raw === null || raw === '') {
    return fallback;
  }

  const value = Number(raw);

  if (!Number.isInteger(value) || value <= 0) {
    errors.push(`${name} debe ser un entero mayor que 0 (recibido: "${String(raw)}").`);
    return fallback;
  }

  return value;
}

/**
 * Validación de entorno que corre al arrancar (ConfigModule `validate`).
 * Falla rápido y con mensaje explícito en lugar de arrancar con un secreto
 * por defecto: un JWT_SECRET débil o ausente es un agujero de seguridad.
 * También normaliza los valores numéricos que vienen como string de process.env.
 */
export function validateEnv(raw: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];
  const env: Record<string, unknown> = { ...raw };

  const jwtSecret = typeof raw.JWT_SECRET === 'string' ? raw.JWT_SECRET.trim() : '';

  if (jwtSecret.length === 0) {
    errors.push('JWT_SECRET es obligatorio. Definilo en .env (ver .env.example).');
  } else if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    errors.push(
      `JWT_SECRET debe tener al menos ${MIN_JWT_SECRET_LENGTH} caracteres.`,
    );
  }

  env.JWT_SECRET = jwtSecret;

  env.JWT_EXPIRES_IN =
    typeof raw.JWT_EXPIRES_IN === 'string' && raw.JWT_EXPIRES_IN.trim() !== ''
      ? raw.JWT_EXPIRES_IN.trim()
      : DEFAULT_JWT_EXPIRES_IN;

  env.LOGIN_THROTTLE_LIMIT = toPositiveInt(
    raw.LOGIN_THROTTLE_LIMIT,
    DEFAULT_LOGIN_THROTTLE_LIMIT,
    'LOGIN_THROTTLE_LIMIT',
    errors,
  );

  env.LOGIN_THROTTLE_TTL_MS = toPositiveInt(
    raw.LOGIN_THROTTLE_TTL_MS,
    DEFAULT_LOGIN_THROTTLE_TTL_MS,
    'LOGIN_THROTTLE_TTL_MS',
    errors,
  );

  if (errors.length > 0) {
    throw new Error(`Configuración inválida:\n- ${errors.join('\n- ')}`);
  }

  return env;
}
