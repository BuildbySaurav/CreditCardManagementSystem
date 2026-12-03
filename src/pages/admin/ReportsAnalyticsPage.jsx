import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import LoadingState from '../../components/common/LoadingState';
import ErrorAlert from '../../components/common/ErrorAlert';
import AdminAnalyticsCharts from '../../components/charts/AdminAnalyticsCharts';
import { fetchAdminDashboardOverview } from '../../services/adminService';
import { exportToCsv, formatCurrency } from '../../utils/formatting';

export default function ReportsAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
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
    loadReports();
  }, [loadReports]);

  const handleExportSummary = () => {
    if (!data) return;
    const s = data.stats;
    const rows = [
      { metric: 'Total Registered Customers', value: s.totalCustomers },
      { metric: 'Total Credit Cards', value: s.totalCards },
      { metric: 'Active Credit Cards', value: s.activeCards },
      { metric: 'Blocked Credit Cards', value: s.blockedCards },
      { metric: 'Total Applications', value: s.totalApplications },
      { metric: 'Pending / Under Review Applications', value: s.pendingApplications },
      { metric: 'Approved Applications', value: s.approvedApplications },
      { metric: 'Rejected Applications', value: s.rejectedApplications },
      { metric: 'Total Demonstration Transactions', value: s.totalTransactions },
    ];
    exportToCsv(
      'ccms-system-summary-report.csv',
      [
        { label: 'Metric', key: 'metric' },
        { label: 'Count', key: 'value' },
      ],
      rows
    );
  };

  return (
    <PortalLayout role="admin">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports &amp; Analytics</h1>
          <p className="page-description">
            Live database visualizations covering customer, card, application, and transaction statistics.
          </p>
        </div>
        {data && (
          <button type="button" className="btn btn-primary" onClick={handleExportSummary}>
            <Download size={16} /> Export Summary CSV
          </button>
        )}
      </div>

      <ErrorAlert message={error} variant="error" onRetry={loadReports} />

      {loading ? (
        <LoadingState message="Generating live analytical reports..." />
      ) : data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="stats-grid">
            <div className="stat-card">
              <div>
                <div className="stat-label">Total Credit Exposure (Demo)</div>
                <div className="stat-value">
                  {formatCurrency(
                    data.cards.reduce((sum, c) => sum + Number(c.credit_limit || 0), 0)
                  )}
                </div>
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Outstanding Demo Balances</div>
                <div className="stat-value">
                  {formatCurrency(
                    data.cards.reduce((sum, c) => sum + Number(c.outstanding_balance || 0), 0)
                  )}
                </div>
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Approval Rate</div>
                <div className="stat-value">
                  {data.stats.totalApplications > 0
                    ? `${Math.round((data.stats.approvedApplications / data.stats.totalApplications) * 100)}%`
                    : '0%'}
                </div>
              </div>
            </div>
          </div>

          <AdminAnalyticsCharts
            cards={data.cards}
            applications={data.applications}
            transactions={data.transactions}
          />
        </div>
      )}
    </PortalLayout>
  );
}
