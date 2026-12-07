import { assertSafeMinorUnits, multiplyMinorUnits } from './money';

/**
 * Exact half-up integer division: round(numerator / denominator) without float drift.
 */
export function roundHalfUpDiv(numerator, denominator) {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator <= 0) {
    throw new RangeError(`Invalid integer division arguments: ${numerator} / ${denominator}`);
  }
  const sign = numerator < 0 ? -1 : 1;
  const absNum = Math.abs(numerator);
  return sign * Math.floor((absNum + Math.floor(denominator / 2)) / denominator);
}

export function normalizeStateName(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function allocateDiscountProportionally(lineTotals, totalDiscountMinor) {
  const safeDiscount = Math.max(0, assertSafeMinorUnits(totalDiscountMinor, 'orderDiscountMinor'));
  const subtotal = lineTotals.reduce((acc, v) => acc + v, 0);
  if (subtotal <= 0 || safeDiscount === 0) {
    return lineTotals.map(() => 0);
  }
  const cappedDiscount = Math.min(subtotal, safeDiscount);
  const allocations = lineTotals.map((lineTotal) =>
    Math.floor((lineTotal * cappedDiscount) / subtotal),
  );
  let remainder = cappedDiscount - allocations.reduce((acc, v) => acc + v, 0);
  for (let i = allocations.length - 1; i >= 0 && remainder > 0; i -= 1) {
    const headroom = lineTotals[i] - allocations[i];
    if (headroom > 0) {
      const add = Math.min(headroom, remainder);
      allocations[i] += add;
      remainder -= add;
    }
  }
  return allocations;
}

function splitGst(taxMinor, isIntraState) {
  if (taxMinor <= 0) {
    return { cgstMinor: 0, sgstMinor: 0, igstMinor: 0 };
  }
  if (isIntraState) {
    const cgstMinor = Math.floor(taxMinor / 2);
    const sgstMinor = taxMinor - cgstMinor;
    return { cgstMinor, sgstMinor, igstMinor: 0 };
  }
  return { cgstMinor: 0, sgstMinor: 0, igstMinor: taxMinor };
}

/**
 * Authoritative integer-paise pricing, discount, shipping, and configurable GST calculator.
 * Never activates GST unless taxConfig.enabled && taxConfig.isGstRegistered are explicitly true.
 */
export function calculateOrderTotals({
  lines = [],
  orderDiscountMinor = 0,
  giftPackagingMinor = 0,
  shippingConfig = {},
  taxConfig = {},
  shipToState = '',
  isCod = false,
}) {
  const normalizedLines = lines.map((line, index) => {
    const qty = Number(line.quantity);
    if (!Number.isSafeInteger(qty) || qty <= 0) {
      throw new RangeError(`Line ${index} quantity must be a positive integer`);
    }
    const unitPriceMinor = assertSafeMinorUnits(
      line.unitPriceMinor,
      `line[${index}].unitPriceMinor`,
    );
    const grossLineMinor = multiplyMinorUnits(unitPriceMinor, qty);
    return {
      ...line,
      quantity: qty,
      unitPriceMinor,
      grossLineMinor,
    };
  });

  const subtotalMinor = normalizedLines.reduce((sum, l) => sum + l.grossLineMinor, 0);
  const lineDiscounts = allocateDiscountProportionally(
    normalizedLines.map((l) => l.grossLineMinor),
    orderDiscountMinor,
  );
  const discountMinor = lineDiscounts.reduce((sum, d) => sum + d, 0);

  // Shipping calculation (only when explicitly enabled by owner)
  let shippingMinor = 0;
  if (shippingConfig?.enabled) {
    const flatRate = assertSafeMinorUnits(shippingConfig.flatRateMinor ?? 0, 'flatRateMinor');
    const freeThreshold =
      shippingConfig.freeShippingThresholdMinor !== null &&
      shippingConfig.freeShippingThresholdMinor !== undefined
        ? assertSafeMinorUnits(shippingConfig.freeShippingThresholdMinor, 'freeThreshold')
        : null;
    const netMerchandise = Math.max(0, subtotalMinor - discountMinor);
    shippingMinor = freeThreshold !== null && netMerchandise >= freeThreshold ? 0 : flatRate;
    if (isCod && shippingConfig.codAllowed && shippingConfig.codFeeMinor) {
      shippingMinor += assertSafeMinorUnits(shippingConfig.codFeeMinor, 'codFeeMinor');
    }
  }

  const safeGiftMinor = assertSafeMinorUnits(giftPackagingMinor, 'giftPackagingMinor');
  const taxActive = Boolean(taxConfig?.enabled && taxConfig?.isGstRegistered);
  const pricingMode = taxConfig?.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const defaultRateBps = Number.isSafeInteger(taxConfig?.defaultRateBps)
    ? taxConfig.defaultRateBps
    : 0;
  const isIntraState =
    Boolean(taxConfig?.registrationState) &&
    normalizeStateName(shipToState) === normalizeStateName(taxConfig.registrationState);

  let totalTaxMinor = 0;
  let totalCgstMinor = 0;
  let totalSgstMinor = 0;
  let totalIgstMinor = 0;
  let totalTaxableMinor = 0;

  const computedLines = normalizedLines.map((line, index) => {
    const lineDiscountMinor = lineDiscounts[index];
    const netAfterDiscount = Math.max(0, line.grossLineMinor - lineDiscountMinor);
    const rateBps =
      taxActive && Number.isSafeInteger(line.taxRateBps)
        ? line.taxRateBps
        : taxActive
          ? defaultRateBps
          : 0;

    let taxableMinor = netAfterDiscount;
    let lineTaxMinor = 0;
    let lineTotalMinor = netAfterDiscount;

    if (taxActive && rateBps > 0) {
      if (pricingMode === 'inclusive') {
        taxableMinor = roundHalfUpDiv(netAfterDiscount * 10000, 10000 + rateBps);
        lineTaxMinor = netAfterDiscount - taxableMinor;
        lineTotalMinor = netAfterDiscount;
      } else {
        taxableMinor = netAfterDiscount;
        lineTaxMinor = roundHalfUpDiv(taxableMinor * rateBps, 10000);
        lineTotalMinor = taxableMinor + lineTaxMinor;
      }
    }

    const split = splitGst(lineTaxMinor, isIntraState);
    totalTaxableMinor += taxableMinor;
    totalTaxMinor += lineTaxMinor;
    totalCgstMinor += split.cgstMinor;
    totalSgstMinor += split.sgstMinor;
    totalIgstMinor += split.igstMinor;

    return {
      ...line,
      lineDiscountMinor,
      taxableMinor,
      taxRateBps: rateBps,
      lineTaxMinor,
      ...split,
      lineTotalMinor,
    };
  });

  // Optional shipping tax (only when owner & accountant explicitly enable shippingTaxable)
  let shippingTaxMinor = 0;
  if (taxActive && taxConfig?.shippingTaxable && shippingMinor > 0 && defaultRateBps > 0) {
    if (pricingMode === 'inclusive') {
      const shipTaxable = roundHalfUpDiv(shippingMinor * 10000, 10000 + defaultRateBps);
      shippingTaxMinor = shippingMinor - shipTaxable;
    } else {
      shippingTaxMinor = roundHalfUpDiv(shippingMinor * defaultRateBps, 10000);
    }
    const shipSplit = splitGst(shippingTaxMinor, isIntraState);
    totalTaxMinor += shippingTaxMinor;
    totalCgstMinor += shipSplit.cgstMinor;
    totalSgstMinor += shipSplit.sgstMinor;
    totalIgstMinor += shipSplit.igstMinor;
  }

  const linesTotal = computedLines.reduce((sum, l) => sum + l.lineTotalMinor, 0);
  const shippingGrossAdd =
    pricingMode === 'inclusive' ? shippingMinor : shippingMinor + shippingTaxMinor;
  const totalMinor = linesTotal + shippingGrossAdd + safeGiftMinor;

  return {
    subtotalMinor,
    discountMinor,
    giftPackagingMinor: safeGiftMinor,
    shippingMinor,
    shippingTaxMinor,
    taxableMinor: totalTaxableMinor,
    taxMinor: totalTaxMinor,
    cgstMinor: totalCgstMinor,
    sgstMinor: totalSgstMinor,
    igstMinor: totalIgstMinor,
    totalMinor,
    taxSnapshot: {
      tax_active: taxActive,
      pricing_mode: pricingMode,
      supply_type: taxActive ? (isIntraState ? 'intra_state' : 'inter_state') : 'unconfigured',
      registration_state: taxConfig?.registrationState || null,
      ship_to_state: shipToState || null,
      cgst_minor: totalCgstMinor,
      sgst_minor: totalSgstMinor,
      igst_minor: totalIgstMinor,
      total_tax_minor: totalTaxMinor,
    },
    lines: computedLines,
  };
}
