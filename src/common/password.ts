import { hash } from 'bcryptjs';

/** Rondas de bcrypt de producción: el costo no se baja por comodidad. */
export const DEFAULT_BCRYPT_ROUNDS = 12;

const MIN_BCRYPT_ROUNDS = 4;
const MAX_BCRYPT_ROUNDS = 15;

/**
 * Rondas de bcrypt configurables por entorno (`BCRYPT_ROUNDS`). Los e2e usan 4
 * para que el bootstrap no pague el costo completo; producción sigue en 12.
 * Un valor inválido vuelve al default en vez de debilitar los hashes.
 */
export function getBcryptRounds(): number {
  const raw = Number(process.env.BCRYPT_ROUNDS ?? DEFAULT_BCRYPT_ROUNDS);

  if (
    !Number.isInteger(raw) ||
    raw < MIN_BCRYPT_ROUNDS ||
    raw > MAX_BCRYPT_ROUNDS
  ) {
    return DEFAULT_BCRYPT_ROUNDS;
  }

  return raw;
}

/** Hash de contraseña con las rondas del entorno. */
export function hashPassword(password: string): Promise<string> {
  return hash(password, getBcryptRounds());
}
