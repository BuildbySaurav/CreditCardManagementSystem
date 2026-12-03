import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Download, History, Plus, Search } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import {
  adminCreateDemoTransaction,
  fetchAllCards,
  fetchAllTransactions,
} from '../../services/adminService';
import {
  formatCurrency,
  formatDateTime,
  getTransactionReceiverInfo,
  getTransactionSenderInfo,
} from '../../utils/formatting';
import { downloadTransactionReceiptPdf } from '../../utils/pdfReceipt';
import {
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  validateDemoTransactionForm,
} from '../../utils/validation';

export default function TransactionManagementPage() {
  const [transactions, setTransactions] = useState([]);
  const [cards, setCards] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    card_id: '',
    merchant_name: '',
    merchant_category: 'Technology',
    amount: '',
    transaction_type: 'Purchase',
    transaction_status: 'Successful',
    description: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [txnData, cardData] = await Promise.all([fetchAllTransactions(), fetchAllCards()]);
      setTransactions(txnData);
      setCards(cardData);
      if (cardData.length > 0 && !form.card_id) {
        setForm((f) => ({ ...f, card_id: cardData[0].id }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [form.card_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async () => {
    const errs = validateDemoTransactionForm(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const created = await adminCreateDemoTransaction(form);
      setSuccess(`Demonstration transaction ${created.transaction_reference} recorded.`);
      setCreateOpen(false);
      setForm((f) => ({ ...f, merchant_name: '', amount: '', description: '' }));
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filtered = transactions.filter((t) => {
    if (typeFilter !== 'All' && t.transaction_type !== typeFilter) return false;
    if (statusFilter !== 'All' && t.transaction_status !== statusFilter) return false;
    if (dateFrom && new Date(t.transaction_date) < new Date(`${dateFrom}T00:00:00`)) return false;
    if (dateTo && new Date(t.transaction_date) > new Date(`${dateTo}T23:59:59`)) return false;
    if (amountMin !== '' && Number(t.amount) < Number(amountMin)) return false;
    if (amountMax !== '' && Number(t.amount) > Number(amountMax)) return false;
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return (
      t.transaction_reference?.toLowerCase().includes(term) ||
      t.merchant_name?.toLowerCase().includes(term) ||
      t.sender_name?.toLowerCase().includes(term) ||
      t.receiver_name?.toLowerCase().includes(term) ||
      t.profiles?.full_name?.toLowerCase().includes(term) ||
      t.credit_cards?.card_reference?.toLowerCase().includes(term)
    );
  });

  const selectedSender = getTransactionSenderInfo(selectedTxn);
  const selectedReceiver = getTransactionReceiverInfo(selectedTxn);
  const selectedCurrency =
    selectedTxn?.currency || (selectedTxn?.transaction_type === 'DEMO_TRANSFER' ? 'INR' : 'USD');

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaction Management</h1>
          <p className="page-description">
            Inspect system-wide fictional demonstration transactions, demo transfers, and PDF receipts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/demo-transfers" className="btn btn-navy">
            <ArrowRightLeft size={16} /> New Demo Transfer (INR)
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setFormErrors({});
              setCreateOpen(true);
            }}
            disabled={cards.length === 0}
          >
            <Plus size={16} /> Record Card Transaction
          </button>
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
              placeholder="Search reference, sender, receiver..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 'auto' }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            className="form-control"
            style={{ width: 'auto' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            {TRANSACTION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto' }}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
          />
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto' }}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
          />
          <input
            type="number"
            min="0"
            className="form-control"
            style={{ width: 115 }}
            placeholder="Min amt"
            value={amountMin}
            onChange={(e) => setAmountMin(e.target.value)}
          />
          <input
            type="number"
            min="0"
            className="form-control"
            style={{ width: 115 }}
            placeholder="Max amt"
            value={amountMax}
            onChange={(e) => setAmountMax(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading system transactions..." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={History} title="No transactions found" description="No demonstration transactions match your filters." />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Sender</th>
                  <th>Receiver</th>
                  <th>Amount</th>
                  <th>Date &amp; Time</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Indicator</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((txn) => {
                  const sender = getTransactionSenderInfo(txn);
                  const receiver = getTransactionReceiverInfo(txn);
                  const currency = txn.currency || (txn.transaction_type === 'DEMO_TRANSFER' ? 'INR' : 'USD');
                  return (
                    <tr key={txn.id}>
                      <td className="mono">{txn.transaction_reference}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{sender.name}</div>
                        <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {sender.maskedAccount}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{receiver.name}</div>
                        <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {receiver.maskedAccount}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(txn.amount, currency)}</td>
                      <td>{formatDateTime(txn.transaction_date)}</td>
                      <td>{txn.transaction_type}</td>
                      <td><StatusBadge status={txn.transaction_status} /></td>
                      <td><span className="badge badge-warning">DEMO</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedTxn(txn)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-navy btn-sm"
                            onClick={() => downloadTransactionReceiptPdf(txn)}
                          >
                            <Download size={14} /> PDF
                          </button>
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
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        title={`Transaction ${selectedTxn?.transaction_reference || ''}`}
        footer={
          <>
            {selectedTxn && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => downloadTransactionReceiptPdf(selectedTxn)}
              >
                <Download size={15} /> Download Receipt
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedTxn(null)}>
              Close
            </button>
          </>
        }
      >
        {selectedTxn && (
          <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="alert alert-warning" style={{ marginBottom: 4 }}>
              <strong>DEMO TRANSACTION / NOT A REAL PAYMENT</strong>
            </div>
            <div><strong>Sender:</strong> {selectedSender.name} ({selectedSender.maskedAccount})</div>
            <div><strong>Receiver:</strong> {selectedReceiver.name} ({selectedReceiver.maskedAccount})</div>
            <div><strong>Amount:</strong> {formatCurrency(selectedTxn.amount, selectedCurrency)}</div>
            <div><strong>Type / Status:</strong> {selectedTxn.transaction_type} — {selectedTxn.transaction_status}</div>
            <div><strong>Description:</strong> {selectedTxn.description || '—'}</div>
            <div><strong>Timestamp:</strong> {formatDateTime(selectedTxn.transaction_date)}</div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Record Demonstration Card Transaction"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCreate} disabled={busy}>
              {busy ? 'Recording...' : 'Save Demo Transaction'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Target Credit Card</label>
            <select
              className="form-control"
              value={form.card_id}
              onChange={(e) => setForm((f) => ({ ...f, card_id: e.target.value }))}
            >
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.card_reference} — {c.cardholder_name} ({c.card_status})
                </option>
              ))}
            </select>
            {formErrors.card_id && <span className="form-error">{formErrors.card_id}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Merchant Name (Fictional)</label>
            <input
              className="form-control"
              value={form.merchant_name}
              onChange={(e) => setForm((f) => ({ ...f, merchant_name: e.target.value }))}
              placeholder="e.g. Horizon Bookstore"
            />
            {formErrors.merchant_name && <span className="form-error">{formErrors.merchant_name}</span>}
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                className="form-control"
                value={form.merchant_category}
                onChange={(e) => setForm((f) => ({ ...f, merchant_category: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Amount (USD Demo)</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
              {formErrors.amount && <span className="form-error">{formErrors.amount}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select
                className="form-control"
                value={form.transaction_type}
                onChange={(e) => setForm((f) => ({ ...f, transaction_type: e.target.value }))}
              >
                {['Purchase', 'Refund', 'Adjustment'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={form.transaction_status}
                onChange={(e) => setForm((f) => ({ ...f, transaction_status: e.target.value }))}
              >
                {['Successful', 'Pending', 'Failed'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <input
              className="form-control"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Demonstration record description"
            />
          </div>
        </div>
      </Modal>
    </PortalLayout>
  );
}
