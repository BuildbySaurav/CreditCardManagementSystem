import { useEffect, useState } from 'react';
import { Save, Shield } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { updateOwnProfile } from '../../services/authService';
import { validateProfileForm } from '../../utils/validation';
import { formatDateTime } from '../../utils/formatting';

export default function AdminProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [values, setValues] = useState({ full_name: '', phone: '', address: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setValues({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        address: profile.address || '',
      });
    }
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccess('');
    const errs = validateProfileForm(values);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile(user.id, values);
      await refreshProfile();
      setSuccess('Administrator profile updated.');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Profile</h1>
          <p className="page-description">Manage your authorized administrator account details.</p>
        </div>
      </div>

      <ErrorAlert message={serverError} variant="error" />
      <ErrorAlert message={success} variant="success" />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Admin Details</h3>
            <StatusBadge status={profile?.account_status || 'Active'} />
          </div>
          <form className="card-body" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-control" value={profile?.email || ''} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-control"
                value={values.full_name}
                onChange={(e) => setValues((v) => ({ ...v, full_name: e.target.value }))}
              />
              {errors.full_name && <span className="form-error">{errors.full_name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                className="form-control"
                value={values.phone}
                onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))}
              />
              {errors.phone && <span className="form-error">{errors.phone}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Office Address</label>
              <textarea
                rows={3}
                className="form-control"
                value={values.address}
                onChange={(e) => setValues((v) => ({ ...v, address: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Admin Profile'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={17} /> Authorization Info
            </h3>
          </div>
          <div className="card-body" style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div><strong>Role:</strong> Administrator</div>
            <div><strong>Account Created:</strong> {formatDateTime(profile?.created_at)}</div>
            <div><strong>Last Updated:</strong> {formatDateTime(profile?.updated_at)}</div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
