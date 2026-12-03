import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Search } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { adminUpdateCardStatus, fetchAllCards } from '../../services/adminService';
import { formatCurrency, formatExpiry } from '../../utils/formatting';
import { CARD_STATUSES } from '../../utils/validation';

export default function CardManagementPage() {
  const [cards, setCards] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedCard, setSelectedCard] = useState(null);
  const [nextStatus, setNextStatus] = useState('Active');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAllCards();
      setCards(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const openManage = (card) => {
    setSelectedCard(card);
    setNextStatus(card.card_status);
    setReason(card.status_reason || '');
  };

  const handleUpdateStatus = async () => {
    if (!selectedCard) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await adminUpdateCardStatus(selectedCard.id, nextStatus, reason);
      setSuccess(`Updated card ${selectedCard.card_reference} status to ${nextStatus}.`);
      setSelectedCard(null);
      await loadCards();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = cards.filter((c) => {
    if (statusFilter !== 'All' && c.card_status !== statusFilter) return false;
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return (
      c.card_reference?.toLowerCase().includes(term) ||
      c.cardholder_name?.toLowerCase().includes(term) ||
      c.profiles?.email?.toLowerCase().includes(term) ||
      c.last_four?.includes(term)
    );
  });

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Card Management</h1>
          <p className="page-description">
            Inspect issued demonstration credit cards and administer card lifecycle statuses.
          </p>
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadCards} />
      <ErrorAlert message={success} variant="success" />

      <div className="card card-body" style={{ marginBottom: 16 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-search">
            <Search size={16} />
            <input
              className="form-control"
              placeholder="Search reference, holder, email, last 4..."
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
            <option value="All">All Card Statuses</option>
            {CARD_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading issued credit cards..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={CreditCard} title="No cards match your filter" description="Issue a card from an approved application or adjust filters." />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Card Ref</th>
                  <th>Cardholder</th>
                  <th>Masked Number</th>
                  <th>Type / Network</th>
                  <th>Expiry</th>
                  <th>Limit / Available</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((card) => (
                  <tr key={card.id}>
                    <td className="mono">{card.card_reference}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{card.cardholder_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{card.profiles?.email}</div>
                    </td>
                    <td className="mono">{card.masked_card_number}</td>
                    <td>{card.card_network} {card.card_type}</td>
                    <td className="mono">{formatExpiry(card.expiry_month, card.expiry_year, true)}</td>
                    <td>
                      <div>{formatCurrency(card.credit_limit)}</div>
                      <div style={{ fontSize: 12, color: '#059669' }}>
                        Avail: {formatCurrency(card.available_credit)}
                      </div>
                    </td>
                    <td><StatusBadge status={card.card_status} /></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openManage(card)}
                      >
                        Update Status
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
        isOpen={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        title={`Manage Card ${selectedCard?.card_reference || ''}`}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedCard(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleUpdateStatus} disabled={busy}>
              {busy ? 'Updating...' : 'Save Card Status'}
            </button>
          </>
        }
      >
        {selectedCard && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 14 }}>
              <strong>Holder:</strong> {selectedCard.cardholder_name} ({selectedCard.masked_card_number})
            </div>
            <div className="form-group">
              <label htmlFor="cardStatusSelect" className="form-label">Card Status</label>
              <select
                id="cardStatusSelect"
                className="form-control"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                {CARD_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="statusReason" className="form-label">Administrative Note / Reason</label>
              <input
                id="statusReason"
                className="form-control"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Optional status update reason"
              />
            </div>
          </div>
        )}
      </Modal>
    </PortalLayout>
  );
}
