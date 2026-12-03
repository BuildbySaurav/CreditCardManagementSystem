import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CreditCard,
  DollarSign,
  FilePlus2,
  FileText,
  History,
  Wallet,
} from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import CreditLimitSummary from '../../components/dashboard/CreditLimitSummary';
import DigitalCreditCard from '../../components/cards/DigitalCreditCard';
import { useAuth } from '../../contexts/AuthContext';
import { fetchCustomerCards, updateCustomerCardStatus, verifySessionForCardReveal } from '../../services/cardService';
import { fetchCustomerApplications } from '../../services/applicationService';
import { fetchCustomerTransactions } from '../../services/transactionService';
import { fetchNotifications } from '../../services/notificationService';
import { formatCurrency, formatDate } from '../../utils/formatting';

export default function CustomerDashboardPage() {
  const { user, profile, refreshUnreadCount } = useAuth();
  const [cards, setCards] = useState([]);
  const [applications, setApplications] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [revealedIds, setRevealedIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [busyCardId, setBusyCardId] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const [cardsData, appsData, txnsData, notifsData] = await Promise.all([
        fetchCustomerCards(user.id),
        fetchCustomerApplications(user.id),
        fetchCustomerTransactions(user.id),
        fetchNotifications(user.id),
      ]);
      setCards(cardsData);
      setApplications(appsData);
      setTransactions(txnsData);
      setNotifications(notifsData);
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id, refreshUnreadCount]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
    setActionMessage('');
    setBusyCardId(card.id);
    try {
      await updateCustomerCardStatus(card.id, nextStatus);
      setActionMessage(`Card ${card.card_reference} status updated to ${nextStatus}.`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyCardId('');
    }
  };

  const totalAvailable = cards.reduce((sum, c) => sum + Number(c.available_credit || 0), 0);
  const totalOutstanding = cards.reduce((sum, c) => sum + Number(c.outstanding_balance || 0), 0);
  const pendingApps = applications.filter((a) => ['Pending', 'Under Review'].includes(a.application_status)).length;

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {profile?.full_name || 'Customer'}</h1>
          <p className="page-description">
            Overview of your demonstration credit cards, applications, and recent activity.
          </p>
        </div>
        <Link to="/customer/apply" className="btn btn-primary">
          <FilePlus2 size={16} /> Apply for New Card
        </Link>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadDashboard} />
      <ErrorAlert message={actionMessage} variant="success" />

      {loading ? (
        <LoadingState message="Loading your dashboard from database..." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="stats-grid">
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Credit Cards</div>
                <div className="stat-value">{cards.length}</div>
                <div className="stat-meta">
                  {cards.filter((c) => c.card_status === 'Active').length} Active
                </div>
              </div>
              <div className="stat-icon">
                <CreditCard size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-label">Available Credit</div>
                <div className="stat-value">{formatCurrency(totalAvailable)}</div>
                <div className="stat-meta">Across all cards</div>
              </div>
              <div className="stat-icon">
                <Wallet size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-label">Outstanding Balance (Demo)</div>
                <div className="stat-value">{formatCurrency(totalOutstanding)}</div>
                <div className="stat-meta">Demonstration balance only</div>
              </div>
              <div className="stat-icon">
                <DollarSign size={20} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <div className="stat-label">Recent Transactions</div>
                <div className="stat-value">{transactions.length}</div>
                <div className="stat-meta">{pendingApps} pending application(s)</div>
              </div>
              <div className="stat-icon">
                <History size={20} />
              </div>
            </div>
          </div>

          <CreditLimitSummary cards={cards} />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>My Credit Cards</h2>
              <Link to="/customer/cards" style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                View all cards <ArrowRight size={14} />
              </Link>
            </div>

            {cards.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="No credit cards issued yet"
                description="Apply for a demonstration credit card to see your card summary and controls here."
                action={
                  <Link to="/customer/apply" className="btn btn-primary btn-sm">
                    Apply for Credit Card
                  </Link>
                }
              />
            ) : (
              <div className="grid-2">
                {cards.slice(0, 2).map((card) => (
                  <DigitalCreditCard
                    key={card.id}
                    card={card}
                    revealed={Boolean(revealedIds[card.id])}
                    onToggleReveal={handleToggleReveal}
                    onStatusChange={handleStatusChange}
                    busy={busyCardId === card.id}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Recent Transactions</h3>
                <Link to="/customer/transactions" style={{ fontSize: 13 }}>
                  View all
                </Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {transactions.length === 0 ? (
                  <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 14 }}>
                    No demonstration transactions recorded yet.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Merchant</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.slice(0, 5).map((txn) => (
                          <tr key={txn.id}>
                            <td>
                              <Link to={`/customer/transactions/${txn.id}`} style={{ fontWeight: 500 }}>
                                {txn.merchant_name}
                              </Link>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                {formatDate(txn.transaction_date)}
                              </div>
                            </td>
                            <td style={{ fontWeight: 600 }}>
                              {formatCurrency(txn.amount, txn.currency || 'USD')}
                            </td>
                            <td>
                              <StatusBadge status={txn.transaction_status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bell size={16} /> Recent Notifications
                </h3>
                <Link to="/customer/notifications" style={{ fontSize: 13 }}>
                  Manage
                </Link>
              </div>
              <div className="card-body">
                {notifications.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No notifications yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {notifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        style={{
                          paddingBottom: 10,
                          borderBottom: '1px solid var(--border-light)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 14, fontWeight: n.is_read ? 500 : 700 }}>{n.title}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{n.message}</div>
                        </div>
                        {!n.is_read && <span className="badge badge-info">New</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {applications.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={16} /> Recent Card Applications
                </h3>
                <Link to="/customer/applications" style={{ fontSize: 13 }}>
                  Application History
                </Link>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Card Type</th>
                      <th>Submitted</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.slice(0, 4).map((app) => (
                      <tr key={app.id}>
                        <td className="mono">{app.application_reference}</td>
                        <td>{app.requested_card_type}</td>
                        <td>{formatDate(app.submitted_at)}</td>
                        <td>
                          <StatusBadge status={app.application_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
