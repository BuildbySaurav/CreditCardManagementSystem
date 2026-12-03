import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchAllCards,
  fetchAllCustomers,
  updateCustomerAccountStatus,
} from '../../services/adminService';
import { formatCurrency, formatDateTime } from '../../utils/formatting';

export default function CustomerManagementPage() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [cards, setCards] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [custData, cardData] = await Promise.all([fetchAllCustomers(), fetchAllCards()]);
      setCustomers(custData);
      setCards(cardData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (customer, nextStatus) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateCustomerAccountStatus(customer.id, nextStatus, user.id);
      setCustomers((prev) => prev.map((c) => (c.id === customer.id ? updated : c)));
      setSelectedCustomer(updated);
      setSuccess(`Updated ${customer.full_name} account status to ${nextStatus}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return (
      c.full_name?.toLowerCase().includes(term) ||
      c.email?.toLowerCase().includes(term) ||
      c.phone?.toLowerCase().includes(term)
    );
  });

  const customerCards = selectedCustomer
    ? cards.filter((card) => card.user_id === selectedCustomer.id)
    : [];

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Management</h1>
          <p className="page-description">Search registered customers, view associated cards, and manage status.</p>
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadData} />
      <ErrorAlert message={success} variant="success" />

      <div className="card card-body" style={{ marginBottom: 16 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-search">
            <Search size={16} />
            <input
              className="form-control"
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="badge badge-neutral">{filtered.length} customer(s)</span>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading customer directory..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="No customer profiles match your search." />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Cards</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cust) => {
                  const count = cards.filter((c) => c.user_id === cust.id).length;
                  return (
                    <tr key={cust.id}>
                      <td style={{ fontWeight: 600 }}>{cust.full_name}</td>
                      <td>{cust.email}</td>
                      <td>{cust.phone || '—'}</td>
                      <td>{count}</td>
                      <td><StatusBadge status={cust.account_status} /></td>
                      <td>{formatDateTime(cust.created_at)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedCustomer(cust)}
                        >
                          Manage
                        </button>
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
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={`Customer: ${selectedCustomer?.full_name || ''}`}
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setSelectedCustomer(null)}>
            Close
          </button>
        }
      >
        {selectedCustomer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14 }}>
            <div><strong>Email:</strong> {selectedCustomer.email}</div>
            <div><strong>Phone:</strong> {selectedCustomer.phone || '—'}</div>
            <div><strong>Address:</strong> {selectedCustomer.address || '—'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <strong>Account Status:</strong>
              <StatusBadge status={selectedCustomer.account_status} />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['Active', 'Suspended', 'Closed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`btn btn-sm ${selectedCustomer.account_status === st ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={busy || selectedCustomer.account_status === st}
                  onClick={() => handleStatusChange(selectedCustomer, st)}
                >
                  Set {st}
                </button>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 12 }}>
              <strong>Associated Credit Cards ({customerCards.length})</strong>
              {customerCards.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>No credit cards issued.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  {customerCards.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: 10,
                        border: '1px solid var(--border-light)',
                        borderRadius: 6,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                          {c.card_reference} ({c.masked_card_number})
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {c.card_network} {c.card_type} • Limit: {formatCurrency(c.credit_limit)}
                        </div>
                      </div>
                      <StatusBadge status={c.card_status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </PortalLayout>
  );
}
