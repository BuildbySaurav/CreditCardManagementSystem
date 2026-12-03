import { Link } from 'react-router-dom';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import {
  Activity,
  BarChart3,
  Bell,
  Clock,
  CreditCard,
  Download,
  FileText,
  History,
  ShieldCheck,
  Users,
} from 'lucide-react';

const CUSTOMER_FEATURES = [
  { icon: ShieldCheck, title: 'Secure Authentication', desc: 'Register, log in, reset passwords, and manage your profile with Supabase Auth.' },
  { icon: CreditCard, title: 'Digital Card Portfolio', desc: 'Inspect masked card details after session verification, activate pending cards, or block/reactivate cards.' },
  { icon: FileText, title: 'Card Applications', desc: 'Submit structured credit card applications and track status transitions from Pending to Approved.' },
  { icon: History, title: 'Transaction Monitoring', desc: 'Search and filter demonstration transactions by date, type, status, card, and merchant.' },
  { icon: Bell, title: 'In-App Notifications', desc: 'Receive instant database-backed alerts for applications, card status updates, and transactions.' },
  { icon: Clock, title: 'Billing Module (Planned)', desc: 'Modular placeholder clearly marked as Under Development; no real payment processing is performed.' },
];

const ADMIN_FEATURES = [
  { icon: Users, title: 'Customer Oversight', desc: 'Search registered customers, inspect their cards, and manage account status.' },
  { icon: FileText, title: 'Application Decisions', desc: 'Review applications, record rejection reasons, approve requests, and issue fictional cards.' },
  { icon: BarChart3, title: 'Dynamic Analytics', desc: 'Live charts summarizing card distributions, application outcomes, and monthly transaction trends.' },
  { icon: Download, title: 'Dataset CSV Export', desc: 'Inspect tabular datasets and export permitted application, card, and transaction CSVs.' },
  { icon: Activity, title: 'Audit Activity Logs', desc: 'Every administrative decision and card lifecycle change is recorded with timestamps.' },
];

export default function FeaturesPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <main className="container" style={{ padding: '44px 20px', flex: 1 }}>
        <div style={{ maxWidth: 1020, margin: '0 auto' }}>
          <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Platform Features</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
            Role-separated capabilities built for customers and system administrators.
          </p>

          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 16 }}>Customer Portal</h2>
          <div className="grid-3" style={{ marginBottom: 36 }}>
            {CUSTOMER_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card card-body">
                  <Icon size={22} color="var(--royal-600)" style={{ marginBottom: 10 }} />
                  <h3 style={{ fontSize: 16, marginBottom: 6 }}>{f.title}</h3>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>{f.desc}</p>
                </div>
              );
            })}
          </div>

          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 16 }}>Administrator Portal</h2>
          <div className="grid-3" style={{ marginBottom: 36 }}>
            {ADMIN_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card card-body">
                  <Icon size={22} color="var(--navy-900)" style={{ marginBottom: 10 }} />
                  <h3 style={{ fontSize: 16, marginBottom: 6 }}>{f.title}</h3>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>{f.desc}</p>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              Get Started Now
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
