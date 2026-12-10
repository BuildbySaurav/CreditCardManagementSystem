import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, MailCheck } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchProfile,
  loginWithEmail,
  logoutUser,
  resendConfirmationEmail,
} from '../../services/authService';
import { supabaseConfigDiagnostics } from '../../services/supabaseClient';
import { validateEmail, validateLoginForm } from '../../utils/validation';

const REMEMBER_EMAIL_KEY = 'ccms_remembered_email';

function readAuthCallbackError() {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    return (
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      ''
    );
  } catch {
    return '';
  }
}

export default function LoginPage() {
  const {
    isAuthenticated,
    profile,
    profileLoading,
    isAdmin,
    isConfigured,
    completeAuthSession,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(() => readAuthCallbackError());
  const [resendMsg, setResendMsg] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (saved) {
      setValues((prev) => ({ ...prev, email: saved }));
      setRememberMe(true);
    }
  }, []);

  if (isAuthenticated && !submitting && !profileLoading && profile?.account_status === 'Active') {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/customer/dashboard'} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleResendVerification = async () => {
    setResendMsg('');
    const emailErr = validateEmail(values.email);
    if (emailErr) {
      setServerError(emailErr);
      return;
    }
    setResending(true);
    try {
      await resendConfirmationEmail(values.email);
      setResendMsg('Verification email sent! Please check your Gmail inbox (and Spam folder).');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setResendMsg('');
    setNeedsVerification(false);

    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!isConfigured) {
      setServerError(
        supabaseConfigDiagnostics?.issue ||
          'Supabase environment variables are missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (local) or Vercel Project Settings.'
      );
      return;
    }

    setSubmitting(true);
    console.info('[CCMS Auth] Login initiated');
    try {
      const authData = await loginWithEmail(values);
      console.info('[CCMS Auth] Supabase authentication response', {
        hasUser: Boolean(authData?.user?.id),
        hasSession: Boolean(authData?.session),
      });

      if (!authData?.user?.id || !authData?.session) {
        throw new Error('Authentication did not return a valid session. Please try again.');
      }

      console.info('[CCMS Auth] Session retrieved', {
        userId: authData.user.id,
        hasSession: true,
      });

      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, values.email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      const userProfile = await fetchProfile(authData.user.id);
      console.info('[CCMS Auth] Profile retrieved', {
        userId: userProfile?.id || authData.user.id,
        accountStatus: userProfile?.account_status || null,
      });

      if (userProfile.account_status !== 'Active') {
        await logoutUser();
        setServerError(
          `This account is currently ${userProfile.account_status}. Please contact an administrator.`
        );
        return;
      }

      await completeAuthSession(authData.session, userProfile);

      const fallbackTarget = userProfile.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard';
      const fromPath = location.state?.from;
      const safeTarget =
        fromPath &&
        ((userProfile.role === 'admin' && fromPath.startsWith('/admin')) ||
          (userProfile.role !== 'admin' && fromPath.startsWith('/customer')))
          ? fromPath
          : fallbackTarget;

      console.info('[CCMS Auth] Role identified', {
        role: userProfile.role,
        targetRoute: safeTarget,
      });

      navigate(safeTarget, { replace: true });
      console.info('[CCMS Auth] Dashboard redirect completed', { targetRoute: safeTarget });
    } catch (err) {
      const msg = err.message || 'Sign in failed.';
      console.error('[CCMS Auth] Login flow failed:', { message: msg });
      setServerError(msg);
      if (msg.toLowerCase().includes('verify your email')) {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <div className="auth-page">
        <div className="auth-card">
          <div style={{ marginBottom: 20 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Sign In to CCMS</h1>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              Access your Customer or Administrator portal securely.
            </p>
          </div>

          {!isConfigured && (
            <ErrorAlert
              variant="warning"
              message="Supabase is not configured in this build. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel Environment Variables and redeploy."
            />
          )}

          <ErrorAlert message={serverError} variant="error" />
          <ErrorAlert message={resendMsg} variant="success" />

          {needsVerification && (
            <div style={{ marginBottom: 16 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResendVerification}
                disabled={resending}
              >
                <MailCheck size={15} />
                {resending ? 'Sending Verification Email...' : 'Resend Verification Email'}
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={values.email}
                onChange={handleChange}
                autoComplete="email"
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Enter your password"
                  value={values.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 18,
                fontSize: 13,
              }}
            >
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember email</span>
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              <LogIn size={16} />
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p style={{ margin: '18px 0 0', fontSize: 14, textAlign: 'center', color: 'var(--text-secondary)' }}>
            New customer? <Link to="/register">Register an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
