import { describe, expect, it } from 'vitest';
import { calculateOrderTotals, roundHalfUpDiv } from './pricing';

describe('pricing & configurable GST calculator', () => {
  const sampleLines = [
    {
      variantId: 'v1',
      name: 'Rose Elixir 50ml',
      sku: 'RSV-01',
      quantity: 2,
      unitPriceMinor: 150000,
    },
    { variantId: 'v2', name: 'Oud Silk 30ml', sku: 'RSV-02', quantity: 1, unitPriceMinor: 100000 },
  ];

  it('keeps tax and shipping at zero when both are disabled', () => {
    const res = calculateOrderTotals({
      lines: sampleLines,
      orderDiscountMinor: 50000,
      shippingConfig: { enabled: false, flatRateMinor: 10000 },
      taxConfig: { enabled: false, isGstRegistered: false, defaultRateBps: 1800 },
      shipToState: 'Karnataka',
    });

    expect(res.subtotalMinor).toBe(400000);
    expect(res.discountMinor).toBe(50000);
    expect(res.shippingMinor).toBe(0);
    expect(res.taxMinor).toBe(0);
    expect(res.totalMinor).toBe(350000);
    expect(res.taxSnapshot.supply_type).toBe('unconfigured');
  });

  it('calculates exclusive intra-state CGST + SGST with proportional discount allocation', () => {
    const res = calculateOrderTotals({
      lines: sampleLines,
      orderDiscountMinor: 40000, // 10% off 4000.00 -> 3600.00 taxable
      shippingConfig: { enabled: true, flatRateMinor: 10000, freeShippingThresholdMinor: 500000 },
      taxConfig: {
        enabled: true,
        isGstRegistered: true,
        registrationState: 'Karnataka',
        pricingMode: 'exclusive',
        defaultRateBps: 1800, // 18%
        shippingTaxable: false,
      },
      shipToState: 'Karnataka',
    });

    expect(res.discountMinor).toBe(40000);
    expect(res.taxableMinor).toBe(360000);
    expect(res.taxMinor).toBe(64800); // 18% of 3600.00 = 648.00
    expect(res.cgstMinor).toBe(32400);
    expect(res.sgstMinor).toBe(32400);
    expect(res.igstMinor).toBe(0);
    expect(res.shippingMinor).toBe(10000);
    expect(res.totalMinor).toBe(360000 + 64800 + 10000);
  });

  it('calculates inter-state IGST and free shipping threshold', () => {
    const res = calculateOrderTotals({
      lines: [{ variantId: 'v1', quantity: 1, unitPriceMinor: 200000 }],
      shippingConfig: { enabled: true, flatRateMinor: 15000, freeShippingThresholdMinor: 200000 },
      taxConfig: {
        enabled: true,
        isGstRegistered: true,
        registrationState: 'Karnataka',
        pricingMode: 'exclusive',
        defaultRateBps: 1800,
      },
      shipToState: 'Maharashtra',
    });

    expect(res.shippingMinor).toBe(0);
    expect(res.cgstMinor).toBe(0);
    expect(res.sgstMinor).toBe(0);
    expect(res.igstMinor).toBe(36000);
    expect(res.totalMinor).toBe(236000);
  });

  it('calculates GST-inclusive pricing accurately without double-taxing', () => {
    const res = calculateOrderTotals({
      lines: [{ variantId: 'v1', quantity: 1, unitPriceMinor: 118000 }],
      taxConfig: {
        enabled: true,
        isGstRegistered: true,
        registrationState: 'Karnataka',
        pricingMode: 'inclusive',
        defaultRateBps: 1800,
      },
      shipToState: 'Karnataka',
    });

    expect(res.taxableMinor).toBe(100000);
    expect(res.taxMinor).toBe(18000);
    expect(res.cgstMinor).toBe(9000);
    expect(res.sgstMinor).toBe(9000);
    expect(res.totalMinor).toBe(118000);
  });

  it('handles odd-paise CGST/SGST split and half-up rounding deterministically', () => {
    expect(roundHalfUpDiv(5, 2)).toBe(3);
    const res = calculateOrderTotals({
      lines: [{ variantId: 'v1', quantity: 1, unitPriceMinor: 105 }],
      taxConfig: {
        enabled: true,
        isGstRegistered: true,
        registrationState: 'Karnataka',
        pricingMode: 'exclusive',
        defaultRateBps: 1800,
      },
      shipToState: 'Karnataka',
    });
    // 105 * 1800 / 10000 = 18.9 -> 19 paise
    expect(res.taxMinor).toBe(19);
    expect(res.cgstMinor + res.sgstMinor).toBe(19);
  });
});
