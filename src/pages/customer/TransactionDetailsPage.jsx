import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Receipt, ShieldAlert } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { fetchCustomerTransactionById } from '../../services/transactionService';
import {
  formatCurrency,
  formatDateTime,
  getTransactionReceiverInfo,
  getTransactionSenderInfo,
} from '../../utils/formatting';
import { downloadTransactionReceiptPdf } from '../../utils/pdfReceipt';

export default function TransactionDetailsPage() {
  const { transactionId } = useParams();
  const { user } = useAuth();
  const [txn, setTxn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTxn = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchCustomerTransactionById(user.id, transactionId);
      setTxn(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id, transactionId]);

  useEffect(() => {
    loadTxn();
  }, [loadTxn]);

  const sender = getTransactionSenderInfo(txn);
  const receiver = getTransactionReceiverInfo(txn);
  const currency = txn?.currency || (txn?.transaction_type === 'DEMO_TRANSFER' ? 'INR' : 'USD');

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <Link
            to="/customer/transactions"
            style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 8 }}
          >
            <ArrowLeft size={14} /> Back to Transactions
          </Link>
          <h1 className="page-title">Transaction Details</h1>
          <p className="page-description">Detailed breakdown and downloadable PDF receipt for this simulated record.</p>
        </div>
        {txn && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadTransactionReceiptPdf(txn)}
          >
            <Download size={16} /> Download Receipt
          </button>
        )}
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadTxn} />

      {loading ? (
        <LoadingState message="Loading transaction details..." />
      ) : !txn ? (
        <EmptyState
          icon={Receipt}
          title="Transaction not found"
          description="This transaction does not exist or does not belong to your account."
          action={
            <Link to="/customer/transactions" className="btn btn-primary btn-sm">
              Return to Transaction History
            </Link>
          }
        />
      ) : (
        <div className="card" style={{ maxWidth: 740 }}>
          <div className="card-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {txn.transaction_reference}
                </span>
                <span className="badge badge-warning">DEMO TRANSACTION</span>
              </div>
              <h3 className="card-title" style={{ marginTop: 4 }}>
                {txn.transaction_type === 'DEMO_TRANSFER' ? 'Simulated Demo Account Transfer' : txn.merchant_name}
              </h3>
            </div>
            <StatusBadge status={txn.transaction_status} />
          </div>
          <div className="card-body">
            <div className="alert alert-warning" style={{ marginBottom: 18 }}>
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13 }}>
                <strong>DEMO TRANSACTION / NOT A REAL PAYMENT:</strong> Generated for academic demonstration only.
                No real money was transferred.
              </div>
            </div>

            <div style={{ fontSize: 30, fontWeight: 700, marginBottom: 20, color: 'var(--navy-900)' }}>
              {formatCurrency(txn.amount, currency)}
            </div>

            <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, margin: 0, fontSize: 14 }}>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sender Name</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>{sender.name}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sender Masked Account</dt>
                <dd className="mono" style={{ margin: 0 }}>{sender.maskedAccount}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Receiver Name</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>{receiver.name}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Receiver Masked Account</dt>
                <dd className="mono" style={{ margin: 0 }}>{receiver.maskedAccount}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Transaction Type</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>{txn.transaction_type}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Date &amp; Time</dt>
                <dd style={{ margin: 0 }}>{formatDateTime(txn.transaction_date)}</dd>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Description</dt>
                <dd style={{ margin: 0 }}>{txn.description || 'No additional description provided.'}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
