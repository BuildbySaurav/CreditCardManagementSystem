import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  createValidatedFetch,
  sanitizeEnvValue,
  validateSupabaseConfig,
} from '../services/supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';
import LoginPage from '../pages/public/LoginPage';
import * as AuthContextModule from '../contexts/AuthContext';
import * as authService from '../services/authService';

describe('Supabase Client Config, Fetch Validation & Auth Diagnostics', () => {
  it('sanitizes quotes, BOM, whitespace, and newlines from env values', () => {
    expect(sanitizeEnvValue('  "https://example.supabase.co"\r\n ')).toBe(
      'https://example.supabase.co'
    );
    expect(sanitizeEnvValue("\uFEFF'sb_publishable_abc\n123'")).toBe('sb_publishable_abc123');
    expect(sanitizeEnvValue(undefined)).toBe('');
  });

  it('validates Supabase URL and publishable/anon key strictly', () => {
    const valid = validateSupabaseConfig(
      'https://bmkronzggolsqijqazqu.supabase.co',
      'sb_publishable_kZzjBYv0jN-VEH7TrtCn_g_IqBbk1Wa'
    );
    expect(valid.isConfigured).toBe(true);
    expect(valid.diagnostics.urlValid).toBe(true);
    expect(valid.diagnostics.keyValid).toBe(true);

    const missingUrl = validateSupabaseConfig('', 'sb_publishable_abc');
    expect(missingUrl.isConfigured).toBe(false);
    expect(missingUrl.diagnostics.urlValid).toBe(false);

    const badProtocol = validateSupabaseConfig('ftp://example.supabase.co', 'sb_publishable_abc');
    expect(badProtocol.isConfigured).toBe(false);

    const nonAsciiKey = validateSupabaseConfig(
      'https://example.supabase.co',
      'sb_publishable_bad•key'
    );
    expect(nonAsciiKey.isConfigured).toBe(false);
    expect(nonAsciiKey.diagnostics.keyValid).toBe(false);
  });

  it('strips undefined RequestInit properties and rejects invalid headers in validated fetch', async () => {
    const mockBaseFetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    const safeFetch = createValidatedFetch(mockBaseFetch);

    await safeFetch('https://example.supabase.co/rest/v1/profiles?select=*', {
      method: 'GET',
      headers: {
        apikey: 'sb_publishable_test',
        Authorization: 'Bearer token_123',
        'X-Optional': undefined,
      },
      body: undefined,
      signal: undefined,
    });

    expect(mockBaseFetch).toHaveBeenCalledTimes(1);
    const [, passedInit] = mockBaseFetch.mock.calls[0];
    expect('body' in passedInit).toBe(false);
    expect('signal' in passedInit).toBe(false);
    expect(passedInit.headers instanceof Headers).toBe(true);
    expect(passedInit.headers.has('X-Optional')).toBe(false);
    expect(passedInit.headers.get('apikey')).toBe('sb_publishable_test');

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      safeFetch('https://example.supabase.co/auth/v1/token', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer bad\ntoken',
        },
      })
    ).rejects.toThrow(/Invalid HTTP header value/i);
    errorSpy.mockRestore();
  });

  it('maps browser fetch Invalid value errors to an actionable message', () => {
    const msg = getFriendlyErrorMessage(
      new TypeError("Failed to execute 'fetch' on 'Window': Invalid value")
    );
    expect(msg).toContain('invalid Supabase URL or header configuration');
  });

  it('logs login lifecycle steps without leaking passwords or tokens', async () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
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
      user: { id: 'user-123', email: 'customer@example.com' },
      session: {
        access_token: 'SECRET_ACCESS_TOKEN_SHOULD_NOT_BE_LOGGED',
        refresh_token: 'SECRET_REFRESH_TOKEN_SHOULD_NOT_BE_LOGGED',
        user: { id: 'user-123' },
      },
    });

    const profSpy = vi.spyOn(authService, 'fetchProfile').mockResolvedValue({
      id: 'user-123',
      role: 'customer',
      account_status: 'Active',
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/customer/dashboard" element={<div>Customer Dashboard Ready</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'customer@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'SuperSecretPassword!1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Customer Dashboard Ready/i)).toBeInTheDocument();

    const loggedText = infoSpy.mock.calls.map((args) => JSON.stringify(args)).join('\n');
    expect(loggedText).toContain('Login initiated');
    expect(loggedText).toContain('Supabase authentication response');
    expect(loggedText).toContain('Session retrieved');
    expect(loggedText).toContain('Profile retrieved');
    expect(loggedText).toContain('Role identified');
    expect(loggedText).toContain('Dashboard redirect completed');

    expect(loggedText).not.toContain('SuperSecretPassword!1');
    expect(loggedText).not.toContain('SECRET_ACCESS_TOKEN_SHOULD_NOT_BE_LOGGED');
    expect(loggedText).not.toContain('SECRET_REFRESH_TOKEN_SHOULD_NOT_BE_LOGGED');

    infoSpy.mockRestore();
    authSpy.mockRestore();
    loginSpy.mockRestore();
    profSpy.mockRestore();
  });
});
