import { z } from 'zod';

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url().optional().or(z.literal('')),
  VITE_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal('')),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional().or(z.literal('')),
  VITE_APP_ENV: z
    .enum(['local', 'development', 'staging', 'production'])
    .optional()
    .default('local'),
});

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
    VITE_APP_ENV:
      typeof raw.VITE_APP_ENV === 'string' && raw.VITE_APP_ENV ? raw.VITE_APP_ENV : undefined,
  });

  if (!parsed.success) {
    return {
      supabaseUrl: null,
      supabaseAnonKey: null,
      appEnv: 'local',
      isSupabaseConfigured: false,
    };
  }

  const supabaseUrl = parsed.data.VITE_SUPABASE_URL || null;
  const supabaseAnonKey =
    parsed.data.VITE_SUPABASE_PUBLISHABLE_KEY || parsed.data.VITE_SUPABASE_ANON_KEY || null;

  return {
    supabaseUrl,
    supabaseAnonKey,
    appEnv: parsed.data.VITE_APP_ENV,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  };
}

export const publicEnv = parsePublicEnv(import.meta.env || {});
