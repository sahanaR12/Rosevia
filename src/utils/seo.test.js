import { describe, expect, it } from 'vitest';
import { buildProductJsonLd } from './seo';

describe('buildProductJsonLd', () => {
  it('builds valid schema.org Product structured data from real variant data', () => {
    const jsonLd = buildProductJsonLd({
      product: {
        name: 'Amber Noir',
        description: 'Warm amber fragrance.',
      },
      variant: {
        sku: 'RSV-AMB-50',
        currency_code: 'INR',
        price_minor: 249900,
        availability: { in_stock: true },
      },
      imageUrl: 'https://example.com/amber.webp',
      canonicalUrl: 'https://rosevia.example/products/amber-noir',
    });

    expect(jsonLd['@type']).toBe('Product');
    expect(jsonLd.sku).toBe('RSV-AMB-50');
    expect(jsonLd.offers.price).toBe('2499.00');
    expect(jsonLd.offers.priceCurrency).toBe('INR');
    expect(jsonLd.offers.availability).toBe('https://schema.org/InStock');
  });
});
