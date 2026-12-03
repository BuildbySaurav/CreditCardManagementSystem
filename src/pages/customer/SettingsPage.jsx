import { useCallback, useEffect, useState } from 'react';
import { Activity, KeyRound, Shield } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../contexts/AuthContext';
import { fetchUserActivityLogs, updatePassword } from '../../services/authService';
import { evaluatePasswordStrength } from '../../utils/validation';
import { formatDateTime } from '../../utils/formatting';

export default function SettingsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logError, setLogError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const loadActivity = useCallback(async () => {
    if (!user?.id) return;
    setLoadingLogs(true);
    setLogError('');
    try {
      const data = await fetchUserActivityLogs(user.id, 30);
      setLogs(data);
    } catch (err) {
      setLogError(err.message);
    } finally {
      setLoadingLogs(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    const pwEval = evaluatePasswordStrength(newPassword);
    if (!pwEval.valid) {
      setPwError(pwEval.message);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPwSuccess('Your password has been updated.');
    } catch (err) {
      setPwError(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings &amp; Account Activity</h1>
          <p className="page-description">Update security credentials and review your recorded account activity.</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start', marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={17} /> Change Password
            </h3>
          </div>
          <form className="card-body" onSubmit={handlePasswordChange} noValidate>
            <ErrorAlert message={pwError} variant="error" />
            <ErrorAlert message={pwSuccess} variant="success" />
            <div className="form-group">
              <label htmlFor="newPassword" className="form-label">New Password</label>
              <input
                id="newPassword"
                type="password"
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, symbol"
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={17} /> Security &amp; Privacy Controls
            </h3>
          </div>
          <div className="card-body" style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            <p>
              <strong>Session-Protected Card Viewing:</strong> Card details remain masked by default until your
              active Supabase session is verified.
            </p>
            <p style={{ marginBottom: 0 }}>
              <strong>Row Level Security (RLS):</strong> All queries are scoped strictly to your authenticated user ID
              in PostgreSQL.
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={17} /> Recent Account Activity
          </h3>
        </div>
        <ErrorAlert message={logError} variant="error" onRetry={loadActivity} />
        {loadingLogs ? (
          <LoadingState message="Loading account activity..." />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Entity</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No account activity logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td><span className="badge badge-neutral">{log.action}</span></td>
                      <td>{log.description}</td>
                      <td style={{ textTransform: 'capitalize' }}>{log.entity_type}</td>
                      <td>{formatDateTime(log.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
