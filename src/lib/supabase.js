import { createClient } from '@supabase/supabase-js';
import { publicEnv } from './env';

/**
 * Browser-safe Supabase client using ONLY the public anon/publishable key.
 * Returns null until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.
 */
export const supabase =
  publicEnv.isSupabaseConfigured && publicEnv.supabaseUrl && publicEnv.supabaseAnonKey
    ? createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
