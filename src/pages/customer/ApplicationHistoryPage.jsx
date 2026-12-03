import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, FileText } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { fetchCustomerApplications } from '../../services/applicationService';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatting';

export default function ApplicationHistoryPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchCustomerApplications(user.id);
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Application History</h1>
          <p className="page-description">Track the status of your submitted credit card applications.</p>
        </div>
        <Link to="/customer/apply" className="btn btn-primary">
          <FilePlus2 size={16} /> New Application
        </Link>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadApplications} />

      {loading ? (
        <LoadingState message="Loading your card applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications submitted yet"
          description="Submit an application to request a new demonstration credit card."
          action={
            <Link to="/customer/apply" className="btn btn-primary btn-sm">
              Apply for Credit Card
            </Link>
          }
        />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Requested Card</th>
                  <th>Employment</th>
                  <th>Monthly Income</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td className="mono">{app.application_reference}</td>
                    <td style={{ fontWeight: 600 }}>{app.requested_card_type}</td>
                    <td>{app.employment_type}</td>
                    <td>{formatCurrency(app.monthly_income)}</td>
                    <td>{formatDate(app.submitted_at)}</td>
                    <td>
                      <StatusBadge status={app.application_status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedApp(app)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={`Application ${selectedApp?.application_reference || ''}`}
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setSelectedApp(null)}>
            Close
          </button>
        }
      >
        {selectedApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Current Status</span>
              <StatusBadge status={selectedApp.application_status} />
            </div>
            <div><strong>Applicant Name:</strong> {selectedApp.full_name}</div>
            <div><strong>Date of Birth:</strong> {formatDate(selectedApp.date_of_birth)}</div>
            <div><strong>Requested Card:</strong> {selectedApp.requested_card_type}</div>
            <div><strong>Employment:</strong> {selectedApp.employment_type} — {selectedApp.employment_details}</div>
            <div><strong>Monthly Income:</strong> {formatCurrency(selectedApp.monthly_income)}</div>
            <div><strong>Address:</strong> {selectedApp.address}</div>
            <div><strong>Submitted At:</strong> {formatDateTime(selectedApp.submitted_at)}</div>
            {selectedApp.reviewed_at && (
              <div><strong>Reviewed At:</strong> {formatDateTime(selectedApp.reviewed_at)}</div>
            )}
            {selectedApp.rejection_reason && (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                <div>
                  <strong>Rejection Reason:</strong> {selectedApp.rejection_reason}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PortalLayout>
  );
}
