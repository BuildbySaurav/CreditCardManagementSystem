import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, FilePlus2 } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import DigitalCreditCard from '../../components/cards/DigitalCreditCard';
import CreditLimitSummary from '../../components/dashboard/CreditLimitSummary';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchCustomerCards,
  updateCustomerCardStatus,
  verifySessionForCardReveal,
} from '../../services/cardService';

export default function MyCardsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const [cards, setCards] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [revealedIds, setRevealedIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCards = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchCustomerCards(user.id);
      setCards(data);
      if (data.length > 0 && !selectedCardId) {
        setSelectedCardId(data[0].id);
      }
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id, selectedCardId, refreshUnreadCount]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleToggleReveal = async (cardId) => {
    setError('');
    if (revealedIds[cardId]) {
      setRevealedIds((prev) => ({ ...prev, [cardId]: false }));
      return;
    }
    try {
      await verifySessionForCardReveal();
      setRevealedIds((prev) => ({ ...prev, [cardId]: true }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (card, nextStatus) => {
    setError('');
    setSuccess('');
    setBusyId(card.id);
    try {
      await updateCustomerCardStatus(card.id, nextStatus);
      setSuccess(`Card ${card.card_reference} has been updated to ${nextStatus}.`);
      await loadCards();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Credit Cards</h1>
          <p className="page-description">
            Manage your fictional demonstration credit cards, inspect details, or request card blocking/activation.
          </p>
        </div>
        <Link to="/customer/apply" className="btn btn-primary">
          <FilePlus2 size={16} /> Apply for Card
        </Link>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadCards} />
      <ErrorAlert message={success} variant="success" />

      {loading ? (
        <LoadingState message="Fetching your credit cards..." />
      ) : cards.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No credit cards found"
          description="You do not have any issued credit cards yet. Submit an application to get started."
          action={
            <Link to="/customer/apply" className="btn btn-primary">
              Apply for Credit Card
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <CreditLimitSummary cards={cards} />

          <div className="grid-2">
            {cards.map((card) => (
              <DigitalCreditCard
                key={card.id}
                card={card}
                selected={selectedCardId === card.id}
                onSelect={(c) => setSelectedCardId(c.id)}
                revealed={Boolean(revealedIds[card.id])}
                onToggleReveal={handleToggleReveal}
                onStatusChange={handleStatusChange}
                busy={busyId === card.id}
              />
            ))}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
