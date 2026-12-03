import { Clock, ShieldAlert } from 'lucide-react';
import PortalLayout from '../../components/layout/PortalLayout';
import { BILLING_ENABLED } from '../../config/featureFlags';

export default function BillingComingSoonPage() {
  return (
    <PortalLayout role="customer">
      <div className="page-header">
        <div>
          <h1 className="page-title">Billing &amp; Payments</h1>
          <p className="page-description">
            Planned future SRS module — intentionally disabled in this academic prototype.
          </p>
        </div>
        <span className="badge badge-warning">
          <Clock size={13} /> {BILLING_ENABLED ? 'Enabled' : 'Under Development / Coming Soon'}
        </span>
      </div>

      <div className="card card-body" style={{ maxWidth: 720 }}>
        <div className="alert alert-info">
          <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Module Temporarily Disabled (BILLING_ENABLED = {String(BILLING_ENABLED)}):</strong>{' '}
            Monthly bill generation, online payment collection, payment gateway integration, and bank settlement
            are intentionally omitted from this prototype version and kept separate from Demo Transfers.
          </div>
        </div>

        <h3 style={{ fontSize: 16, marginBottom: 8 }}>Future Architecture Readiness</h3>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 0 }}>
          The CCMS database schema, centralized <code>BILLING_ENABLED</code> feature flag, and service layer are
          modularized so that statement cycles and payment provider integrations can be enabled later without
          altering existing customer card, application, or demo transaction modules.
        </p>
      </div>
    </PortalLayout>
  );
}
