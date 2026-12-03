import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../contexts/AuthContext';
import { updatePassword } from '../../services/authService';
import { evaluatePasswordStrength } from '../../utils/validation';

export default function ResetPasswordPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const pwEval = evaluatePasswordStrength(password);
    if (!pwEval.valid) {
      setError(pwEval.message);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      setSuccess('Your password has been updated successfully. Redirecting to login...');
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <div className="auth-page">
        <div className="auth-card">
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Set New Password</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Choose a strong password for your CCMS account.
          </p>

          {!isAuthenticated && (
            <ErrorAlert
              variant="warning"
              message="Open this page using the recovery link sent to your email so Supabase can verify your recovery token."
            />
          )}

          <ErrorAlert message={error} variant="error" />
          <ErrorAlert message={success} variant="success" />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="password" className="form-label">
                New Password
              </label>
              <input
                id="password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, symbol"
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting || !isAuthenticated}
            >
              <KeyRound size={16} />
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>

          <p style={{ margin: '18px 0 0', fontSize: 14, textAlign: 'center' }}>
            <Link to="/login">Return to Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
