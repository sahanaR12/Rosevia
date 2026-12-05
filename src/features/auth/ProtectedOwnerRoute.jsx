import { Navigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/Button';
import {
  ErrorState,
  LoadingState,
  PermissionDeniedState,
  SqlNotReadyBanner,
} from '../../components/DataState';
import { useAuth } from './useAuth';

export function ProtectedOwnerRoute({ children }) {
  const location = useLocation();
  const { isConfigured, loading, user, isOwner, authError, schemaNotReady, signOut, refreshAuth } =
    useAuth();

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-warm-ivory p-6 flex items-center justify-center">
        <div className="max-w-lg w-full space-y-4">
          <SqlNotReadyBanner isSupabaseConfigured={false} />
          <PermissionDeniedState
            title="Supabase setup required"
            message="Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local and run database_setup.sql in Supabase before signing in."
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-warm-ivory p-6 flex items-center justify-center">
        <div className="max-w-md w-full">
          <LoadingState label="Verifying owner session and role..." />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (schemaNotReady || authError) {
    return (
      <div className="min-h-screen bg-warm-ivory p-6 flex items-center justify-center">
        <div className="max-w-lg w-full space-y-4">
          <ErrorState
            title="Authorization check failed"
            message={authError}
            onRetry={refreshAuth}
          />
          <div className="flex justify-center">
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-warm-ivory p-6 flex items-center justify-center">
        <PermissionDeniedState
          action={
            <Button variant="secondary" onClick={signOut}>
              Sign out
            </Button>
          }
        />
      </div>
    );
  }

  return children;
}
