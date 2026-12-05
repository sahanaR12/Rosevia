import { useCallback, useEffect, useRef, useState } from 'react';
import { publicEnv } from '../lib/env';
import { getErrorMessage, isSchemaMissingError } from '../utils/formatters';

export function useAsyncQuery(queryFn, deps = []) {
  const queryRef = useRef(queryFn);
  useEffect(() => {
    queryRef.current = queryFn;
  });

  const depsKey = JSON.stringify(deps);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(publicEnv.isSupabaseConfigured));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(
    publicEnv.isSupabaseConfigured ? null : 'Supabase environment is not configured yet.',
  );
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!publicEnv.isSupabaseConfigured) {
      return undefined;
    }

    let cancelled = false;

    Promise.resolve()
      .then(() => queryRef.current())
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
        setSchemaMissing(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setSchemaMissing(isSchemaMissingError(err));
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [depsKey, refreshTick]);

  const reload = useCallback(() => {
    if (!publicEnv.isSupabaseConfigured) return;
    setRefreshing(true);
    setRefreshTick((n) => n + 1);
  }, []);

  return {
    data,
    loading,
    refreshing,
    error,
    schemaMissing,
    reload,
  };
}
