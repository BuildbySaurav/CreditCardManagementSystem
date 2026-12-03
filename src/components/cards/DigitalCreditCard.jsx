import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Power, ShieldCheck } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { formatCardDisplayNumber, formatCurrency, formatExpiry } from '../../utils/formatting';
import { getCustomerCardActionPermissions } from '../../utils/permissions';

export default function DigitalCreditCard({
  card,
  revealed = false,
  onToggleReveal,
  onStatusChange,
  busy = false,
  selected = false,
  onSelect,
  showDetailsLink = true,
}) {
  const perms = getCustomerCardActionPermissions(card);
  const variantClass =
    card.card_status === 'Blocked'
      ? 'card-blocked'
      : card.card_type === 'Gold'
        ? 'card-gold'
        : 'card-platinum';

  return (
    <div
      className="card"
      style={{
        border: selected ? '2px solid var(--royal-600)' : '1px solid var(--border-light)',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: 16 }}>
        <div
          className={`credit-card-visual ${variantClass}`}
          onClick={onSelect ? () => onSelect(card) : undefined}
          style={{ cursor: onSelect ? 'pointer' : 'default' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: '#93c5fd' }}>
                CCMS {card.card_type}
              </span>
              <div className="mono" style={{ fontSize: 11, color: '#cbd5e1' }}>
                {revealed ? card.card_reference : 'REF ••••••••'}
              </div>
            </div>
            <span style={{ fontWeight: 700, fontSize: 15 }}>{card.card_network.toUpperCase()}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }}>
            <div className="credit-card-chip" />
            <div className="mono" style={{ fontSize: 17, letterSpacing: 1.5, fontWeight: 600 }}>
              {formatCardDisplayNumber(card, revealed)}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase' }}>Cardholder</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{card.cardholder_name}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase' }}>Valid Thru</div>
              <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                {formatExpiry(card.expiry_month, card.expiry_year, revealed)}
              </div>
            </div>
            <StatusBadge status={card.card_status} />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid var(--border-light)',
            fontSize: 13,
          }}
        >
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>Credit Limit</div>
            <div style={{ fontWeight: 600 }}>{formatCurrency(card.credit_limit)}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>Available</div>
            <div style={{ fontWeight: 600, color: '#059669' }}>{formatCurrency(card.available_credit)}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>Balance (Demo)</div>
            <div style={{ fontWeight: 600 }}>{formatCurrency(card.outstanding_balance)}</div>
          </div>
        </div>

        {perms.reason && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{perms.reason}</div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {onToggleReveal && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onToggleReveal(card.id)}
              disabled={busy}
            >
              {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
              {revealed ? 'Hide Details' : 'Show Details'}
            </button>
          )}

          {showDetailsLink && (
            <Link to={`/customer/cards/${card.id}`} className="btn btn-secondary btn-sm">
              Card Details
            </Link>
          )}

          {onStatusChange && perms.canActivate && (
            <button
              type="button"
              className="btn btn-success btn-sm"
              onClick={() => onStatusChange(card, 'Active')}
              disabled={busy}
            >
              <Power size={14} /> Activate
            </button>
          )}

          {onStatusChange && perms.canReactivate && (
            <button
              type="button"
              className="btn btn-success btn-sm"
              onClick={() => onStatusChange(card, 'Active')}
              disabled={busy}
            >
              <ShieldCheck size={14} /> Reactivate
            </button>
          )}

          {onStatusChange && perms.canBlock && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onStatusChange(card, 'Blocked')}
              disabled={busy}
            >
              <Lock size={14} /> Block Card
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
