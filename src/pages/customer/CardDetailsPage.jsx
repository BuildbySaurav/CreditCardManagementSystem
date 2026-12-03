import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import StatusBadge from '../../components/common/StatusBadge';
import DigitalCreditCard from '../../components/cards/DigitalCreditCard';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchCustomerCardById,
  updateCustomerCardStatus,
  verifySessionForCardReveal,
} from '../../services/cardService';
import { getActiveSession } from '../../services/authService';
import { formatCardDisplayNumber, formatCurrency, formatDateTime, formatExpiry } from '../../utils/formatting';

export default function CardDetailsPage() {
  const { cardId } = useParams();
  const navigate = useNavigate();
  const { user, refreshUnreadCount } = useAuth();

  const [card, setCard] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Explicit session verification requirement before fetching card details
      const session = await getActiveSession();
      if (!session?.user) {
        navigate('/login', { replace: true });
        return;
      }
      const data = await fetchCustomerCardById(cardId);
      setCard(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [cardId, navigate]);

  useEffect(() => {
    loadCard();
  }, [loadCard]);

  const handleToggleReveal = async () => {
    setError('');
    if (revealed) {
      setRevealed(false);
      return;
    }
    try {
      // Verify active session on server before revealing sensitive demonstration fields
      await verifySessionForCardReveal();
      setRevealed(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (_c, nextStatus) => {
    if (!card) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateCustomerCardStatus(card.id, nextStatus);
      setCard(updated);
      setSuccess(`Card status updated to ${nextStatus}.`);
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <Link to="/customer/cards" style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 8 }}>
            <ArrowLeft size={14} /> Back to My Credit Cards
          </Link>
          <h1 className="page-title">Credit Card Details</h1>
          <p className="page-description">
            Protected view for user {user?.email}. Demonstration details remain masked until revealed.
          </p>
        </div>

        {card && (
          <button type="button" className="btn btn-secondary" onClick={handleToggleReveal}>
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
            {revealed ? 'Hide Card Details' : 'Show Card Details'}
          </button>
        )}
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadCard} />
      <ErrorAlert message={success} variant="success" />

      {loading ? (
        <LoadingState message="Verifying authorization and loading card details..." />
      ) : !card ? (
        <EmptyState
          icon={CreditCard}
          title="Credit card not found"
          description="Either this card does not exist or it does not belong to your authenticated account."
          action={
            <Link to="/customer/cards" className="btn btn-primary btn-sm">
              Return to My Cards
            </Link>
          }
        />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <DigitalCreditCard
            card={card}
            revealed={revealed}
            onToggleReveal={handleToggleReveal}
            onStatusChange={handleStatusChange}
            busy={busy}
            showDetailsLink={false}
          />

          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="var(--royal-600)" /> Card Account Specifications
              </h3>
              <StatusBadge status={card.card_status} />
            </div>
            <div className="card-body">
              <dl
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '14px 20px',
                  margin: 0,
                  fontSize: 14,
                }}
              >
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Card Reference</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600 }}>
                    {revealed ? card.card_reference : '••••••••••••'}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Masked Number (Demo)</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600 }}>
                    {formatCardDisplayNumber(card, revealed)}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Card Type &amp; Network</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>
                    {card.card_network} {card.card_type}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Expiry Month / Year</dt>
                  <dd className="mono" style={{ margin: 0, fontWeight: 600 }}>
                    {formatExpiry(card.expiry_month, card.expiry_year, revealed)}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Credit Limit</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{formatCurrency(card.credit_limit)}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Available Credit</dt>
                  <dd style={{ margin: 0, fontWeight: 600, color: '#059669' }}>
                    {formatCurrency(card.available_credit)}
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Outstanding Balance (Demo)</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{formatCurrency(card.outstanding_balance)}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Created Date</dt>
                  <dd style={{ margin: 0 }}>{formatDateTime(card.created_at)}</dd>
                </div>
              </dl>

              <div className="alert alert-info" style={{ marginTop: 18, marginBottom: 0 }}>
                <Lock size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 13 }}>
                  For academic security compliance, real CVV, PIN, OTP, and full PAN credentials are never generated or stored.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
