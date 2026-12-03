import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, MailCheck, UserPlus, X } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchProfile,
  registerCustomer,
  resendConfirmationEmail,
} from '../../services/authService';
import { evaluatePasswordStrength, validateRegistrationForm } from '../../utils/validation';

export default function RegisterPage() {
  const {
    isAuthenticated,
    profile,
    profileLoading,
    isAdmin,
    isConfigured,
    completeAuthSession,
  } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState('');
  const [resendStatus, setResendStatus] = useState('');
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (isAuthenticated && !submitting && !profileLoading && profile?.account_status === 'Active') {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/customer/dashboard'} replace />;
  }

  const pwEval = evaluatePasswordStrength(values.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleResend = async () => {
    if (!awaitingEmailConfirm) return;
    setResending(true);
    setResendStatus('');
    setServerError('');
    try {
      await resendConfirmationEmail(awaitingEmailConfirm);
      setResendStatus('Verification email resent! Please check your inbox and spam folder.');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setResendStatus('');

    const validationErrors = validateRegistrationForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!isConfigured) {
      setServerError(
        'Supabase is not configured in this build. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel Environment Variables.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const data = await registerCustomer(values);
      if (data?.session && data?.user) {
        const userProfile = await fetchProfile(data.user.id);
        await completeAuthSession(data.session, userProfile);
        navigate('/customer/dashboard', { replace: true });
      } else {
        setAwaitingEmailConfirm(values.email.trim().toLowerCase());
      }
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <div className="auth-page">
        <div className="auth-card" style={{ maxWidth: 500 }}>
          <div style={{ marginBottom: 20 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Create Customer Account</h1>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              Register for the CCMS academic prototype portal.
            </p>
          </div>

          {!isConfigured && (
            <ErrorAlert
              variant="warning"
              message="Supabase is not configured in this build. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel Environment Variables and redeploy."
            />
          )}

          <ErrorAlert message={serverError} variant="error" />
          <ErrorAlert message={resendStatus} variant="success" />

          {awaitingEmailConfirm ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <ErrorAlert
                variant="success"
                message={`Account created for ${awaitingEmailConfirm}! Please open your email inbox and click the verification link before signing in.`}
              />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to="/login" className="btn btn-primary btn-sm">
                  Go to Sign In
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResend}
                  disabled={resending}
                >
                  <MailCheck size={15} />
                  {resending ? 'Resending...' : 'Resend Verification Email'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="fullName" className="form-label">
                  Full Name
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Aarav Sharma"
                  value={values.fullName}
                  onChange={handleChange}
                  autoComplete="name"
                />
                {errors.fullName && <span className="form-error">{errors.fullName}</span>}
              </div>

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
                <label htmlFor="phone" className="form-label">
                  Phone Number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className="form-control"
                  placeholder="+91 98111 20001"
                  value={values.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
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
                    placeholder="Create a strong password"
                    value={values.password}
                    onChange={handleChange}
                    autoComplete="new-password"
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
                {values.password && (
                  <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-secondary)' }}>
                    Strength: <strong>{pwEval.label}</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                      {[
                        ['8+ chars', pwEval.checks.minLength],
                        ['Uppercase', pwEval.checks.hasUpper],
                        ['Lowercase', pwEval.checks.hasLower],
                        ['Number', pwEval.checks.hasNumber],
                        ['Symbol', pwEval.checks.hasSpecial],
                      ].map(([lbl, ok]) => (
                        <span
                          key={lbl}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            color: ok ? '#059669' : 'var(--text-muted)',
                          }}
                        >
                          {ok ? <Check size={12} /> : <X size={12} />} {lbl}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword" className="form-label">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Re-enter your password"
                  value={values.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 6 }}
                disabled={submitting}
              >
                <UserPlus size={16} />
                {submitting ? 'Creating Account...' : 'Create Customer Account'}
              </button>
            </form>
          )}

          <p style={{ margin: '18px 0 0', fontSize: 14, textAlign: 'center', color: 'var(--text-secondary)' }}>
            Already have an account? <Link to="/login">Sign in here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
