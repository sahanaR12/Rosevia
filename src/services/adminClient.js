import { supabase } from '../lib/supabase';

export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase client is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
    );
  }
  return supabase;
}

export function unwrapData({ data, error }) {
  if (error) {
    throw error;
  }
  return data;
}

export async function recordAudit({ action, entityType, entityId = null, summary, metadata = {} }) {
  const client = requireSupabase();
  const { data: userResult } = await client.auth.getUser();
  const user = userResult?.user;

  const { error } = await client.from('audit_logs').insert({
    actor_user_id: user?.id ?? null,
    actor_email: user?.email ?? null,
    action,
    entity_type: entityType,
    entity_id: entityId ? String(entityId) : null,
    summary,
    metadata,
  });

  if (error) {
    // Audit logging failure should not silently lose diagnostic visibility in console
    console.warn('Audit log write failed:', error.message);
  }
}
