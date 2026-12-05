import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/Button';
import { FeedbackBanner, SqlNotReadyBanner } from '../../components/DataState';
import { TextInput } from '../../components/FormFields';
import { SkipLink } from '../../components/SkipLink';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { loginSchema } from '../../utils/validation';
import { useAuth } from './useAuth';

export function LoginPage() {
  const location = useLocation();
  const { isConfigured, user, isOwner, loading, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user && isOwner) {
    const redirectTo = location.state?.from?.pathname || '/admin';
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFieldErrors({});
    setSubmitError('');

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      await signIn(parsed.data);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Invalid credentials or unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-ivory flex flex-col justify-center p-6">
      <SkipLink />
      <main id="main-content" className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-text">
            Wear Your Signature.
          </p>
          <h1 className="font-display text-4xl text-burgundy">ROSÉVIA Owner Admin</h1>
          <p className="text-sm text-muted-text">
            Sign in with your provisioned owner credentials.
          </p>
        </div>

        <SqlNotReadyBanner isSupabaseConfigured={isConfigured} />

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-soft-cream border border-hairline-border p-6 md:p-8 space-y-5 rounded-[4px]"
        >
          <FeedbackBanner tone="error" message={submitError} onDismiss={() => setSubmitError('')} />

          <TextInput
            label="Owner email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            disabled={!isConfigured || submitting}
          />

          <TextInput
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            disabled={!isConfigured || submitting}
          />

          <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
            Sign in to Owner Console
          </Button>

          <p className="text-xs text-muted-text border-t border-hairline-border pt-4">
            Public registration cannot create an admin account. The initial owner role must be
            assigned manually in Supabase via <code>database_setup.sql</code> instructions.
          </p>
        </form>
      </main>
    </div>
  );
}
