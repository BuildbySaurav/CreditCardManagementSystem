import { useCallback, useEffect, useState } from 'react';
import { Database, Download, Search, ShieldCheck } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import {
  fetchAllApplications,
  fetchAllCards,
  fetchAllTransactions,
} from '../../services/adminService';
import { exportToCsv, formatCurrency, formatDate } from '../../utils/formatting';

export default function DatasetManagementPage() {
  const [activeTab, setActiveTab] = useState('transactions');
  const [transactions, setTransactions] = useState([]);
  const [applications, setApplications] = useState([]);
  const [cards, setCards] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDatasets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [txnData, appData, cardData] = await Promise.all([
        fetchAllTransactions(),
        fetchAllApplications(),
        fetchAllCards(),
      ]);
      setTransactions(txnData);
      setApplications(appData);
      setCards(cardData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDatasets();
  }, [loadDatasets]);

  const term = search.trim().toLowerCase();

  const filteredTxns = transactions.filter((t) => {
    if (!term) return true;
    return (
      t.transaction_reference?.toLowerCase().includes(term) ||
      t.merchant_name?.toLowerCase().includes(term) ||
      t.transaction_type?.toLowerCase().includes(term) ||
      t.transaction_status?.toLowerCase().includes(term)
    );
  });

  const filteredApps = applications.filter((a) => {
    if (!term) return true;
    return (
      a.application_reference?.toLowerCase().includes(term) ||
      a.requested_card_type?.toLowerCase().includes(term) ||
      a.employment_type?.toLowerCase().includes(term) ||
      a.application_status?.toLowerCase().includes(term)
    );
  });

  const filteredCards = cards.filter((c) => {
    if (!term) return true;
    return (
      c.card_reference?.toLowerCase().includes(term) ||
      c.card_type?.toLowerCase().includes(term) ||
      c.card_network?.toLowerCase().includes(term) ||
      c.card_status?.toLowerCase().includes(term)
    );
  });

  const handleExport = () => {
    if (activeTab === 'transactions') {
      exportToCsv(
        'ccms-transactions-dataset.csv',
        [
          { label: 'Transaction Reference', key: 'transaction_reference' },
          { label: 'Card Reference', accessor: (r) => r.credit_cards?.card_reference || '' },
          { label: 'Merchant', key: 'merchant_name' },
          { label: 'Category', key: 'merchant_category' },
          { label: 'Type', key: 'transaction_type' },
          { label: 'Status', key: 'transaction_status' },
          { label: 'Amount', key: 'amount' },
          { label: 'Date', key: 'transaction_date' },
        ],
        filteredTxns
      );
    } else if (activeTab === 'applications') {
      // Excludes confidential PII (address, phone, DOB, email) from analytical export
      exportToCsv(
        'ccms-applications-dataset.csv',
        [
          { label: 'Application Reference', key: 'application_reference' },
          { label: 'Requested Card Type', key: 'requested_card_type' },
          { label: 'Employment Type', key: 'employment_type' },
          { label: 'Monthly Income', key: 'monthly_income' },
          { label: 'Status', key: 'application_status' },
          { label: 'Submitted At', key: 'submitted_at' },
          { label: 'Reviewed At', key: 'reviewed_at' },
        ],
        filteredApps
      );
    } else {
      exportToCsv(
        'ccms-cards-summary-dataset.csv',
        [
          { label: 'Card Reference', key: 'card_reference' },
          { label: 'Card Type', key: 'card_type' },
          { label: 'Card Network', key: 'card_network' },
          { label: 'Credit Limit', key: 'credit_limit' },
          { label: 'Available Credit', key: 'available_credit' },
          { label: 'Outstanding Balance', key: 'outstanding_balance' },
          { label: 'Card Status', key: 'card_status' },
        ],
        filteredCards
      );
    }
  };

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dataset Management</h1>
          <p className="page-description">
            Administrator-only demonstration dataset explorer with sanitized CSV export.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleExport} disabled={loading}>
          <Download size={16} /> Export Current CSV
        </button>
      </div>

      <div className="alert alert-info">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13 }}>
          Dataset exports omit confidential personal identifiers (emails, phone numbers, residential addresses, DOBs)
          and never contain real payment credentials.
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadDatasets} />

      <div className="stats-grid" style={{ marginBottom: 18 }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Transactions Dataset</div>
            <div className="stat-value">{transactions.length}</div>
          </div>
          <div className="stat-icon"><Database size={18} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Applications Dataset</div>
            <div className="stat-value">{applications.length}</div>
          </div>
          <div className="stat-icon"><Database size={18} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Cards Summary Dataset</div>
            <div className="stat-value">{cards.length}</div>
          </div>
          <div className="stat-icon"><Database size={18} /></div>
        </div>
      </div>

      <div className="card card-body" style={{ marginBottom: 16 }}>
        <div className="toolbar" style={{ marginBottom: 0, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              ['transactions', 'Transactions'],
              ['applications', 'Applications'],
              ['cards', 'Card Summaries'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${activeTab === key ? 'btn-navy' : 'btn-secondary'}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="toolbar-search">
            <Search size={16} />
            <input
              className="form-control"
              placeholder="Filter dataset rows..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading dataset records..." />
      ) : (
        <div className="card">
          <div className="table-responsive">
            {activeTab === 'transactions' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Card Ref</th>
                    <th>Merchant</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTxns.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.transaction_reference}</td>
                      <td className="mono">{r.credit_cards?.card_reference}</td>
                      <td>{r.merchant_name}</td>
                      <td>{r.merchant_category}</td>
                      <td>{r.transaction_type}</td>
                      <td>{formatCurrency(r.amount)}</td>
                      <td><StatusBadge status={r.transaction_status} /></td>
                      <td>{formatDate(r.transaction_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'applications' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Card Type</th>
                    <th>Employment</th>
                    <th>Monthly Income</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.application_reference}</td>
                      <td>{r.requested_card_type}</td>
                      <td>{r.employment_type}</td>
                      <td>{formatCurrency(r.monthly_income)}</td>
                      <td><StatusBadge status={r.application_status} /></td>
                      <td>{formatDate(r.submitted_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'cards' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Card Ref</th>
                    <th>Network</th>
                    <th>Type</th>
                    <th>Credit Limit</th>
                    <th>Available</th>
                    <th>Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCards.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.card_reference}</td>
                      <td>{r.card_network}</td>
                      <td>{r.card_type}</td>
                      <td>{formatCurrency(r.credit_limit)}</td>
                      <td>{formatCurrency(r.available_credit)}</td>
                      <td>{formatCurrency(r.outstanding_balance)}</td>
                      <td><StatusBadge status={r.card_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
