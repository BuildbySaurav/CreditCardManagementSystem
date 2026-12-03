import { useCallback, useEffect, useState } from 'react';
import { ArrowRightLeft, CheckCircle2, Download, ShieldAlert } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import {
  adminCreateDemoTransfer,
  fetchAllCards,
  fetchAllCustomers,
  fetchAllTransactions,
} from '../../services/adminService';
import { formatCurrency, formatDateTime } from '../../utils/formatting';
import { downloadTransactionReceiptPdf } from '../../utils/pdfReceipt';
import { validateDemoTransferForm } from '../../utils/validation';

export default function DemoTransfersPage() {
  const [cards, setCards] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [demoTransfers, setDemoTransfers] = useState([]);
  const [form, setForm] = useState({
    sender_card_id: '',
    receiver_card_id: '',
    amount: '',
    description: 'Demo Account Transfer',
  });
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastCreated, setLastCreated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [allCards, allCustomers, allTxns] = await Promise.all([
        fetchAllCards(),
        fetchAllCustomers(),
        fetchAllTransactions(),
      ]);
      const activeCustomerIds = new Set(
        allCustomers.filter((c) => c.account_status === 'Active').map((c) => c.id)
      );
      const eligible = allCards.filter(
        (card) => card.card_status === 'Active' && activeCustomerIds.has(card.user_id)
      );

      setCustomers(allCustomers);
      setCards(eligible);
      setDemoTransfers(allTxns.filter((t) => t.transaction_type === 'DEMO_TRANSFER'));

      setForm((prev) => {
        if (prev.sender_card_id && prev.receiver_card_id) return prev;
        const first = eligible[0];
        const second = eligible.find((c) => c.user_id !== first?.user_id);
        return {
          ...prev,
          sender_card_id: first?.id || '',
          receiver_card_id: second?.id || '',
        };
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const customerMap = Object.fromEntries(customers.map((c) => [c.id, c]));
  const senderCard = cards.find((c) => c.id === form.sender_card_id) || null;
  const receiverCard = cards.find((c) => c.id === form.receiver_card_id) || null;

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    setError('');
    const validationErrors = validateDemoTransferForm({
      ...form,
      sender_user_id: senderCard?.user_id,
      receiver_user_id: receiverCard?.user_id,
      senderAvailable: senderCard?.available_credit,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setConfirmOpen(true);
  };

  const handleConfirmTransfer = async () => {
    setSubmitting(true);
    setError('');
    try {
      const created = await adminCreateDemoTransfer({
        senderCardId: form.sender_card_id,
        receiverCardId: form.receiver_card_id,
        amount: form.amount,
        description: form.description,
      });
      setLastCreated(created);
      setConfirmOpen(false);
      setForm((prev) => ({ ...prev, amount: '' }));
      await loadData();
    } catch (err) {
      setConfirmOpen(false);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatCardOption = (card) => {
    const owner = customerMap[card.user_id]?.full_name || card.cardholder_name;
    return `${owner} — ${card.masked_card_number} (${card.card_type} | Avail: ${formatCurrency(card.available_credit, 'INR')})`;
  };

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="page-title">Demo Transfers</h1>
            <span className="badge badge-warning">DEMO SIMULATION ONLY</span>
          </div>
          <p className="page-description">
            Create simulated INR transfers between fictional customer accounts for academic demonstration.
          </p>
        </div>
      </div>

      <div className="alert alert-info">
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13 }}>
          <strong>Academic Simulation Notice:</strong> Demo Transfers operate exclusively on fictional prototype
          accounts. No real banking network, payment gateway, or real funds are involved. Real Billing &amp;
          Payments remain disabled.
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadData} />

      {lastCreated && (
        <div
          className="card card-body"
          style={{
            marginBottom: 20,
            borderColor: 'var(--success-border)',
            backgroundColor: 'var(--success-bg)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <CheckCircle2 size={22} color="#059669" style={{ marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, color: 'var(--success-text)' }}>
                  Simulated Demo Transfer Completed ({lastCreated.transaction_reference})
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
                  {lastCreated.sender_name} ({lastCreated.sender_masked_account}) →{' '}
                  {lastCreated.receiver_name} ({lastCreated.receiver_masked_account}) •{' '}
                  <strong>{formatCurrency(lastCreated.amount, 'INR')}</strong>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-navy btn-sm"
              onClick={() => downloadTransactionReceiptPdf(lastCreated)}
            >
              <Download size={15} /> Download Receipt (PDF)
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading eligible fictional demo accounts..." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card" style={{ maxWidth: 820 }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Create Simulated INR Transfer</h3>
                <p className="card-subtitle">
                  Only Active fictional accounts belonging to different customers are eligible.
                </p>
              </div>
              <span className="badge badge-info">Admin Only</span>
            </div>

            <form className="card-body" onSubmit={handleReviewSubmit} noValidate>
              {cards.length < 2 ? (
                <ErrorAlert
                  variant="warning"
                  message="At least two Active fictional customer accounts belonging to different customers are required to simulate a demo transfer."
                />
              ) : (
                <>
                  <div className="form-grid">
                    <div className="form-group form-group-full">
                      <label htmlFor="sender_card_id" className="form-label">
                        Sender Fictional Account
                      </label>
                      <select
                        id="sender_card_id"
                        className="form-control"
                        value={form.sender_card_id}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, sender_card_id: e.target.value }));
                          setErrors((er) => ({ ...er, sender_card_id: '' }));
                        }}
                      >
                        <option value="">Select sender account...</option>
                        {cards.map((c) => (
                          <option key={c.id} value={c.id}>
                            {formatCardOption(c)}
                          </option>
                        ))}
                      </select>
                      {errors.sender_card_id && <span className="form-error">{errors.sender_card_id}</span>}
                    </div>

                    <div className="form-group form-group-full">
                      <label htmlFor="receiver_card_id" className="form-label">
                        Receiver Fictional Account
                      </label>
                      <select
                        id="receiver_card_id"
                        className="form-control"
                        value={form.receiver_card_id}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, receiver_card_id: e.target.value }));
                          setErrors((er) => ({ ...er, receiver_card_id: '' }));
                        }}
                      >
                        <option value="">Select receiver account...</option>
                        {cards
                          .filter((c) => !senderCard || c.user_id !== senderCard.user_id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {formatCardOption(c)}
                            </option>
                          ))}
                      </select>
                      {errors.receiver_card_id && (
                        <span className="form-error">{errors.receiver_card_id}</span>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="amount" className="form-label">
                        Amount (INR ₹)
                      </label>
                      <input
                        id="amount"
                        type="number"
                        min="1"
                        step="0.01"
                        className="form-control"
                        placeholder="e.g. 5000"
                        value={form.amount}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, amount: e.target.value }));
                          setErrors((er) => ({ ...er, amount: '' }));
                        }}
                      />
                      {errors.amount && <span className="form-error">{errors.amount}</span>}
                    </div>

                    <div className="form-group">
                      <label htmlFor="description" className="form-label">
                        Transaction Description
                      </label>
                      <input
                        id="description"
                        type="text"
                        className="form-control"
                        placeholder="Demo Account Transfer"
                        value={form.description}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, description: e.target.value }));
                          setErrors((er) => ({ ...er, description: '' }));
                        }}
                      />
                      {errors.description && <span className="form-error">{errors.description}</span>}
                    </div>
                  </div>

                  <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary">
                      <ArrowRightLeft size={16} /> Review Demo Transfer
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Simulated Demo Transfers ({demoTransfers.length})</h3>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Sender</th>
                    <th>Receiver</th>
                    <th>Amount</th>
                    <th>Date &amp; Time</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {demoTransfers.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No simulated demo transfers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    demoTransfers.map((txn) => (
                      <tr key={txn.id}>
                        <td className="mono">
                          {txn.transaction_reference}{' '}
                          <span className="badge badge-warning" style={{ marginLeft: 4 }}>DEMO</span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{txn.sender_name}</div>
                          <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {txn.sender_masked_account}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{txn.receiver_name}</div>
                          <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {txn.receiver_masked_account}
                          </div>
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(txn.amount, txn.currency || 'INR')}</td>
                        <td>{formatDateTime(txn.transaction_date)}</td>
                        <td><StatusBadge status={txn.transaction_status} /></td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => downloadTransactionReceiptPdf(txn)}
                          >
                            <Download size={14} /> PDF
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Simulated Demo Transfer"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmOpen(false)}>
              Back to Edit
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConfirmTransfer}
              disabled={submitting}
            >
              {submitting ? 'Processing Simulation...' : 'Confirm Demo Transfer'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
          <div className="alert alert-warning" style={{ marginBottom: 4 }}>
            <strong>DEMO TRANSACTION / NOT A REAL PAYMENT:</strong> Review the simulated transfer details below.
          </div>
          <div>
            <strong>Sender:</strong> {customerMap[senderCard?.user_id]?.full_name || senderCard?.cardholder_name} (
            <span className="mono">{senderCard?.masked_card_number}</span>)
          </div>
          <div>
            <strong>Receiver:</strong> {customerMap[receiverCard?.user_id]?.full_name || receiverCard?.cardholder_name} (
            <span className="mono">{receiverCard?.masked_card_number}</span>)
          </div>
          <div>
            <strong>Simulated Amount:</strong>{' '}
            <span style={{ fontSize: 17, fontWeight: 700 }}>{formatCurrency(form.amount, 'INR')}</span>
          </div>
          <div><strong>Description:</strong> {form.description}</div>
          <div><strong>Type / Status:</strong> DEMO_TRANSFER / COMPLETED (Simulated)</div>
        </div>
      </Modal>
    </PortalLayout>
  );
}
