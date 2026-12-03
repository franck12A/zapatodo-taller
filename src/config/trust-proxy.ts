/** Valores que acepta Express en `app.set('trust proxy', ...)`. */
export type TrustProxySetting = false | true | number | string;

/**
 * Interpreta TRUST_PROXY:
 * - vacío, "0" o "false"  -> deshabilitado (default: no confiar en proxies)
 * - "true"                -> confiar en todos los saltos
 * - entero (p. ej. "1")   -> cantidad de proxies de confianza
 * - cualquier otro texto  -> se pasa tal cual a Express ("loopback", "10.0.0.0/8")
 */
export function parseTrustProxy(raw: string | undefined): TrustProxySetting {
  const value = (raw ?? '').trim();

  if (value === '' || value === '0' || value.toLowerCase() === 'false') {
    return false;
  }

  if (value.toLowerCase() === 'true') {
    return true;
  }

  if (/^\d+$/.test(value)) {
    return Number(value);
  }

  return value;
}
