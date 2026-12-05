import { describe, expect, it } from 'vitest';
import {
  categorySchema,
  contentBlockSchema,
  couponSchema,
  slugify,
  stockAdjustmentSchema,
  supplierSchema,
  variantSchema,
} from './validation';

describe('validation schemas', () => {
  it('normalizes slugs', () => {
    expect(slugify('Rose Noir — 50ml!')).toBe('rose-noir-50ml');
  });

  it('validates perfume bottle sizes (30, 50, 100 ml only) and uppercases SKU', () => {
    const valid = variantSchema.safeParse({
      volume_ml: 50,
      sku: 'rsv-001-50',
      price_major: '2499.00',
      mrp_major: '2999.00',
      is_active: true,
    });
    expect(valid.success).toBe(true);
    expect(valid.data.sku).toBe('RSV-001-50');

    const invalidSize = variantSchema.safeParse({
      volume_ml: 75,
      sku: 'RSV-001-75',
      price_major: '2499.00',
    });
    expect(invalidSize.success).toBe(false);
  });

  it('requires non-zero delta and reason for stock adjustments', () => {
    const zeroDelta = stockAdjustmentSchema.safeParse({
      variant_id: '00000000-0000-4000-8000-000000000001',
      delta_qty: 0,
      movement_type: 'adjustment',
      reason: 'Cycle count',
    });
    expect(zeroDelta.success).toBe(false);

    const noReason = stockAdjustmentSchema.safeParse({
      variant_id: '00000000-0000-4000-8000-000000000001',
      delta_qty: 10,
      movement_type: 'restock',
      reason: '',
    });
    expect(noReason.success).toBe(false);
  });

  it('enforces coupon percentage bounds and date ordering', () => {
    const invalidPct = couponSchema.safeParse({
      code: 'save200',
      discount_type: 'percentage',
      discount_input: '120',
      min_order_major: '0',
    });
    expect(invalidPct.success).toBe(false);

    const invalidDates = couponSchema.safeParse({
      code: 'save10',
      discount_type: 'percentage',
      discount_input: '10',
      starts_at: '2026-12-10T10:00',
      ends_at: '2026-12-01T10:00',
    });
    expect(invalidDates.success).toBe(false);
  });

  it('validates content block CTA URLs and category/supplier schemas', () => {
    expect(
      contentBlockSchema.safeParse({
        section_key: 'hero_main',
        internal_title: 'Main Hero',
        content_type: 'hero',
        cta_label: 'Explore',
        cta_url: 'javascript:alert(1)',
      }).success,
    ).toBe(false);

    expect(
      categorySchema.safeParse({
        name: 'Signature Collection',
        slug: 'signature-collection',
      }).success,
    ).toBe(true);

    expect(
      supplierSchema.safeParse({
        business_name: 'Mysore Glassworks',
        supplier_type: 'bottle_packaging',
      }).success,
    ).toBe(true);
  });
});
