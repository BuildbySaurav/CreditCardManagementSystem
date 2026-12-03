import { describe, expect, it } from 'vitest';
import {
  calculateUtilization,
  escapeCsvCell,
  formatCardDisplayNumber,
  formatCurrency,
  formatExpiry,
} from '../utils/formatting';
import { getCustomerCardActionPermissions } from '../utils/permissions';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

describe('Formatting, permissions, and error sanitization', () => {
  it('masks card number and expiry until revealed', () => {
    const card = {
      masked_card_number: '4532 •••• •••• 8491',
      last_four: '8491',
      expiry_month: 8,
      expiry_year: 2029,
    };

    expect(formatCardDisplayNumber(card, false)).toBe('•••• •••• •••• 8491');
    expect(formatCardDisplayNumber(card, true)).toBe('4532 •••• •••• 8491');
    expect(formatExpiry(8, 2029, false)).toBe('••/••••');
    expect(formatExpiry(8, 2029, true)).toBe('08/2029');
  });

  it('computes utilization and formats currency', () => {
    expect(calculateUtilization(10000, 2500)).toBe(25);
    expect(calculateUtilization(0, 500)).toBe(0);
    expect(formatCurrency(1250.5)).toBe('$1,250.50');
  });

  it('protects CSV cells against formula injection', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');
  });

  it('enforces customer card lifecycle permission rules', () => {
    expect(getCustomerCardActionPermissions({ card_status: 'Expired' })).toMatchObject({
      canActivate: false,
      canBlock: false,
      canReactivate: false,
    });
    expect(
      getCustomerCardActionPermissions({ card_status: 'Blocked', blocked_by_admin: true }).canReactivate
    ).toBe(false);
    expect(
      getCustomerCardActionPermissions({ card_status: 'Blocked', blocked_by_admin: false }).canReactivate
    ).toBe(true);
    expect(
      getCustomerCardActionPermissions({ card_status: 'Pending Activation' }).canActivate
    ).toBe(true);
  });

  it('sanitizes internal SQL errors for end users', () => {
    const msg = getFriendlyErrorMessage({ message: 'pg_catalog violates constraint xyz' }, 'Safe fallback');
    expect(msg).toBe('Safe fallback');
  });
});
