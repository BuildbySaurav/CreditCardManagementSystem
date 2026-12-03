import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer
      style={{
        backgroundColor: 'var(--navy-950)',
        color: '#cbd5e1',
        padding: '36px 0',
        marginTop: 'auto',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ffffff', fontWeight: 700 }}>
            <ShieldCheck size={18} />
            <span>Credit Card Management System (CCMS)</span>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Academic Software Engineering Prototype — Fictional demonstration data only. Billing &amp; real payments disabled.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 20, fontSize: 13 }}>
          <Link to="/about" style={{ color: '#cbd5e1' }}>
            About
          </Link>
          <Link to="/features" style={{ color: '#cbd5e1' }}>
            Features
          </Link>
          <Link to="/login" style={{ color: '#cbd5e1' }}>
            Portal Login
          </Link>
          <Link to="/register" style={{ color: '#cbd5e1' }}>
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}
