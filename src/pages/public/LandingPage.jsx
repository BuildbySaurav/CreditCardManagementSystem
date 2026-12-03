import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import { useAuth } from '../../contexts/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, profile, profileLoading, isAdmin } = useAuth();
  const hasAuthCallback =
    typeof window !== 'undefined' &&
    (window.location.search.includes('code=') || window.location.hash.includes('access_token='));
  const hasAuthError =
    typeof window !== 'undefined' &&
    (window.location.search.includes('error_description=') ||
      window.location.hash.includes('error_description='));

  if (hasAuthError) {
    return <Navigate to={`/login${window.location.search}${window.location.hash}`} replace />;
  }

  if (hasAuthCallback && isAuthenticated && !profileLoading && profile?.account_status === 'Active') {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/customer/dashboard'} replace />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />

      <section className="hero-section">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 40 }}>
            <div>
              <span
                className="badge"
                style={{
                  backgroundColor: 'rgba(37, 99, 235, 0.25)',
                  color: '#bfdbfe',
                  borderColor: 'rgba(96, 165, 250, 0.35)',
                  marginBottom: 16,
                }}
              >
                <ShieldCheck size={14} /> Academic Software Engineering Prototype
              </span>
              <h1 style={{ fontSize: 38, lineHeight: 1.18, fontWeight: 700, marginBottom: 16 }}>
                Secure, Database-Driven Credit Card Management
              </h1>
              <p style={{ fontSize: 16, color: '#cbd5e1', marginBottom: 28, maxWidth: 540 }}>
                CCMS centralizes credit card applications, lifecycle controls, masked card inspection,
                demonstration transaction monitoring, and role-based administration on Supabase PostgreSQL.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create Customer Account <ArrowRight size={18} />
                </Link>
                <Link
                  to="/login"
                  className="btn btn-secondary btn-lg"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
                >
                  Sign In to Portal
                </Link>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="credit-card-visual card-platinum">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#93c5fd' }}>
                    CCMS PLATINUM PROTOTYPE
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>VISA</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '20px 0' }}>
                  <div className="credit-card-chip" />
                  <span className="mono" style={{ fontSize: 19, letterSpacing: 2 }}>
                    •••• •••• •••• 8491
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#cbd5e1' }}>
                  <div>
                    <div style={{ fontSize: 10, opacity: 0.75 }}>CARDHOLDER</div>
                    <div style={{ fontWeight: 600, color: '#fff' }}>AUTHENTICATED DEMO USER</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, opacity: 0.75 }}>SECURITY</div>
                    <div style={{ fontWeight: 600, color: '#86efac' }}>RLS PROTECTED</div>
                  </div>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
                Fictional demonstration data only. No real banking systems or payment gateways connected.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '56px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 36px' }}>
            <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>
              Core Banking Prototype Capabilities
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Designed for full traceability from customer onboarding to administrative oversight.
            </p>
          </div>

          <div className="grid-3">
            <div className="card card-body">
              <Lock size={24} color="var(--royal-600)" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: 17, marginBottom: 8 }}>Session-Gated Card Access</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
                Card details are hidden from visitors, masked by default, and protected by Supabase Row Level Security.
              </p>
            </div>
            <div className="card card-body">
              <FileCheck2 size={24} color="var(--royal-600)" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: 17, marginBottom: 8 }}>Application &amp; Issuance Flow</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
                Submit card applications, track review statuses, and receive newly issued demonstration cards upon admin approval.
              </p>
            </div>
            <div className="card card-body">
              <BarChart3 size={24} color="var(--royal-600)" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: 17, marginBottom: 8 }}>Analytics &amp; Dataset Exports</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
                Administrators analyze live database charts, audit activity logs, and export permitted CSV datasets.
              </p>
            </div>
          </div>

          <div
            className="card card-body"
            style={{
              marginTop: 28,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              backgroundColor: 'var(--royal-50)',
              borderColor: 'var(--info-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Bell size={22} color="var(--royal-600)" />
              <div>
                <div style={{ fontWeight: 600 }}>Prototype Scope Note</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Billing and real payment settlement are intentionally deferred in this academic prototype.
                </div>
              </div>
            </div>
            <Link to="/features" className="btn btn-secondary btn-sm">
              Explore All Features
            </Link>
          </div>
        </div>
      </section>

      <section style={{ padding: '0 0 56px' }}>
        <div className="container">
          <div className="card card-body">
            <h3 style={{ fontSize: 18, marginBottom: 14 }}>Built With Strict Security Principles</h3>
            <div className="grid-2">
              {[
                'Supabase Auth & PostgreSQL Row Level Security (RLS)',
                'Zero service-role credentials exposed in frontend code',
                'No storage of real PAN, CVV, PIN, or OTP values',
                'Server-enforced role separation between Customer and Admin',
              ].map((item) => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
                  <CheckCircle2 size={17} color="#059669" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
