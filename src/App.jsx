import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import FeaturesPage from './pages/public/FeaturesPage';
import RegisterPage from './pages/public/RegisterPage';
import LoginPage from './pages/public/LoginPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';

// Customer Pages
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage';
import MyCardsPage from './pages/customer/MyCardsPage';
import CardDetailsPage from './pages/customer/CardDetailsPage';
import ApplyCardPage from './pages/customer/ApplyCardPage';
import ApplicationHistoryPage from './pages/customer/ApplicationHistoryPage';
import TransactionsPage from './pages/customer/TransactionsPage';
import TransactionDetailsPage from './pages/customer/TransactionDetailsPage';
import NotificationsPage from './pages/customer/NotificationsPage';
import ProfilePage from './pages/customer/ProfilePage';
import SettingsPage from './pages/customer/SettingsPage';
import BillingComingSoonPage from './pages/customer/BillingComingSoonPage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import CustomerManagementPage from './pages/admin/CustomerManagementPage';
import CardManagementPage from './pages/admin/CardManagementPage';
import ApplicationManagementPage from './pages/admin/ApplicationManagementPage';
import TransactionManagementPage from './pages/admin/TransactionManagementPage';
import DemoTransfersPage from './pages/admin/DemoTransfersPage';
import ReportsAnalyticsPage from './pages/admin/ReportsAnalyticsPage';
import DatasetManagementPage from './pages/admin/DatasetManagementPage';
import ActivityLogsPage from './pages/admin/ActivityLogsPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected Customer Routes */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute requiredRole="customer">
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/cards"
              element={
                <ProtectedRoute requiredRole="customer">
                  <MyCardsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/cards/:cardId"
              element={
                <ProtectedRoute requiredRole="customer">
                  <CardDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/apply"
              element={
                <ProtectedRoute requiredRole="customer">
                  <ApplyCardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/applications"
              element={
                <ProtectedRoute requiredRole="customer">
                  <ApplicationHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/transactions"
              element={
                <ProtectedRoute requiredRole="customer">
                  <TransactionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/transactions/:transactionId"
              element={
                <ProtectedRoute requiredRole="customer">
                  <TransactionDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/notifications"
              element={
                <ProtectedRoute requiredRole="customer">
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/billing"
              element={
                <ProtectedRoute requiredRole="customer">
                  <BillingComingSoonPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/profile"
              element={
                <ProtectedRoute requiredRole="customer">
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/settings"
              element={
                <ProtectedRoute requiredRole="customer">
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Administrator Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute requiredRole="admin">
                  <CustomerManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/cards"
              element={
                <ProtectedRoute requiredRole="admin">
                  <CardManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/applications"
              element={
                <ProtectedRoute requiredRole="admin">
                  <ApplicationManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/transactions"
              element={
                <ProtectedRoute requiredRole="admin">
                  <TransactionManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/demo-transfers"
              element={
                <ProtectedRoute requiredRole="admin">
                  <DemoTransfersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute requiredRole="admin">
                  <ReportsAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/datasets"
              element={
                <ProtectedRoute requiredRole="admin">
                  <DatasetManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/activity-logs"
              element={
                <ProtectedRoute requiredRole="admin">
                  <ActivityLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/profile"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
