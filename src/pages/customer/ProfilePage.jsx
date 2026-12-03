import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { updateOwnProfile } from '../../services/authService';
import { validateProfileForm } from '../../utils/validation';
import { formatDateTime } from '../../utils/formatting';

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [values, setValues] = useState({
    full_name: '',
    phone: '',
    address: '',
  });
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

    const validationErrors = validateProfileForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile(user.id, values);
      await refreshProfile();
      setSuccess('Your profile has been updated in Supabase.');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-description">Manage your personal contact information.</p>
        </div>
      </div>

      <ErrorAlert message={serverError} variant="error" />
      <ErrorAlert message={success} variant="success" />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
            <StatusBadge status={profile?.account_status || 'Active'} />
          </div>
          <form className="card-body" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-control" value={profile?.email || ''} disabled />
              <span className="form-hint">Email address is locked to your authentication account.</span>
            </div>

            <div className="form-group">
              <label htmlFor="full_name" className="form-label">Full Name</label>
              <input
                id="full_name"
                className="form-control"
                value={values.full_name}
                onChange={(e) => setValues((v) => ({ ...v, full_name: e.target.value }))}
              />
              {errors.full_name && <span className="form-error">{errors.full_name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="phone" className="form-label">Phone Number</label>
              <input
                id="phone"
                className="form-control"
                value={values.phone}
                onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))}
              />
              {errors.phone && <span className="form-error">{errors.phone}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="address" className="form-label">Residential Address</label>
              <textarea
                id="address"
                rows={3}
                className="form-control"
                value={values.address}
                onChange={(e) => setValues((v) => ({ ...v, address: e.target.value }))}
              />
              {errors.address && <span className="form-error">{errors.address}</span>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving Changes...' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Account Metadata</h3>
          </div>
          <div className="card-body" style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div><strong>Account Role:</strong> <span style={{ textTransform: 'capitalize' }}>{profile?.role}</span></div>
            <div><strong>Account Status:</strong> {profile?.account_status}</div>
            <div><strong>Member Since:</strong> {formatDateTime(profile?.created_at)}</div>
            <div><strong>Last Updated:</strong> {formatDateTime(profile?.updated_at)}</div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
