import { AlertTriangle, Database, Inbox, Lock, RefreshCw, SearchX } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({ label = 'Loading records...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-soft-cream border border-hairline-border p-10 text-center space-y-2"
    >
      <RefreshCw className="w-6 h-6 text-burgundy mx-auto animate-spin" aria-hidden="true" />
      <p className="text-sm font-medium text-dark-brown">{label}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="bg-soft-cream border border-hairline-border p-10 text-center space-y-3">
      <Inbox className="w-7 h-7 text-dusty-rose mx-auto" aria-hidden="true" />
      <h2 className="font-display text-2xl text-dark-brown">{title}</h2>
      <p className="text-sm text-muted-text max-w-md mx-auto">{description}</p>
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function NoResultsState({ onReset }) {
  return (
    <div className="bg-soft-cream border border-hairline-border p-8 text-center space-y-3">
      <SearchX className="w-6 h-6 text-dusty-rose mx-auto" aria-hidden="true" />
      <p className="text-sm font-medium text-dark-brown">No matching records found</p>
      <p className="text-xs text-muted-text">Adjust your search or filter criteria.</p>
      {onReset ? (
        <Button variant="secondary" onClick={onReset}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div
      role="alert"
      className="bg-[#fbeeee] border border-[#e5b9bd] p-6 space-y-3 text-dark-brown"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-error">{title}</h2>
          <p className="text-sm text-dark-brown">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <div>
          <Button variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function PermissionDeniedState({
  title = 'Owner access required',
  message = 'Your signed-in account does not have the owner role in public.user_roles.',
  action,
}) {
  return (
    <div className="bg-soft-cream border border-hairline-border p-8 max-w-lg mx-auto text-center space-y-3">
      <Lock className="w-7 h-7 text-burgundy mx-auto" aria-hidden="true" />
      <h1 className="font-display text-3xl text-burgundy">{title}</h1>
      <p className="text-sm text-dark-brown">{message}</p>
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function FeedbackBanner({ tone = 'success', message, onDismiss }) {
  if (!message) return null;
  const styles =
    tone === 'error'
      ? 'bg-[#fbeeee] border-[#e5b9bd] text-error'
      : 'bg-[#eef6f0] border-[#b9d9c4] text-success';
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={`border px-4 py-3 text-sm flex items-center justify-between gap-4 rounded-[3px] ${styles}`}
    >
      <span>{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs underline font-semibold cursor-pointer"
        >
          Dismiss
        </button>
      ) : null}
    </div>
  );
}

export function SqlNotReadyBanner({ isSupabaseConfigured }) {
  if (isSupabaseConfigured) return null;
  return (
    <div className="bg-[#fdf5ea] border border-[#e7cba3] px-4 py-3 text-xs text-dark-brown flex items-start gap-2.5 rounded-[3px]">
      <Database className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <strong>Supabase environment not configured yet.</strong> Copy <code>.env.example</code> to{' '}
        <code>.env.local</code>, add <code>VITE_SUPABASE_URL</code> and{' '}
        <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> (or <code>VITE_SUPABASE_ANON_KEY</code>), and run{' '}
        <code>database_setup.sql</code> manually in the Supabase SQL Editor before live database
        operations.
      </div>
    </div>
  );
}
