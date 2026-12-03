import { calculateUtilization, formatCurrency } from '../../utils/formatting';

export default function CreditLimitSummary({ cards = [] }) {
  const totalLimit = cards.reduce((sum, c) => sum + Number(c.credit_limit || 0), 0);
  const availableCredit = cards.reduce((sum, c) => sum + Number(c.available_credit || 0), 0);
  const usedCredit = cards.reduce((sum, c) => sum + Number(c.outstanding_balance || 0), 0);
  const utilization = calculateUtilization(totalLimit, usedCredit);

  const barClass = utilization >= 75 ? 'high' : utilization >= 40 ? 'medium' : '';

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Credit Limit Summary</h3>
          <p className="card-subtitle">Dynamically calculated from your database card records</p>
        </div>
        <span className="badge badge-info">{utilization}% Utilized</span>
      </div>
      <div className="card-body">
        <div className="progress-track" style={{ marginBottom: 16 }}>
          <div className={`progress-fill ${barClass}`} style={{ width: `${utilization}%` }} />
        </div>

        <div className="grid-3">
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total Credit Limit</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{formatCurrency(totalLimit)}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Available Credit</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#059669' }}>
              {formatCurrency(availableCredit)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Used Credit (Demo)</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{formatCurrency(usedCredit)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
