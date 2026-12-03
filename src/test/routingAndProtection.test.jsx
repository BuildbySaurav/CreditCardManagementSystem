import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import ProtectedRoute from '../routes/ProtectedRoute';
import * as AuthContextModule from '../contexts/AuthContext';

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
});
