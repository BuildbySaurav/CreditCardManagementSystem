import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import ProtectedRoute from '../routes/ProtectedRoute';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import * as AuthContextModule from '../contexts/AuthContext';
import * as authService from '../services/authService';

describe('CCMS Application Routing & Security Guards', () => {
  it('renders the public landing page with prototype disclaimer', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(screen.getByText(/Secure, Database-Driven Credit Card Management/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Fictional demonstration data only/i).length).toBeGreaterThan(0);
  });

  it('renders About and Features pages', () => {
    window.history.pushState({}, '', '/about');
    const { unmount } = render(<App />);
    expect(screen.getByText(/About the Credit Card Management System/i)).toBeInTheDocument();
    unmount();

    window.history.pushState({}, '', '/features');
    render(<App />);
    expect(screen.getByText(/Platform Features/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors on protected card details route to Sign In', async () => {
    window.history.pushState({}, '', '/customer/cards/demo-card-id');
    render(<App />);
    expect(await screen.findByText(/Sign In to CCMS/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors on admin dashboard route to Sign In', async () => {
    window.history.pushState({}, '', '/admin/dashboard');
    render(<App />);
    expect(await screen.findByText(/Sign In to CCMS/i)).toBeInTheDocument();
  });

  it('renders profile error with Retry and Sign Out instead of infinite loading when profile fails', () => {
    const spy = vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      isAuthenticated: true,
      profile: null,
      loading: false,
      profileLoading: false,
      authError: 'You are not authorized to perform this operation.',
      isConfigured: true,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/customer/dashboard']}>
        <Routes>
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute requiredRole="customer">
                <div>Customer Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Unable to Load Account Profile/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Profile Load/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign Out/i })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('navigates customer to /customer/dashboard after login and updates AuthContext synchronously', async () => {
    const completeAuthSession = vi.fn().mockResolvedValue(undefined);
    const authSpy = vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      isAuthenticated: false,
      profile: null,
      profileLoading: false,
      isAdmin: false,
      isConfigured: true,
      completeAuthSession,
    });
    const loginSpy = vi.spyOn(authService, 'loginWithEmail').mockResolvedValue({
      user: { id: 'cust-1', email: 'user@gmail.com' },
      session: { access_token: 'tok', user: { id: 'cust-1' } },
    });
    const profSpy = vi.spyOn(authService, 'fetchProfile').mockResolvedValue({
      id: 'cust-1',
      role: 'customer',
      account_status: 'Active',
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/customer/dashboard" element={<div>Customer Portal Ready</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'user@gmail.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'DemoUser@2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Customer Portal Ready/i)).toBeInTheDocument();
    expect(completeAuthSession).toHaveBeenCalledTimes(1);

    authSpy.mockRestore();
    loginSpy.mockRestore();
    profSpy.mockRestore();
  });

  it('shows Resend Verification Email option on RegisterPage when email confirmation is required', async () => {
    const authSpy = vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      isAuthenticated: false,
      profile: null,
      profileLoading: false,
      isAdmin: false,
      isConfigured: true,
      completeAuthSession: vi.fn(),
    });
    const regSpy = vi.spyOn(authService, 'registerCustomer').mockResolvedValue({
      user: { id: 'cust-2', email: 'newuser@gmail.com' },
      session: null,
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'New User' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'newuser@gmail.com' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), {
      target: { value: '+91 98111 20001' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'DemoUser@2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
      target: { value: 'DemoUser@2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Customer Account/i }));

    expect(await screen.findByText(/Account created for newuser@gmail.com/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Resend Verification Email/i })).toBeInTheDocument();

    authSpy.mockRestore();
    regSpy.mockRestore();
  });
});
