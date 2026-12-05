/**
 * Exact integer minor-unit money utilities.
 * Never use binary floating point for stored financial math.
 * INR is proposed in ref/PROJECT_OVERVIEW.md and marked unconfirmed for production.
 */

export const PROPOSED_CURRENCY_CONFIG = {
  code: 'INR',
  locale: 'en-IN',
  minorUnitDigits: 2,
  confirmedForProduction: false,
};

export function assertSafeMinorUnits(amountMinor, label = 'amount') {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`${label} must be a safe integer in minor units, received ${amountMinor}`);
  }
  return amountMinor;
}

/**
 * Parses a decimal currency input string (e.g., "1499.50") into integer minor units
 * using exact string splitting rather than float multiplication.
 */
export function parseMajorToMinorUnits(input, minorUnitDigits = 2) {
  const raw = String(input ?? '').trim();
  if (!/^\d+(\.\d+)?$/.test(raw)) {
    return null;
  }
  const [wholePart, fracPart = ''] = raw.split('.');
  if (fracPart.length > minorUnitDigits) {
    return null;
  }
  const paddedFrac = fracPart.padEnd(minorUnitDigits, '0');
  const parsed = Number.parseInt(`${wholePart}${paddedFrac}`, 10);
  if (!Number.isSafeInteger(parsed)) {
    return null;
  }
  return parsed;
}

export function minorUnitsToMajorInput(amountMinor, minorUnitDigits = 2) {
  if (amountMinor === null || amountMinor === undefined || !Number.isSafeInteger(amountMinor)) {
    return '';
  }
  const divisor = 10 ** minorUnitDigits;
  return (amountMinor / divisor).toFixed(minorUnitDigits);
}

export function addMinorUnits(a, b) {
  return assertSafeMinorUnits(
    assertSafeMinorUnits(a, 'left') + assertSafeMinorUnits(b, 'right'),
    'sum',
  );
}

export function subtractMinorUnits(a, b) {
  return assertSafeMinorUnits(
    assertSafeMinorUnits(a, 'left') - assertSafeMinorUnits(b, 'right'),
    'difference',
  );
}

export function multiplyMinorUnits(unitPriceMinor, quantity) {
  assertSafeMinorUnits(unitPriceMinor, 'unitPriceMinor');
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new RangeError(`quantity must be a non-negative safe integer, received ${quantity}`);
  }
  return assertSafeMinorUnits(unitPriceMinor * quantity, 'lineTotal');
}

export function formatMoney(amountMinor, config = PROPOSED_CURRENCY_CONFIG) {
  assertSafeMinorUnits(amountMinor, 'amountMinor');
  const divisor = 10 ** config.minorUnitDigits;
  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.code,
    minimumFractionDigits: config.minorUnitDigits,
    maximumFractionDigits: config.minorUnitDigits,
  }).format(amountMinor / divisor);
}
