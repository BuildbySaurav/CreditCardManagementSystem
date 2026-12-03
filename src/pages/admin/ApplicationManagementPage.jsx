import { useCallback, useEffect, useState } from 'react';
import { CreditCard, FileText, Search } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import {
  adminIssueCardForApplication,
  adminReviewApplication,
  fetchAllApplications,
} from '../../services/adminService';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatting';
import { APPLICATION_STATUSES, CARD_NETWORKS, validateIssueCardForm } from '../../utils/validation';

export default function ApplicationManagementPage() {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedApp, setSelectedApp] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [issueApp, setIssueApp] = useState(null);
  const [issueForm, setIssueForm] = useState({
    cardNetwork: 'Visa',
    creditLimit: '5000',
    cardStatus: 'Active',
  });
  const [issueErrors, setIssueErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAllApplications();
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleDecision = async (status) => {
    if (!selectedApp) return;
    if (status === 'Rejected' && !rejectionReason.trim()) {
      setError('Please enter a rejection reason before rejecting the application.');
      return;
    }

    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await adminReviewApplication(selectedApp.id, status, rejectionReason);
      setSuccess(`Application ${selectedApp.application_reference} marked as ${status}.`);
      setSelectedApp(null);
      setRejectionReason('');
      await loadApplications();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleIssueCard = async () => {
    if (!issueApp) return;
    const errs = validateIssueCardForm(issueForm);
    if (Object.keys(errs).length > 0) {
      setIssueErrors(errs);
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const card = await adminIssueCardForApplication(issueApp.id, issueForm);
      setSuccess(`Issued fictional ${card.card_network} ${card.card_type} card (${card.card_reference}) for ${issueApp.full_name}.`);
      setIssueApp(null);
      await loadApplications();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = applications.filter((a) => {
    if (statusFilter !== 'All' && a.application_status !== statusFilter) return false;
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return (
      a.application_reference?.toLowerCase().includes(term) ||
      a.full_name?.toLowerCase().includes(term) ||
      a.email?.toLowerCase().includes(term) ||
      a.requested_card_type?.toLowerCase().includes(term)
    );
  });

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Application Management</h1>
          <p className="page-description">
            Review submitted applications, approve or reject requests, and issue demonstration credit cards.
          </p>
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadApplications} />
      <ErrorAlert message={success} variant="success" />

      <div className="card card-body" style={{ marginBottom: 16 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-search">
            <Search size={16} />
            <input
              className="form-control"
              placeholder="Search reference, applicant, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 'auto' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading applications..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No applications found" description="No card applications match your filter criteria." />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Applicant</th>
                  <th>Requested Card</th>
                  <th>Income</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => {
                  const hasCard = Boolean(app.credit_cards);
                  return (
                    <tr key={app.id}>
                      <td className="mono">{app.application_reference}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{app.full_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{app.email}</div>
                      </td>
                      <td>{app.requested_card_type}</td>
                      <td>{formatCurrency(app.monthly_income)}</td>
                      <td>{formatDate(app.submitted_at)}</td>
                      <td><StatusBadge status={app.application_status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setSelectedApp(app);
                              setRejectionReason(app.rejection_reason || '');
                            }}
                          >
                            Review
                          </button>
                          {app.application_status === 'Approved' && !hasCard && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setIssueApp(app);
                                setIssueErrors({});
                              }}
                            >
                              <CreditCard size={14} /> Issue Card
                            </button>
                          )}
                          {hasCard && (
                            <span className="badge badge-info mono">
                              {app.credit_cards.card_reference}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={`Review Application ${selectedApp?.application_reference || ''}`}
        footer={
          selectedApp && ['Pending', 'Under Review'].includes(selectedApp.application_status) ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => handleDecision('Under Review')}
              >
                Mark Under Review
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => handleDecision('Rejected')}
              >
                Reject
              </button>
              <button
                type="button"
                className="btn btn-success"
                disabled={busy}
                onClick={() => handleDecision('Approved')}
              >
                Approve
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedApp(null)}>
              Close
            </button>
          )
        }
      >
        {selectedApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>Status:</strong>
              <StatusBadge status={selectedApp.application_status} />
            </div>
            <div><strong>Applicant:</strong> {selectedApp.full_name} ({selectedApp.email})</div>
            <div><strong>Phone:</strong> {selectedApp.phone}</div>
            <div><strong>DOB:</strong> {formatDate(selectedApp.date_of_birth)}</div>
            <div><strong>Address:</strong> {selectedApp.address}</div>
            <div><strong>Employment:</strong> {selectedApp.employment_type} — {selectedApp.employment_details}</div>
            <div><strong>Monthly Income:</strong> {formatCurrency(selectedApp.monthly_income)}</div>
            <div><strong>Requested Card Type:</strong> {selectedApp.requested_card_type}</div>
            <div><strong>Submitted:</strong> {formatDateTime(selectedApp.submitted_at)}</div>
            {selectedApp.reviewed_at && (
              <div><strong>Reviewed:</strong> {formatDateTime(selectedApp.reviewed_at)}</div>
            )}

            {['Pending', 'Under Review'].includes(selectedApp.application_status) ? (
              <div className="form-group" style={{ marginTop: 8 }}>
                <label htmlFor="rejectionReason" className="form-label">
                  Rejection Reason (Required if rejecting)
                </label>
                <textarea
                  id="rejectionReason"
                  rows={3}
                  className="form-control"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter clear reason if rejecting application..."
                />
              </div>
            ) : selectedApp.rejection_reason ? (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                <strong>Rejection Reason:</strong> {selectedApp.rejection_reason}
              </div>
            ) : null}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(issueApp)}
        onClose={() => setIssueApp(null)}
        title={`Issue Fictional Credit Card (${issueApp?.application_reference || ''})`}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setIssueApp(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleIssueCard} disabled={busy}>
              {busy ? 'Issuing Card...' : 'Generate & Issue Card'}
            </button>
          </>
        }
      >
        {issueApp && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 14 }}>
              Issuing a fictional <strong>{issueApp.requested_card_type}</strong> card for{' '}
              <strong>{issueApp.full_name}</strong>.
            </div>
            <div className="form-group">
              <label htmlFor="cardNetwork" className="form-label">Card Network</label>
              <select
                id="cardNetwork"
                className="form-control"
                value={issueForm.cardNetwork}
                onChange={(e) => setIssueForm((f) => ({ ...f, cardNetwork: e.target.value }))}
              >
                {CARD_NETWORKS.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              {issueErrors.cardNetwork && <span className="form-error">{issueErrors.cardNetwork}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="creditLimit" className="form-label">Credit Limit (USD Demo)</label>
              <input
                id="creditLimit"
                type="number"
                className="form-control"
                value={issueForm.creditLimit}
                onChange={(e) => setIssueForm((f) => ({ ...f, creditLimit: e.target.value }))}
              />
              {issueErrors.creditLimit && <span className="form-error">{issueErrors.creditLimit}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="initialStatus" className="form-label">Initial Card Status</label>
              <select
                id="initialStatus"
                className="form-control"
                value={issueForm.cardStatus}
                onChange={(e) => setIssueForm((f) => ({ ...f, cardStatus: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Pending Activation">Pending Activation</option>
              </select>
              {issueErrors.cardStatus && <span className="form-error">{issueErrors.cardStatus}</span>}
            </div>
          </div>
        )}
      </Modal>
    </PortalLayout>
  );
}
