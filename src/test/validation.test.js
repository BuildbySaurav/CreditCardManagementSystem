import { describe, expect, it } from 'vitest';
import {
  evaluatePasswordStrength,
  validateApplicationForm,
  validateDemoTransactionForm,
  validateEmail,
  validateIssueCardForm,
  validatePhone,
  validateRegistrationForm,
} from '../utils/validation';

describe('Validation utilities', () => {
  it('validates email addresses accurately', () => {
    expect(validateEmail('')).toBeTruthy();
    expect(validateEmail('not-an-email')).toBeTruthy();
    expect(validateEmail('aarav.sharma@ccms-demo.edu')).toBe('');
  });

  it('validates phone numbers accurately', () => {
    expect(validatePhone('')).toBeTruthy();
    expect(validatePhone('12345')).toBeTruthy();
    expect(validatePhone('+91 98111 20001')).toBe('');
  });

  it('enforces strong password rules', () => {
    expect(evaluatePasswordStrength('weak').valid).toBe(false);
    expect(evaluatePasswordStrength('Password1').valid).toBe(false);
    const strong = evaluatePasswordStrength('DemoUser@2026!');
    expect(strong.valid).toBe(true);
    expect(strong.label).toBe('Strong');
  });

  it('validates registration form including password confirmation', () => {
    const errors = validateRegistrationForm({
      fullName: 'A',
      email: 'bad',
      phone: '123',
      password: 'DemoUser@2026!',
      confirmPassword: 'Mismatch@2026!',
    });
    expect(errors.fullName).toBeTruthy();
    expect(errors.email).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors.confirmPassword).toBe('Passwords do not match.');
  });

  it('validates card application age and required fields', () => {
    const minorDob = new Date();
    minorDob.setFullYear(minorDob.getFullYear() - 16);

    const errors = validateApplicationForm({
      full_name: 'Rohan',
      date_of_birth: minorDob.toISOString().slice(0, 10),
      email: 'rohan@example.com',
      phone: '+91 98333 40003',
      address: '704 Horizon Towers',
      employment_type: 'Student',
      employment_details: 'University Student',
      monthly_income: 500,
      requested_card_type: 'Classic',
    });
    expect(errors.date_of_birth).toContain('18');
  });

  it('validates issue card limits and demo transaction amounts', () => {
    expect(validateIssueCardForm({ cardNetwork: 'Visa', creditLimit: 100, cardStatus: 'Active' }).creditLimit).toBeTruthy();
    expect(validateIssueCardForm({ cardNetwork: 'Visa', creditLimit: 5000, cardStatus: 'Active' })).toEqual({});

    expect(
      validateDemoTransactionForm({
        card_id: 'c1',
        merchant_name: 'Demo Shop',
        amount: -5,
        transaction_type: 'Purchase',
        transaction_status: 'Successful',
      }).amount
    ).toBeTruthy();
  });
});
