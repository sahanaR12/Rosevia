export function roundHalfUpDiv(numerator: number, denominator: number): number {
  const sign = numerator < 0 ? -1 : 1;
  const absNum = Math.abs(numerator);
  return sign * Math.floor((absNum + Math.floor(denominator / 2)) / denominator);
}

function normalizeStateName(value: string): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function allocateDiscountProportionally(
  lineTotals: number[],
  totalDiscountMinor: number,
): number[] {
  const safeDiscount = Math.max(0, totalDiscountMinor);
  const subtotal = lineTotals.reduce((acc, v) => acc + v, 0);
  if (subtotal <= 0 || safeDiscount === 0) return lineTotals.map(() => 0);
  const capped = Math.min(subtotal, safeDiscount);
  const allocations = lineTotals.map((t) => Math.floor((t * capped) / subtotal));
  let remainder = capped - allocations.reduce((acc, v) => acc + v, 0);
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

export interface PricingLineInput {
  variantId: string;
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  unitPriceMinor: number;
  mrpMinor?: number | null;
  taxRateBps?: number | null;
  hsnCode?: string | null;
}

export function calculateAuthoritativeTotals(params: {
  lines: PricingLineInput[];
  orderDiscountMinor: number;
  shippingConfig?: {
    enabled?: boolean;
    flatRateMinor?: number;
    freeShippingThresholdMinor?: number | null;
  };
  taxConfig?: {
    enabled?: boolean;
    isGstRegistered?: boolean;
    registrationState?: string | null;
    pricingMode?: 'inclusive' | 'exclusive';
    defaultRateBps?: number | null;
    shippingTaxable?: boolean;
  };
  shipToState?: string;
}) {
  const {
    lines,
    orderDiscountMinor,
    shippingConfig = {},
    taxConfig = {},
    shipToState = '',
  } = params;
  const lineGrosses = lines.map((l) => l.unitPriceMinor * l.quantity);
  const subtotalMinor = lineGrosses.reduce((a, b) => a + b, 0);
  const lineDiscounts = allocateDiscountProportionally(lineGrosses, orderDiscountMinor);
  const discountMinor = lineDiscounts.reduce((a, b) => a + b, 0);

  let shippingMinor = 0;
  if (shippingConfig.enabled) {
    const flatRate = shippingConfig.flatRateMinor ?? 0;
    const threshold = shippingConfig.freeShippingThresholdMinor;
    const netMerch = Math.max(0, subtotalMinor - discountMinor);
    shippingMinor =
      threshold !== null && threshold !== undefined && netMerch >= threshold ? 0 : flatRate;
  }

  const taxActive = Boolean(taxConfig.enabled && taxConfig.isGstRegistered);
  const pricingMode = taxConfig.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const defaultRateBps = taxConfig.defaultRateBps ?? 0;
  const isIntraState =
    Boolean(taxConfig.registrationState) &&
    normalizeStateName(shipToState) === normalizeStateName(taxConfig.registrationState ?? '');

  let taxMinor = 0;
  let cgstMinor = 0;
  let sgstMinor = 0;
  let igstMinor = 0;

  const computedLines = lines.map((line, i) => {
    const gross = lineGrosses[i];
    const lineDiscountMinor = lineDiscounts[i];
    const net = Math.max(0, gross - lineDiscountMinor);
    const rateBps =
      taxActive && typeof line.taxRateBps === 'number'
        ? line.taxRateBps
        : taxActive
          ? defaultRateBps
          : 0;

    let taxableMinor = net;
    let lineTaxMinor = 0;
    let lineTotalMinor = net;

    if (taxActive && rateBps > 0) {
      if (pricingMode === 'inclusive') {
        taxableMinor = roundHalfUpDiv(net * 10000, 10000 + rateBps);
        lineTaxMinor = net - taxableMinor;
      } else {
        lineTaxMinor = roundHalfUpDiv(net * rateBps, 10000);
        lineTotalMinor = net + lineTaxMinor;
      }
    }

    if (lineTaxMinor > 0) {
      if (isIntraState) {
        const c = Math.floor(lineTaxMinor / 2);
        cgstMinor += c;
        sgstMinor += lineTaxMinor - c;
      } else {
        igstMinor += lineTaxMinor;
      }
      taxMinor += lineTaxMinor;
    }

    return {
      ...line,
      lineDiscountMinor,
      taxableMinor,
      taxRateBps: rateBps,
      lineTaxMinor,
      lineTotalMinor,
    };
  });

  const totalMinor = computedLines.reduce((s, l) => s + l.lineTotalMinor, 0) + shippingMinor;

  return {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    taxMinor,
    cgstMinor,
    sgstMinor,
    igstMinor,
    totalMinor,
    taxSnapshot: {
      tax_active: taxActive,
      pricing_mode: pricingMode,
      supply_type: taxActive ? (isIntraState ? 'intra_state' : 'inter_state') : 'unconfigured',
      registration_state: taxConfig.registrationState ?? null,
      ship_to_state: shipToState || null,
      cgst_minor: cgstMinor,
      sgst_minor: sgstMinor,
      igst_minor: igstMinor,
      total_tax_minor: taxMinor,
    },
    lines: computedLines,
  };
}
