import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingState from '../components/common/LoadingState';
import ErrorAlert from '../components/common/ErrorAlert';

export default function ProtectedRoute({ requiredRole, children }) {
  const {
    isAuthenticated,
    profile,
    loading,
    profileLoading,
    authError,
    isConfigured,
    refreshProfile,
    signOut,
  } = useAuth();
  const location = useLocation();

  const canRenderDashboard =
    !loading &&
    !(isAuthenticated && profileLoading) &&
    isConfigured &&
    isAuthenticated &&
    Boolean(profile) &&
    profile.account_status === 'Active' &&
    !(requiredRole === 'admin' && profile.role !== 'admin') &&
    !(requiredRole === 'customer' && profile.role === 'admin');

  useEffect(() => {
    if (canRenderDashboard) {
      console.info('[CCMS Auth] Dashboard redirect completed', {
        path: location.pathname,
        role: profile.role,
      });
    }
  }, [canRenderDashboard, location.pathname, profile?.role]);

  if (loading || (isAuthenticated && profileLoading)) {
    return (
      <div style={{ maxWidth: 460, margin: '80px auto', padding: '0 16px' }}>
        <LoadingState message="Verifying authentication session..." />
      </div>
    );
  }

  if (!isConfigured || !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!profile) {
    return (
      <div style={{ maxWidth: 520, margin: '80px auto', padding: '0 16px' }}>
        <div className="card card-body">
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Unable to Load Account Profile</h2>
          <ErrorAlert
            variant="error"
            message={
              authError ||
              'Your authenticated session is active, but your profile could not be loaded from Supabase.'
            }
          />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={refreshProfile}>
              Retry Profile Load
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={signOut}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (profile.account_status !== 'Active') {
    return (
      <div style={{ maxWidth: 520, margin: '80px auto', padding: '0 16px' }}>
        <div className="card card-body">
          <h2 style={{ fontSize: 18, marginBottom: 10 }}>Account {profile.account_status}</h2>
          <ErrorAlert
            variant="warning"
            message={`Your CCMS account is currently ${profile.account_status}. Please contact an administrator.`}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={signOut}>
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (requiredRole === 'admin' && profile.role !== 'admin') {
    return <Navigate to="/customer/dashboard" replace />;
  }

  if (requiredRole === 'customer' && profile.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}
