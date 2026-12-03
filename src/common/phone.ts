const ARGENTINA = '54';
const ARGENTINA_MOBILE = '9';
const MOBILE_MARKER = '15';
const E164_MIN_DIGITS = 8;
const E164_MAX_DIGITS = 15;

function isE164Length(digits: string): boolean {
  return (
    digits.length >= E164_MIN_DIGITS && digits.length <= E164_MAX_DIGITS
  );
}

/** Área (2 a 4 dígitos) + número, ya sin 0 ni 15. */
function splitAreaCodeAndSubscriber(national: string): string | null {
  if (national.length === 10) {
    return national;
  }

  // En el formato nacional el 15 va después del código de área: "0351 15 300-0000".
  // Se busca la primera posición que deje un área de 2-4 dígitos y un abonado
  // de 6-8 dígitos.
  for (let areaLength = 2; areaLength <= 4; areaLength += 1) {
    if (!national.startsWith(MOBILE_MARKER, areaLength)) {
      continue;
    }

    const area = national.slice(0, areaLength);
    const subscriber = national.slice(areaLength + MOBILE_MARKER.length);

    if (subscriber.length >= 6 && subscriber.length <= 8) {
      return `${area}${subscriber}`;
    }
  }

  return null;
}

/** Parte argentina con formato internacional: 9 + área + número. */
function normalizeArgentineInternational(afterCountryCode: string): string | null {
  let rest = afterCountryCode;

  if (rest.startsWith(ARGENTINA_MOBILE)) {
    rest = rest.slice(ARGENTINA_MOBILE.length);
  }

  rest = rest.replace(/^0+/, '');

  return rest.length === 10 ? `+${ARGENTINA}${ARGENTINA_MOBILE}${rest}` : null;
}

/** Parte argentina en formato nacional: 0 + área + 15 + número. */
function normalizeArgentineNational(nationalWithZeros: string): string | null {
  const national = nationalWithZeros.replace(/^0+/, '');
  const areaAndSubscriber = splitAreaCodeAndSubscriber(national);

  return areaAndSubscriber === null
    ? null
    : `+${ARGENTINA}${ARGENTINA_MOBILE}${areaAndSubscriber}`;
}

/**
 * Normaliza un teléfono a E.164 (`+5493513000000`).
 *
 * Acepta:
 * - formato nacional argentino: `0351 15 300-0000`, `3513000000`, `0351 422-2222`
 * - formato internacional argentino: `+54 9 351 300-0000`, `5493513000000`
 * - cualquier otro país con `+`: `+1 202 555 0143` se devuelve tal cual
 *
 * Devuelve null si no se puede interpretar (el caller responde 400).
 */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();

  if (trimmed === '') {
    return null;
  }

  const digits = trimmed.replace(/\D/g, '');

  if (digits === '') {
    return null;
  }

  if (trimmed.startsWith('+')) {
    if (!digits.startsWith(ARGENTINA)) {
      return isE164Length(digits) ? `+${digits}` : null;
    }

    return normalizeArgentineInternational(digits.slice(ARGENTINA.length));
  }

  if (digits.startsWith(ARGENTINA) && digits.length >= 11) {
    return normalizeArgentineInternational(digits.slice(ARGENTINA.length));
  }

  return normalizeArgentineNational(digits);
}
