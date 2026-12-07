import { describe, expect, it } from 'vitest';
import { normalizeAppUrl, parsePublicEnv } from './env';

describe('parsePublicEnv', () => {
  it('supports VITE_SUPABASE_PUBLISHABLE_KEY as well as VITE_SUPABASE_ANON_KEY', () => {
    const withPublishable = parsePublicEnv({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key',
      VITE_APP_ENV: 'development',
      VITE_APP_URL: 'https://rosevia-six.vercel.app/',
    });
    expect(withPublishable.isSupabaseConfigured).toBe(true);
    expect(withPublishable.supabaseAnonKey).toBe('sb_publishable_test_key');
    expect(withPublishable.appEnv).toBe('development');
    expect(withPublishable.appUrl).toBe('https://rosevia-six.vercel.app');

    const withAnon = parsePublicEnv({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon_test_key',
    });
    expect(withAnon.isSupabaseConfigured).toBe(true);
    expect(withAnon.supabaseAnonKey).toBe('anon_test_key');
  });

  it('returns unconfigured state when URL or key is missing', () => {
    const missing = parsePublicEnv({ VITE_SUPABASE_URL: 'https://example.supabase.co' });
    expect(missing.isSupabaseConfigured).toBe(false);
    expect(missing.supabaseAnonKey).toBeNull();
  });

  it('rejects non-https VITE_APP_URL in production and embedded credentials', () => {
    expect(normalizeAppUrl('http://rosevia.example', 'production')).toBeNull();
    expect(normalizeAppUrl('https://user:pass@rosevia.example', 'production')).toBeNull();
    expect(normalizeAppUrl('https://rosevia.example/path', 'production')).toBe(
      'https://rosevia.example',
    );
    expect(normalizeAppUrl('http://localhost:5173', 'local')).toBe('http://localhost:5173');
  });
});
