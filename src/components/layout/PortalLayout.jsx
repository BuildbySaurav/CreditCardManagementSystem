import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRightLeft,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Database,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import ConfigBanner from '../common/ConfigBanner';

const CUSTOMER_NAV = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/customer/cards', label: 'My Credit Cards', icon: CreditCard },
  { to: '/customer/apply', label: 'Apply for Card', icon: FilePlus2 },
  { to: '/customer/applications', label: 'Application History', icon: FileText },
  { to: '/customer/transactions', label: 'Transactions', icon: History },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/customer/billing', label: 'Billing & Payments', icon: Receipt, tag: 'Soon' },
  { to: '/customer/profile', label: 'My Profile', icon: User },
  { to: '/customer/settings', label: 'Settings & Activity', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/cards', label: 'Card Management', icon: CreditCard },
  { to: '/admin/applications', label: 'Applications', icon: FileText },
  { to: '/admin/transactions', label: 'Transactions', icon: History },
  { to: '/admin/demo-transfers', label: 'Demo Transfers', icon: ArrowRightLeft },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/datasets', label: 'Dataset Management', icon: Database },
  { to: '/admin/activity-logs', label: 'Activity Logs', icon: Activity },
  { to: '/admin/profile', label: 'Admin Profile', icon: Shield },
];

const ROUTE_LABELS = {
  customer: 'Customer Portal',
  admin: 'Admin Portal',
  dashboard: 'Dashboard',
  cards: 'Credit Cards',
  apply: 'Apply for Credit Card',
  applications: 'Applications',
  transactions: 'Transactions',
  'demo-transfers': 'Demo Transfers',
  notifications: 'Notifications',
  billing: 'Billing & Payments',
  profile: 'Profile',
  settings: 'Settings & Activity',
  customers: 'Customer Management',
  reports: 'Reports & Analytics',
  datasets: 'Dataset Management',
  'activity-logs': 'Activity Logs',
};

export default function PortalLayout({ role = 'customer', children }) {
  const { profile, unreadCount, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = role === 'admin' ? ADMIN_NAV : CUSTOMER_NAV;
  const segments = location.pathname.split('/').filter(Boolean);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="portal-shell">
      <div
        className={`mobile-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <Link to={role === 'admin' ? '/admin/dashboard' : '/customer/dashboard'} className="sidebar-logo">
            <CreditCard size={22} color="#60a5fa" />
            {!collapsed && <span>CCMS {role === 'admin' ? 'Admin' : 'Portal'}</span>}
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: '#94a3b8', padding: 4 }}
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Portal navigation">
          {!collapsed && (
            <div className="sidebar-section-label">
              {role === 'admin' ? 'Administration' : 'Customer Services'}
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {!collapsed && (
                  <>
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {item.showBadge && unreadCount > 0 && (
                      <span
                        style={{
                          backgroundColor: '#ef4444',
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: 999,
                        }}
                      >
                        {unreadCount}
                      </span>
                    )}
                    {item.tag && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 999,
                          backgroundColor: 'rgba(255,255,255,0.12)',
                          color: '#cbd5e1',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <Clock size={10} /> {item.tag}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-link"
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer' }}
            onClick={handleLogout}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      <div className={`portal-main ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <ConfigBanner />
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumbs" aria-label="Breadcrumb">
              {segments.map((seg, idx) => {
                const label = ROUTE_LABELS[seg] || (seg.length > 20 ? 'Details' : seg);
                return (
                  <span key={`${seg}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {idx > 0 && <span>/</span>}
                    <span
                      style={{
                        color: idx === segments.length - 1 ? 'var(--text-primary)' : 'var(--text-muted)',
                        fontWeight: idx === segments.length - 1 ? 600 : 400,
                      }}
                    >
                      {label}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="topbar-right">
            {role === 'customer' && (
              <Link to="/customer/notifications" className="icon-btn" aria-label="Notifications">
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </Link>
            )}

            <Link
              to={role === 'admin' ? '/admin/profile' : '/customer/profile'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid var(--border-light)',
                color: 'var(--text-primary)',
                textDecoration: 'none',
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  backgroundColor: 'var(--navy-900)',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {(profile?.full_name || 'U').charAt(0).toUpperCase()}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{profile?.full_name || 'Account'}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {profile?.role || role}
                </div>
              </div>
            </Link>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
