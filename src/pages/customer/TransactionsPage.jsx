import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, History, Search } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { fetchCustomerCards } from '../../services/cardService';
import { fetchCustomerTransactions } from '../../services/transactionService';
import {
  formatCurrency,
  formatDateTime,
  getTransactionReceiverInfo,
  getTransactionSenderInfo,
} from '../../utils/formatting';
import { downloadTransactionReceiptPdf } from '../../utils/pdfReceipt';
import { TRANSACTION_STATUSES, TRANSACTION_TYPES } from '../../utils/validation';

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [cards, setCards] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    type: 'All',
    status: 'All',
    cardId: 'All',
    dateFrom: '',
    dateTo: '',
    amountMin: '',
    amountMax: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const [txnData, cardData] = await Promise.all([
        fetchCustomerTransactions(user.id, filters),
        fetchCustomerCards(user.id),
      ]);
      setTransactions(txnData);
      setCards(cardData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id, filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const demoTransferCount = transactions.filter((t) => t.transaction_type === 'DEMO_TRANSFER').length;
  const totalInrTransfers = transactions
    .filter((t) => t.transaction_type === 'DEMO_TRANSFER')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transaction History</h1>
          <p className="page-description">
            Simulated demonstration transactions associated with your accounts.
          </p>
        </div>
        <span className="badge badge-warning">DEMO LEDGER ONLY</span>
      </div>

      <div className="stats-grid" style={{ marginBottom: 18 }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Matching Transactions</div>
            <div className="stat-value">{transactions.length}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Simulated Demo Transfers</div>
            <div className="stat-value">{demoTransferCount}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Demo Transfer Volume (INR)</div>
            <div className="stat-value" style={{ color: 'var(--royal-600)' }}>
              {formatCurrency(totalInrTransfers, 'INR')}
            </div>
          </div>
        </div>
      </div>

      <div className="card card-body" style={{ marginBottom: 16 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-search">
            <Search size={16} />
            <input
              type="text"
              className="form-control"
              placeholder="Search reference, sender, receiver..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
          </div>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 145 }}
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            aria-label="Filter by transaction type"
          >
            <option value="All">All Types</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 145 }}
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            aria-label="Filter by transaction status"
          >
            <option value="All">All Statuses</option>
            {TRANSACTION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 165 }}
            value={filters.cardId}
            onChange={(e) => setFilters((f) => ({ ...f, cardId: e.target.value }))}
            aria-label="Filter by card"
          >
            <option value="All">All Cards</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.card_type} (••{c.last_four})
              </option>
            ))}
          </select>

          <input
            type="date"
            className="form-control"
            style={{ width: 'auto' }}
            value={filters.dateFrom}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            aria-label="From date"
          />
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto' }}
            value={filters.dateTo}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            aria-label="To date"
          />
          <input
            type="number"
            min="0"
            className="form-control"
            style={{ width: 120 }}
            placeholder="Min amt"
            value={filters.amountMin}
            onChange={(e) => setFilters((f) => ({ ...f, amountMin: e.target.value }))}
            aria-label="Minimum amount"
          />
          <input
            type="number"
            min="0"
            className="form-control"
            style={{ width: 120 }}
            placeholder="Max amt"
            value={filters.amountMax}
            onChange={(e) => setFilters((f) => ({ ...f, amountMax: e.target.value }))}
            aria-label="Maximum amount"
          />
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadData} />

      {loading ? (
        <LoadingState message="Loading transaction history..." />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={History}
          title="No transactions match your filters"
          description="Try clearing search filters or wait for demonstration transactions to be recorded."
        />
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
                {transactions.map((txn) => {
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
                      <td style={{ fontWeight: 700 }}>{formatCurrency(txn.amount, currency)}</td>
                      <td>{formatDateTime(txn.transaction_date)}</td>
                      <td>{txn.transaction_type}</td>
                      <td><StatusBadge status={txn.transaction_status} /></td>
                      <td>
                        <span className="badge badge-warning">DEMO</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link to={`/customer/transactions/${txn.id}`} className="btn btn-secondary btn-sm">
                            View
                          </Link>
                          <button
                            type="button"
                            className="btn btn-navy btn-sm"
                            onClick={() => downloadTransactionReceiptPdf(txn)}
                            title="Download PDF Receipt"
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
    </PortalLayout>
  );
}
