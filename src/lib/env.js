import { z } from 'zod';

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url().optional().or(z.literal('')),
  VITE_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal('')),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional().or(z.literal('')),
  VITE_APP_URL: z.string().url().optional().or(z.literal('')),
  VITE_APP_ENV: z
    .enum(['local', 'development', 'staging', 'production'])
    .optional()
    .default('local'),
});

/**
 * Normalizes a public website origin URL (strips trailing slash, rejects embedded credentials).
 */
export function normalizeAppUrl(rawUrl, appEnv = 'local') {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return null;
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    if (
      appEnv === 'production' &&
      parsed.protocol !== 'https:' &&
      parsed.hostname !== 'localhost' &&
      parsed.hostname !== '127.0.0.1'
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function parsePublicEnv(raw) {
  const parsed = envSchema.safeParse({
    VITE_SUPABASE_URL:
      typeof raw.VITE_SUPABASE_URL === 'string' ? raw.VITE_SUPABASE_URL.trim() : '',
    VITE_SUPABASE_ANON_KEY:
      typeof raw.VITE_SUPABASE_ANON_KEY === 'string' ? raw.VITE_SUPABASE_ANON_KEY.trim() : '',
    VITE_SUPABASE_PUBLISHABLE_KEY:
      typeof raw.VITE_SUPABASE_PUBLISHABLE_KEY === 'string'
        ? raw.VITE_SUPABASE_PUBLISHABLE_KEY.trim()
        : '',
    VITE_APP_URL: typeof raw.VITE_APP_URL === 'string' ? raw.VITE_APP_URL.trim() : '',
    VITE_APP_ENV:
      typeof raw.VITE_APP_ENV === 'string' && raw.VITE_APP_ENV ? raw.VITE_APP_ENV : undefined,
  });

  if (!parsed.success) {
    return {
      supabaseUrl: null,
      supabaseAnonKey: null,
      appUrl: null,
      appEnv: 'local',
      isSupabaseConfigured: false,
    };
  }

  const supabaseUrl = parsed.data.VITE_SUPABASE_URL || null;
  const supabaseAnonKey =
    parsed.data.VITE_SUPABASE_PUBLISHABLE_KEY || parsed.data.VITE_SUPABASE_ANON_KEY || null;
  const appUrl = normalizeAppUrl(parsed.data.VITE_APP_URL, parsed.data.VITE_APP_ENV);

  return {
    supabaseUrl,
    supabaseAnonKey,
    appUrl,
    appEnv: parsed.data.VITE_APP_ENV,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  };
}

export const publicEnv = parsePublicEnv(import.meta.env || {});

/**
 * Returns the canonical public website origin from VITE_APP_URL, falling back to window.location.origin.
 */
export function getCanonicalAppOrigin() {
  if (publicEnv.appUrl) return publicEnv.appUrl;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

/**
 * Builds an absolute canonical URL for auth redirects, SEO canonical tags, and public links.
 */
export function buildCanonicalUrl(path = '/') {
  const origin = getCanonicalAppOrigin();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return origin ? `${origin}${normalizedPath}` : normalizedPath;
}
