import { useCallback, useEffect, useState } from 'react';
import { buildCanonicalUrl, publicEnv } from '../../lib/env';
import { supabase } from '../../lib/supabase';
import { getErrorMessage, isSchemaMissingError } from '../../utils/formatters';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState(null);
  const [schemaNotReady, setSchemaNotReady] = useState(false);

  const loadRoleAndProfile = useCallback(async (currentSession) => {
    if (!supabase || !currentSession?.user) {
      setRole(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setAuthError(null);
    setSchemaNotReady(false);

    try {
      const [roleRes, profileRes] = await Promise.all([
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', currentSession.user.id)
          .maybeSingle(),
        supabase
          .from('profiles')
          .select('id, email, full_name, phone')
          .eq('id', currentSession.user.id)
          .maybeSingle(),
      ]);

      if (roleRes.error) throw roleRes.error;
      if (profileRes.error) throw profileRes.error;

      setRole(roleRes.data?.role ?? null);
      setProfile(profileRes.data ?? null);
    } catch (err) {
      setRole(null);
      setProfile(null);
      setSchemaNotReady(isSchemaMissingError(err));
      setAuthError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(getErrorMessage(error));
        setLoading(false);
        return;
      }
      setSession(data.session);
      loadRoleAndProfile(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      loadRoleAndProfile(nextSession);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadRoleAndProfile]);

  const signIn = async ({ email, password }) => {
    if (!supabase) {
      throw new Error('Supabase environment is not configured.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signUp = async ({ email, password, fullName }) => {
    if (!supabase) {
      throw new Error('Supabase environment is not configured.');
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: buildCanonicalUrl('/account'),
        data: {
          full_name: fullName,
        },
      },
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setRole(null);
    setProfile(null);
  };

  const resetPasswordForEmail = async (email) => {
    if (!supabase) {
      throw new Error('Supabase environment is not configured.');
    }
    const redirectTo = buildCanonicalUrl('/reset-password');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  };

  const updatePassword = async (password) => {
    if (!supabase) {
      throw new Error('Supabase environment is not configured.');
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const value = {
    isConfigured: publicEnv.isSupabaseConfigured,
    session,
    user: session?.user ?? null,
    role,
    profile,
    isOwner: role === 'owner',
    loading,
    authError,
    schemaNotReady,
    signIn,
    signUp,
    signOut,
    resetPasswordForEmail,
    updatePassword,
    refreshAuth: () => loadRoleAndProfile(session),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
