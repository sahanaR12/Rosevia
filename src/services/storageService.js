import { requireSupabase } from './adminClient';

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

export const ALLOWED_PRODUCT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export const ALLOWED_BRAND_MIME_TYPES = [...ALLOWED_PRODUCT_MIME_TYPES, 'image/svg+xml'];

export function validateMediaFile(file, bucket = 'product-media') {
  if (!file) {
    throw new Error('Please choose an image file to upload.');
  }
  const allowed = bucket === 'brand-media' ? ALLOWED_BRAND_MIME_TYPES : ALLOWED_PRODUCT_MIME_TYPES;
  if (!allowed.includes(file.type)) {
    throw new Error(
      `Unsupported file type (${file.type || 'unknown'}). Allowed: ${allowed.join(', ')}`,
    );
  }
  if (file.size > MAX_MEDIA_BYTES) {
    throw new Error('Image exceeds the 5 MB limit.');
  }
}

export async function uploadMediaFile({ bucket = 'product-media', folder = 'general', file }) {
  validateMediaFile(file, bucket);
  const client = requireSupabase();
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-');
  const objectPath = `${folder}/${Date.now()}-${safeName}`;

  const { error } = await client.storage.from(bucket).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) {
    throw error;
  }

  return objectPath;
}

export function getPublicMediaUrl(bucket, storagePath) {
  if (!storagePath) return null;
  const client = requireSupabase();
  const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
  return data?.publicUrl ?? null;
}

export async function deleteMediaFile(bucket, storagePath) {
  if (!storagePath) return;
  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).remove([storagePath]);
  if (error) {
    throw error;
  }
}
