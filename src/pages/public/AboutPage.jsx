import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import { Database, Layers, Lock, ShieldAlert } from 'lucide-react';

export default function AboutPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicNavbar />
      <main className="container" style={{ padding: '44px 20px', flex: 1 }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 12 }}>
            About the Credit Card Management System (CCMS)
          </h1>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 28 }}>
            CCMS is a full-stack academic software engineering prototype modeled on modern banking portals.
            It demonstrates authenticated account management, card lifecycle governance, application review workflows,
            and administrative reporting using Supabase PostgreSQL.
          </p>

          <div className="grid-2" style={{ marginBottom: 24 }}>
            <div className="card card-body">
              <Database size={22} color="var(--royal-600)" style={{ marginBottom: 10 }} />
              <h3 style={{ fontSize: 17, marginBottom: 8 }}>Database-Driven Architecture</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
                All profiles, credit cards, applications, demonstration transactions, notifications, and audit logs
                persist in normalized PostgreSQL tables with foreign-key integrity.
              </p>
            </div>
            <div className="card card-body">
              <Lock size={22} color="var(--royal-600)" style={{ marginBottom: 10 }} />
              <h3 style={{ fontSize: 17, marginBottom: 8 }}>Defense-in-Depth Security</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
                Role permissions and data isolation are enforced directly inside PostgreSQL via Row Level Security (RLS)
                policies and SECURITY DEFINER RPC functions—not just UI guards.
              </p>
            </div>
          </div>

          <div className="card card-body" style={{ marginBottom: 24 }}>
            <Layers size={22} color="var(--royal-600)" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 17, marginBottom: 8 }}>Technology Stack</h3>
            <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.8 }}>
              <li><strong>Frontend:</strong> React.js, JavaScript (ES2023), HTML5, CSS3, React Router, Recharts</li>
              <li><strong>Backend &amp; Database:</strong> Supabase PostgreSQL with SQL migrations &amp; RPC functions</li>
              <li><strong>Authentication:</strong> Supabase Auth (Email/Password registration, login, password reset)</li>
              <li><strong>Deployment &amp; VCS:</strong> Git, GitHub, and Vercel</li>
            </ul>
          </div>

          <div className="alert alert-info">
            <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Academic Disclaimer:</strong> CCMS uses strictly fictional demonstration data.
              It never connects to real banking networks and intentionally keeps Billing &amp; Payment settlement disabled.
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
