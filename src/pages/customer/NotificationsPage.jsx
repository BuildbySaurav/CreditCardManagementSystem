import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorAlert from '../../components/common/ErrorAlert';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatting';

export default function NotificationsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchNotifications(user.id);
      setNotifications(data);
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id, refreshUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleOpen = async (notif) => {
    setSelected(notif);
    if (!notif.is_read) {
      try {
        await markNotificationAsRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
        await refreshUnreadCount();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleMarkAll = async () => {
    if (!user?.id) return;
    setBusy(true);
    try {
      await markAllNotificationsAsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const unreadTotal = notifications.filter((n) => !n.is_read).length;

  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-description">
            Real-time alerts stored in Supabase ({unreadTotal} unread).
          </p>
        </div>
        {unreadTotal > 0 && (
          <button type="button" className="btn btn-secondary" onClick={handleMarkAll} disabled={busy}>
            <CheckCheck size={16} /> Mark All as Read
          </button>
        )}
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadNotifications} />

      {loading ? (
        <LoadingState message="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You will receive notifications when applications, cards, or demonstration transactions update."
        />
      ) : (
        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleOpen(n)}
                style={{
                  padding: '14px 20px',
                  borderBottom: '1px solid var(--border-light)',
                  backgroundColor: n.is_read ? '#ffffff' : 'var(--royal-50)',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: n.is_read ? 500 : 700, fontSize: 15 }}>
                    {n.title}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {n.message}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    {formatDateTime(n.created_at)}
                  </div>
                </div>
                <span className={`badge ${n.is_read ? 'badge-neutral' : 'badge-info'}`}>
                  {n.is_read ? 'Read' : 'Unread'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Notification'}
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>
            Close
          </button>
        }
      >
        {selected && (
          <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ margin: 0 }}>{selected.message}</p>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Category: {selected.notification_type} • Received: {formatDateTime(selected.created_at)}
            </div>
          </div>
        )}
      </Modal>
    </PortalLayout>
  );
}
