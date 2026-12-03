import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BILLING_ENABLED } from '../config/featureFlags';
import { formatCurrency, formatPdfCurrency } from '../utils/formatting';
import { buildTransactionReceiptDoc } from '../utils/pdfReceipt';
import { validateDemoTransferForm } from '../utils/validation';
import BillingComingSoonPage from '../pages/customer/BillingComingSoonPage';
import * as AuthContextModule from '../contexts/AuthContext';
import App from '../App';

describe('Demo Transfers, Billing Flag & PDF Receipt Generation', () => {
  it('keeps centralized BILLING_ENABLED disabled by default', () => {
    expect(BILLING_ENABLED).toBe(false);
  });

  it('validates demo transfer inputs strictly', () => {
    expect(
      validateDemoTransferForm({
        sender_card_id: 'c1',
        receiver_card_id: 'c1',
        amount: 5000,
        description: 'Demo Account Transfer',
      }).receiver_card_id
    ).toBeTruthy();

    expect(
      validateDemoTransferForm({
        sender_card_id: 'c1',
        receiver_card_id: 'c2',
        sender_user_id: 'u1',
        receiver_user_id: 'u1',
        amount: 5000,
        description: 'Demo Account Transfer',
      }).receiver_card_id
    ).toContain('different');

    expect(
      validateDemoTransferForm({
        sender_card_id: 'c1',
        receiver_card_id: 'c2',
        sender_user_id: 'u1',
        receiver_user_id: 'u2',
        senderAvailable: 1000,
        amount: 5000,
        description: 'Demo Account Transfer',
      }).amount
    ).toContain('exceeds');

    expect(
      validateDemoTransferForm({
        sender_card_id: 'c1',
        receiver_card_id: 'c2',
        sender_user_id: 'u1',
        receiver_user_id: 'u2',
        senderAvailable: 10000,
        amount: 5000,
        description: 'Demo Account Transfer',
      })
    ).toEqual({});
  });

  it('formats INR amounts for UI and ASCII-safe PDF output', () => {
    expect(formatCurrency(5000, 'INR')).toContain('5,000.00');
    expect(formatPdfCurrency(5000, 'INR')).toBe('INR 5,000.00');
  });

  it('generates a real downloadable PDF receipt with required DEMO watermark and masked identifiers', () => {
    const sampleTxn = {
      transaction_reference: 'TXN-2026-9901',
      transaction_type: 'DEMO_TRANSFER',
      transaction_status: 'COMPLETED',
      is_demo: true,
      currency: 'INR',
      amount: 5000,
      sender_name: 'Aarav Sharma',
      sender_masked_account: '4532 •••• •••• 1024',
      receiver_name: 'Priya Verma',
      receiver_masked_account: '5412 •••• •••• 2086',
      description: 'Demo Account Transfer',
      transaction_date: '2026-12-03T17:00:00Z',
    };

    const doc = buildTransactionReceiptDoc(sampleTxn);
    const pdfBytes = doc.output('arraybuffer');
    const pdfText = new TextDecoder('latin1').decode(new Uint8Array(pdfBytes));

    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect(pdfBytes.byteLength).toBeGreaterThan(1000);
    expect(pdfText).toContain('DEMO TRANSACTION / NOT A REAL PAYMENT');
    expect(pdfText).toContain('TXN-2026-9901');
    expect(pdfText).toContain('Aarav Sharma');
    expect(pdfText).toContain('4532 XXXX XXXX 1024');
    expect(pdfText).toContain('Priya Verma');
    expect(pdfText).toContain('5412 XXXX XXXX 2086');
    expect(pdfText).toContain('INR 5,000.00');
    expect(pdfText).toContain('academic demonstration only');

    // Ensure full 16-digit numbers are masked if ever passed into receipt builder
    const unmaskedAttemptDoc = buildTransactionReceiptDoc({
      ...sampleTxn,
      sender_masked_account: '4532123456781024',
    });
    const maskedPdfText = new TextDecoder('latin1').decode(
      new Uint8Array(unmaskedAttemptDoc.output('arraybuffer'))
    );
    expect(maskedPdfText).not.toContain('4532123456781024');
    expect(maskedPdfText).toContain('XXXX XXXX 1024');
  });

  it('blocks unauthenticated visitors from /admin/demo-transfers', async () => {
    window.history.pushState({}, '', '/admin/demo-transfers');
    render(<App />);
    expect(await screen.findByText(/Sign In to CCMS/i)).toBeInTheDocument();
  });

  it('renders BillingComingSoonPage intact with BILLING_ENABLED disabled', () => {
    const spy = vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      profile: { full_name: 'Test Customer', role: 'customer', account_status: 'Active' },
      unreadCount: 0,
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/customer/billing']}>
        <BillingComingSoonPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Under Development \/ Coming Soon/i)).toBeInTheDocument();
    expect(screen.getByText(/BILLING_ENABLED = false/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
