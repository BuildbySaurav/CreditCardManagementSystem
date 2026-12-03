import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CreditCard, Menu, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import ConfigBanner from '../common/ConfigBanner';

export default function PublicNavbar() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref = isAdmin ? '/admin/dashboard' : '/customer/dashboard';

  return (
    <>
      <ConfigBanner />
      <header className="public-header">
        <div className="container public-nav-inner">
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: 'var(--navy-900)',
              fontWeight: 700,
              fontSize: 18,
              textDecoration: 'none',
            }}
          >
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                backgroundColor: 'var(--navy-900)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CreditCard size={18} />
            </span>
            <span>CCMS</span>
          </Link>

          <nav className="public-nav-links" aria-label="Public navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/about">About System</NavLink>
            <NavLink to="/features">Features</NavLink>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated ? (
              <Link to={dashboardHref} className="btn btn-primary btn-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            style={{
              borderTop: '1px solid var(--border-light)',
              padding: '12px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <NavLink to="/" end onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileOpen(false)}>
              About System
            </NavLink>
            <NavLink to="/features" onClick={() => setMobileOpen(false)}>
              Features
            </NavLink>
          </div>
        )}
      </header>
    </>
  );
}
