import { useCallback, useEffect, useState } from 'react';
import { Activity, Bell } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import {
  fetchAllActivityLogs,
  fetchAllSystemNotifications,
} from '../../services/adminService';
import { formatDateTime } from '../../utils/formatting';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [logData, notifData] = await Promise.all([
        fetchAllActivityLogs(100),
        fetchAllSystemNotifications(40),
      ]);
      setLogs(logData);
      setNotifications(notifData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Logs &amp; System Notifications</h1>
          <p className="page-description">
            Immutable audit trail of card decisions, administrative reviews, and system alerts.
          </p>
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadData} />

      {loading ? (
        <LoadingState message="Loading audit logs and notifications..." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={17} /> Audit Activity Logs ({logs.length})
              </h3>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Description</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td><span className="badge badge-neutral">{log.action}</span></td>
                      <td style={{ textTransform: 'capitalize' }}>{log.entity_type}</td>
                      <td>{log.description}</td>
                      <td>{formatDateTime(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={17} /> Recent System Notifications ({notifications.length})
              </h3>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Sent At</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((n) => (
                    <tr key={n.id}>
                      <td>{n.profiles?.full_name || n.profiles?.email || 'User'}</td>
                      <td style={{ fontWeight: 600 }}>{n.title}</td>
                      <td>{n.message}</td>
                      <td>{formatDateTime(n.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
