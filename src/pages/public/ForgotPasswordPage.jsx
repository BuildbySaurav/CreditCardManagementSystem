import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import ErrorAlert from '../../components/common/ErrorAlert';
import { requestPasswordReset } from '../../services/authService';
import { validateEmail } from '../../utils/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSuccess(
        'If an account exists for that email address, a Supabase password recovery link has been sent.'
      );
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
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Reset Password</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Enter your registered email address to receive a password recovery link.
          </p>

          <ErrorAlert message={error} variant="error" />
          <ErrorAlert message={success} variant="success" />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              <Mail size={16} />
              {submitting ? 'Sending Recovery Link...' : 'Send Reset Link'}
            </button>
          </form>

          <p style={{ margin: '18px 0 0', fontSize: 14, textAlign: 'center' }}>
            <Link to="/login">Back to Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
