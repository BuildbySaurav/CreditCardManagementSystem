import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../contexts/AuthContext';
import { submitCardApplication } from '../../services/applicationService';
import { CARD_TYPES, EMPLOYMENT_TYPES, validateApplicationForm } from '../../utils/validation';

export default function ApplyCardPage() {
  const { user, profile, refreshUnreadCount } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    full_name: profile?.full_name || '',
    date_of_birth: '',
    email: profile?.email || user?.email || '',
    phone: profile?.phone || '',
    address: profile?.address || '',
    employment_type: 'Salaried',
    employment_details: '',
    monthly_income: '',
    requested_card_type: 'Classic',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSubmittedRef('');

    const validationErrors = validateApplicationForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitCardApplication(user.id, values);
      setSubmittedRef(created.application_reference);
      await refreshUnreadCount();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Apply for a Credit Card</h1>
          <p className="page-description">
            Submit a new demonstration credit card application for administrative review.
          </p>
        </div>
        <Link to="/customer/applications" className="btn btn-secondary">
          View Application History
        </Link>
      </div>

      <ErrorAlert message={serverError} variant="error" />

      {submittedRef ? (
        <div className="card card-body" style={{ maxWidth: 640 }}>
          <ErrorAlert
            variant="success"
            message={`Application submitted successfully! Reference Number: ${submittedRef}. Initial Status: Pending.`}
          />
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Your application has been saved in Supabase and an automatic notification has been added to your inbox.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/customer/applications')}
            >
              Track Application Status
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSubmittedRef('')}
            >
              Submit Another Application
            </button>
          </div>
        </div>
      ) : (
        <div className="card" style={{ maxWidth: 860 }}>
          <div className="card-header">
            <h3 className="card-title">Applicant Information</h3>
          </div>
          <form className="card-body" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="full_name" className="form-label">Full Name</label>
                <input
                  id="full_name"
                  name="full_name"
                  className="form-control"
                  value={values.full_name}
                  onChange={handleChange}
                />
                {errors.full_name && <span className="form-error">{errors.full_name}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="date_of_birth" className="form-label">Date of Birth</label>
                <input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  className="form-control"
                  value={values.date_of_birth}
                  onChange={handleChange}
                />
                {errors.date_of_birth && <span className="form-error">{errors.date_of_birth}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email" className="form-label">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="form-control"
                  value={values.email}
                  onChange={handleChange}
                />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phone" className="form-label">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className="form-control"
                  value={values.phone}
                  onChange={handleChange}
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="address" className="form-label">Residential Address</label>
                <input
                  id="address"
                  name="address"
                  className="form-control"
                  placeholder="Street, City, State, Postal Code"
                  value={values.address}
                  onChange={handleChange}
                />
                {errors.address && <span className="form-error">{errors.address}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="employment_type" className="form-label">Employment Type</label>
                <select
                  id="employment_type"
                  name="employment_type"
                  className="form-control"
                  value={values.employment_type}
                  onChange={handleChange}
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                {errors.employment_type && <span className="form-error">{errors.employment_type}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="monthly_income" className="form-label">Monthly Income (USD Demo)</label>
                <input
                  id="monthly_income"
                  name="monthly_income"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control"
                  placeholder="e.g. 5500"
                  value={values.monthly_income}
                  onChange={handleChange}
                />
                {errors.monthly_income && <span className="form-error">{errors.monthly_income}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="requested_card_type" className="form-label">Requested Card Type</label>
                <select
                  id="requested_card_type"
                  name="requested_card_type"
                  className="form-control"
                  value={values.requested_card_type}
                  onChange={handleChange}
                >
                  {CARD_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                {errors.requested_card_type && <span className="form-error">{errors.requested_card_type}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="employment_details" className="form-label">Employment Details</label>
                <input
                  id="employment_details"
                  name="employment_details"
                  className="form-control"
                  placeholder="Company / Role / University"
                  value={values.employment_details}
                  onChange={handleChange}
                />
                {errors.employment_details && <span className="form-error">{errors.employment_details}</span>}
              </div>
            </div>

            <div style={{ marginTop: 22, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Link to="/customer/dashboard" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <FilePlus2 size={16} />
                {submitting ? 'Submitting Application...' : 'Submit Card Application'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
