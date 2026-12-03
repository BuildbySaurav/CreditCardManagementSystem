import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COLORS = ['#1d4ed8', '#059669', '#d97706', '#dc2626', '#475569'];

function countBy(items, key) {
  const counts = {};
  for (const item of items) {
    const val = item[key] || 'Unknown';
    counts[val] = (counts[val] || 0) + 1;
  }
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

function buildMonthlyTrend(transactions = []) {
  const buckets = {};
  for (const t of transactions) {
    if (!t.transaction_date) continue;
    const d = new Date(t.transaction_date);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!buckets[key]) buckets[key] = { month: key, volume: 0, count: 0 };
    buckets[key].volume += Number(t.amount || 0);
    buckets[key].count += 1;
  }
  return Object.values(buckets)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((b) => ({ ...b, volume: Math.round(b.volume * 100) / 100 }));
}

export default function AdminAnalyticsCharts({ cards = [], applications = [], transactions = [] }) {
  const cardStatusData = countBy(cards, 'card_status');
  const appStatusData = countBy(applications, 'application_status');
  const txnStatusData = countBy(transactions, 'transaction_status');
  const monthlyTrend = buildMonthlyTrend(transactions);

  return (
    <div className="grid-2">
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Credit Card Status Distribution</h3>
            <p className="card-subtitle">Live counts from credit_cards table</p>
          </div>
        </div>
        <div className="card-body" style={{ height: 270 }}>
          {cardStatusData.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 90 }}>
              No credit card records available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={cardStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {cardStatusData.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Application Status Distribution</h3>
            <p className="card-subtitle">Live counts from card_applications table</p>
          </div>
        </div>
        <div className="card-body" style={{ height: 270 }}>
          {appStatusData.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 90 }}>
              No application records available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" name="Applications" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Transaction Status Breakdown</h3>
            <p className="card-subtitle">Demonstration transactions by outcome</p>
          </div>
        </div>
        <div className="card-body" style={{ height: 270 }}>
          {txnStatusData.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 90 }}>
              No transaction records available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={txnStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" name="Transactions" fill="#0b1f3a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Monthly Transaction Volume (Demo)</h3>
            <p className="card-subtitle">Aggregated monthly USD volume from database</p>
          </div>
        </div>
        <div className="card-body" style={{ height: 270 }}>
          {monthlyTrend.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 90 }}>
              No dated transactions available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="volume" name="Volume ($)" stroke="#1d4ed8" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
