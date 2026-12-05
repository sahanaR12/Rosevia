import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/Button';
import { FeedbackBanner } from '../../components/DataState';
import { TextInput } from '../../components/FormFields';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { loginSchema } from '../../utils/validation';
import { useAuth } from './useAuth';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

function getSafeRedirectPath(locationState) {
  const candidate = locationState?.from?.pathname;
  if (typeof candidate === 'string' && candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate;
  }
  return '/account';
}

export function CustomerLoginPage() {
  const location = useLocation();
  const { isConfigured, user, loading, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={getSafeRedirectPath(location.state)} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setSubmitError('');

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      await signIn(parsed.data);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rosevia-container py-12 md:py-16">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-text">ROSÉVIA Account</p>
          <h1 className="font-display text-4xl text-burgundy">Sign In</h1>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-soft-cream border border-hairline-border p-6 md:p-8 space-y-4 rounded-[4px]"
        >
          <FeedbackBanner tone="error" message={submitError} onDismiss={() => setSubmitError('')} />

          <TextInput
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            disabled={!isConfigured || submitting}
          />
          <TextInput
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={!isConfigured || submitting}
          />
          <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
            Sign in
          </Button>
          <div className="flex items-center justify-between text-xs text-muted-text pt-2">
            <Link to="/forgot-password" className="text-burgundy underline">
              Forgot password?
            </Link>
            <span>
              New here?{' '}
              <Link to="/register" className="text-burgundy underline font-semibold">
                Create account
              </Link>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { isConfigured, resetPasswordForEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback('');

    const parsed = z.string().trim().email('Enter a valid email address').safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordForEmail(parsed.data);
    } catch {
      // Do not reveal whether an arbitrary email exists in the system
    } finally {
      setSubmitting(false);
      setFeedback(
        'If an account exists for that email address, a password reset link has been sent.',
      );
    }
  };

  return (
    <div className="rosevia-container py-12 md:py-16">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-text">ROSÉVIA Account</p>
          <h1 className="font-display text-4xl text-burgundy">Reset Password</h1>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-soft-cream border border-hairline-border p-6 md:p-8 space-y-4 rounded-[4px]"
        >
          <FeedbackBanner tone="success" message={feedback} onDismiss={() => setFeedback('')} />
          <TextInput
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            disabled={!isConfigured || submitting}
          />
          <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
            Send reset link
          </Button>
          <p className="text-xs text-center text-muted-text pt-2">
            <Link to="/login" className="text-burgundy underline font-semibold">
              Return to Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const { isConfigured, user, updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback({ tone: 'success', message: '' });

    const parsed = z.string().min(8, 'Password must be at least 8 characters').safeParse(password);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Password must be at least 8 characters');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(parsed.data);
      setPassword('');
      setFeedback({ tone: 'success', message: 'Your password has been updated.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rosevia-container py-12 md:py-16">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-text">ROSÉVIA Account</p>
          <h1 className="font-display text-4xl text-burgundy">Choose New Password</h1>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-soft-cream border border-hairline-border p-6 md:p-8 space-y-4 rounded-[4px]"
        >
          <FeedbackBanner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback({ tone: 'success', message: '' })}
          />
          {!user ? (
            <p className="text-xs text-muted-text">
              Open the password reset link sent to your email to establish a recovery session.
            </p>
          ) : null}
          <TextInput
            label="New password (minimum 8 characters)"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
            disabled={!isConfigured || !user || submitting}
          />
          <Button
            type="submit"
            className="w-full"
            loading={submitting}
            disabled={!isConfigured || !user}
          >
            Update password
          </Button>
        </form>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { isConfigured, user, loading, signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setFeedback({ tone: 'success', message: '' });

    const parsed = registerSchema.safeParse({ fullName, email, password });
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      const res = await signUp(parsed.data);
      if (res?.session) {
        setFeedback({ tone: 'success', message: 'Account created. Welcome to ROSÉVIA.' });
      } else {
        setFeedback({
          tone: 'success',
          message:
            'Account created. Please check your email to verify your address before signing in.',
        });
      }
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rosevia-container py-12 md:py-16">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Join ROSÉVIA</p>
          <h1 className="font-display text-4xl text-burgundy">Create Account</h1>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-soft-cream border border-hairline-border p-6 md:p-8 space-y-4 rounded-[4px]"
        >
          <FeedbackBanner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback({ tone: 'success', message: '' })}
          />

          <TextInput
            label="Full name"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            disabled={!isConfigured || submitting}
          />
          <TextInput
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            disabled={!isConfigured || submitting}
          />
          <TextInput
            label="Password (minimum 8 characters)"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={!isConfigured || submitting}
          />
          <Button type="submit" className="w-full" loading={submitting} disabled={!isConfigured}>
            Create account
          </Button>
          <p className="text-xs text-center text-muted-text pt-2">
            Already have an account?{' '}
            <Link to="/login" className="text-burgundy underline font-semibold">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
