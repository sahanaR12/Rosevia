import { describe, expect, it } from 'vitest';
import { MAX_MEDIA_BYTES, validateMediaFile } from './storageService';

describe('storageService media validation', () => {
  it('accepts valid product images under 5 MB', () => {
    const file = new File(['hello'], 'bottle.webp', { type: 'image/webp' });
    expect(() => validateMediaFile(file, 'product-media')).not.toThrow();
  });

  it('rejects disallowed MIME types and oversized files', () => {
    const pdf = new File(['%PDF'], 'doc.pdf', { type: 'application/pdf' });
    expect(() => validateMediaFile(pdf, 'product-media')).toThrow(/Unsupported file type/);

    const huge = { name: 'huge.png', type: 'image/png', size: MAX_MEDIA_BYTES + 1 };
    expect(() => validateMediaFile(huge, 'product-media')).toThrow(/5 MB limit/);
  });
});
