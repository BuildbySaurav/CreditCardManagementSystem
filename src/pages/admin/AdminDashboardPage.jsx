import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Lock,
  Users,
  XCircle,
} from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import AdminAnalyticsCharts from '../../components/charts/AdminAnalyticsCharts';
import { fetchAdminDashboardOverview } from '../../services/adminService';
import { formatDateTime } from '../../utils/formatting';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const overview = await fetchAdminDashboardOverview();
      setData(overview);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const stats = data?.stats;

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Dashboard</h1>
          <p className="page-description">
            Real-time operational overview computed dynamically from Supabase PostgreSQL.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/applications" className="btn btn-primary btn-sm">
            Review Applications
          </Link>
          <Link to="/admin/datasets" className="btn btn-secondary btn-sm">
            Export Datasets
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadOverview} />

      {loading ? (
        <LoadingState message="Calculating live platform metrics..." />
      ) : data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="stats-grid">
            <div className="stat-card">
              <div>
                <div className="stat-label">Registered Customers</div>
                <div className="stat-value">{stats.totalCustomers}</div>
              </div>
              <div className="stat-icon"><Users size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Active Cards</div>
                <div className="stat-value">{stats.activeCards}</div>
                <div className="stat-meta">{stats.totalCards} total issued</div>
              </div>
              <div className="stat-icon"><CreditCard size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Blocked Cards</div>
                <div className="stat-value">{stats.blockedCards}</div>
              </div>
              <div className="stat-icon"><Lock size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Applications</div>
                <div className="stat-value">{stats.totalApplications}</div>
              </div>
              <div className="stat-icon"><FileText size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Pending Applications</div>
                <div className="stat-value">{stats.pendingApplications}</div>
              </div>
              <div className="stat-icon"><Activity size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Approved Applications</div>
                <div className="stat-value">{stats.approvedApplications}</div>
              </div>
              <div className="stat-icon"><CheckCircle2 size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Rejected Applications</div>
                <div className="stat-value">{stats.rejectedApplications}</div>
              </div>
              <div className="stat-icon"><XCircle size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Demo Transactions</div>
                <div className="stat-value">{stats.totalTransactions}</div>
              </div>
              <div className="stat-icon"><History size={20} /></div>
            </div>
          </div>

          <AdminAnalyticsCharts
            cards={data.cards}
            applications={data.applications}
            transactions={data.transactions}
          />

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent System Activity Logs</h3>
              <Link to="/admin/activity-logs" style={{ fontSize: 13 }}>View All Logs</Link>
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
                  {data.recentLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No activity logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.recentLogs.map((log) => (
                      <tr key={log.id}>
                        <td><span className="badge badge-neutral">{log.action}</span></td>
                        <td style={{ textTransform: 'capitalize' }}>{log.entity_type}</td>
                        <td>{log.description}</td>
                        <td>{formatDateTime(log.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
