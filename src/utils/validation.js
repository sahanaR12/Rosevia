import { z } from 'zod';
import { parseMajorToMinorUnits } from '../lib/money';

export const SUPPORTED_VOLUMES_ML = [30, 50, 100];

export function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(80),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only'),
  parent_id: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(500).optional().default(''),
  sort_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(false),
  is_visible: z.boolean().default(false),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only'),
  category_id: z.string().uuid().nullable().optional(),
  subtitle: z.string().trim().max(160).optional().default(''),
  description: z.string().trim().max(4000).optional().default(''),
  fragrance_family: z.string().trim().max(80).optional().default(''),
  concentration: z.string().trim().max(80).optional().default(''),
  top_notes: z.string().trim().max(300).optional().default(''),
  heart_notes: z.string().trim().max(300).optional().default(''),
  base_notes: z.string().trim().max(300).optional().default(''),
  ingredients: z.string().trim().max(1000).optional().default(''),
  usage_notes: z.string().trim().max(1000).optional().default(''),
  seo_title: z.string().trim().max(160).optional().default(''),
  seo_description: z.string().trim().max(320).optional().default(''),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
  is_featured: z.boolean().default(false),
});

export const variantSchema = z
  .object({
    volume_ml: z.coerce
      .number()
      .int()
      .refine((v) => SUPPORTED_VOLUMES_ML.includes(v), {
        message: 'Size must be 30 ml, 50 ml, or 100 ml',
      }),
    sku: z
      .string()
      .trim()
      .min(2, 'SKU is required')
      .max(64)
      .transform((s) => s.toUpperCase()),
    barcode: z.string().trim().max(64).optional().default(''),
    price_major: z.string().trim().min(1, 'Selling price is required'),
    mrp_major: z.string().trim().optional().default(''),
    is_active: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    const priceMinor = parseMajorToMinorUnits(val.price_major);
    if (priceMinor === null || priceMinor < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['price_major'],
        message: 'Enter a valid non-negative price (up to 2 decimals)',
      });
    }
    if (val.mrp_major) {
      const mrpMinor = parseMajorToMinorUnits(val.mrp_major);
      if (mrpMinor === null || mrpMinor < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mrp_major'],
          message: 'Enter a valid non-negative MRP (up to 2 decimals)',
        });
      }
    }
  });

export const stockAdjustmentSchema = z.object({
  variant_id: z.string().uuid('Select a valid variant'),
  delta_qty: z.coerce
    .number()
    .int('Quantity delta must be a whole number')
    .refine((n) => n !== 0, 'Quantity change cannot be zero'),
  movement_type: z.enum([
    'opening_stock',
    'restock',
    'adjustment',
    'damage_loss',
    'sample_allocation',
    'return_restock',
  ]),
  reason: z.string().trim().min(3, 'Provide a clear reason (at least 3 characters)').max(300),
  reference_note: z.string().trim().max(200).optional().default(''),
});

export const supplierSchema = z.object({
  business_name: z.string().trim().min(2, 'Supplier name is required').max(140),
  supplier_type: z.enum([
    'raw_material',
    'bottle_packaging',
    'fragrance_oil',
    'service_provider',
    'other',
  ]),
  contact_name: z.string().trim().max(100).optional().default(''),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  state: z.string().trim().max(80).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  is_active: z.boolean().default(true),
});

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'Code must be at least 3 characters')
      .max(40)
      .transform((s) => s.toUpperCase()),
    description: z.string().trim().max(300).optional().default(''),
    discount_type: z.enum(['percentage', 'fixed_minor']),
    discount_input: z.string().trim().min(1, 'Discount value is required'),
    min_order_major: z.string().trim().optional().default('0'),
    usage_limit: z.string().trim().optional().default(''),
    starts_at: z.string().optional().default(''),
    ends_at: z.string().optional().default(''),
    is_active: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.discount_type === 'percentage') {
      const pct = Number(val.discount_input);
      if (!Number.isInteger(pct) || pct < 1 || pct > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discount_input'],
          message: 'Percentage discount must be a whole number from 1 to 100',
        });
      }
    } else {
      const fixedMinor = parseMajorToMinorUnits(val.discount_input);
      if (fixedMinor === null || fixedMinor <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discount_input'],
          message: 'Fixed discount must be greater than 0 (up to 2 decimals)',
        });
      }
    }
    const minMinor = parseMajorToMinorUnits(val.min_order_major || '0');
    if (minMinor === null || minMinor < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['min_order_major'],
        message: 'Minimum order amount must be non-negative',
      });
    }
    if (val.starts_at && val.ends_at && new Date(val.ends_at) < new Date(val.starts_at)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ends_at'],
        message: 'End date must be on or after start date',
      });
    }
  });

export const contentBlockSchema = z
  .object({
    section_key: z
      .string()
      .trim()
      .min(2, 'Section key is required')
      .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers, and underscores only'),
    internal_title: z.string().trim().min(2, 'Internal title is required').max(120),
    content_type: z.enum(['announcement', 'hero', 'story', 'banner', 'editorial', 'policy']),
    heading: z.string().trim().max(200).optional().default(''),
    body_text: z.string().trim().max(3000).optional().default(''),
    cta_label: z.string().trim().max(60).optional().default(''),
    cta_url: z
      .string()
      .trim()
      .max(200)
      .refine(
        (u) => !u || u.startsWith('/') || u.startsWith('https://'),
        'CTA URL must start with / or https://',
      )
      .optional()
      .default(''),
    image_storage_path: z.string().trim().max(300).optional().default(''),
    alt_text: z.string().trim().max(200).optional().default(''),
    sort_order: z.coerce.number().int().min(0).default(0),
    is_active: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.cta_label && !val.cta_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cta_url'],
        message: 'Provide a CTA link when CTA label is set',
      });
    }
  });

export const brandSettingsSchema = z.object({
  brand_name: z.string().trim().min(2, 'Brand name is required').max(80),
  website_name: z.string().trim().min(2, 'Website name is required').max(120),
  tagline: z.string().trim().min(2, 'Tagline is required').max(160),
  public_brand_bio: z.string().trim().max(1500).optional().default(''),
  support_email: z
    .string()
    .trim()
    .email('Enter a valid support email')
    .optional()
    .or(z.literal('')),
  support_phone: z.string().trim().max(40).optional().default(''),
  operating_region: z.string().trim().min(2).max(120),
});
