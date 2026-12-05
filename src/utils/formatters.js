export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function getErrorMessage(error, fallback = 'An unexpected error occurred') {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (error.code === '42P01' || /relation .* does not exist/i.test(error.message || '')) {
    return 'Database tables are not ready yet. Run database_setup.sql in the Supabase SQL Editor first.';
  }
  if (error.code === '42501' || /permission denied/i.test(error.message || '')) {
    return 'Permission denied by Supabase Row Level Security. Ensure your account has the owner role.';
  }
  if (error.code === '23505') {
    return 'A record with that unique identifier (slug, SKU, or code) already exists.';
  }
  return error.message || fallback;
}

export function isSchemaMissingError(error) {
  const msg = String(error?.message || '');
  return error?.code === '42P01' || /relation .* does not exist/i.test(msg);
}

export function zodErrorsToMap(zodError) {
  const map = {};
  if (!zodError?.issues) return map;
  for (const issue of zodError.issues) {
    const key = issue.path?.[0] ? String(issue.path[0]) : '_form';
    if (!map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}
