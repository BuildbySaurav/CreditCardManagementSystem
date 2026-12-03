// Reusable frontend validation utilities for CCMS

export const CARD_TYPES = ['Classic', 'Gold', 'Platinum', 'Rewards', 'Business'];
export const CARD_NETWORKS = ['Visa', 'Mastercard'];
export const EMPLOYMENT_TYPES = [
  'Salaried',
  'Self-Employed',
  'Business Owner',
  'Freelancer',
  'Student',
  'Retired',
];
export const TRANSACTION_TYPES = ['Purchase', 'Refund', 'Adjustment', 'DEMO_TRANSFER'];
export const TRANSACTION_STATUSES = ['Successful', 'COMPLETED', 'Pending', 'Failed'];
export const APPLICATION_STATUSES = ['Pending', 'Under Review', 'Approved', 'Rejected'];
export const CARD_STATUSES = ['Active', 'Blocked', 'Pending Activation', 'Expired'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[\d\s\-()]{10,18}$/;

export function validateEmail(email) {
  if (!email || !String(email).trim()) return 'Email address is required.';
  if (!EMAIL_REGEX.test(String(email).trim())) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validatePhone(phone) {
  const cleaned = String(phone || '').trim();
  if (!cleaned) return 'Phone number is required.';
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (!PHONE_REGEX.test(cleaned) || digitsOnly.length < 10 || digitsOnly.length > 15) {
    return 'Please enter a valid 10 to 15 digit phone number.';
  }
  return '';
}

export function evaluatePasswordStrength(password) {
  const val = String(password || '');
  const checks = {
    minLength: val.length >= 8,
    hasUpper: /[A-Z]/.test(val),
    hasLower: /[a-z]/.test(val),
    hasNumber: /\d/.test(val),
    hasSpecial: /[^A-Za-z0-9]/.test(val),
  };
  const score = Object.values(checks).filter(Boolean).length;
  let label = 'Weak';
  if (score >= 5) label = 'Strong';
  else if (score >= 3) label = 'Moderate';

  const valid = checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber && checks.hasSpecial;
  let message = '';
  if (!val) {
    message = 'Password is required.';
  } else if (!valid) {
    message = 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.';
  }
  return { valid, score, label, checks, message };
}

export function validateRegistrationForm(values) {
  const errors = {};
  if (!values.fullName || values.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }
  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhone(values.phone);
  if (phoneErr) errors.phone = phoneErr;

  const pwEval = evaluatePasswordStrength(values.password);
  if (!pwEval.valid) errors.password = pwEval.message;

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateLoginForm(values) {
  const errors = {};
  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;
  if (!values.password || !String(values.password).length) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateProfileForm(values) {
  const errors = {};
  if (!values.full_name || values.full_name.trim().length < 2) {
    errors.full_name = 'Full name must be at least 2 characters.';
  }
  const phoneErr = validatePhone(values.phone);
  if (phoneErr) errors.phone = phoneErr;
  if (values.address && values.address.trim().length > 0 && values.address.trim().length < 5) {
    errors.address = 'Address must be at least 5 characters when provided.';
  }
  return errors;
}

export function validateApplicationForm(values) {
  const errors = {};
  if (!values.full_name || values.full_name.trim().length < 2) {
    errors.full_name = 'Applicant full name is required.';
  }

  if (!values.date_of_birth) {
    errors.date_of_birth = 'Date of birth is required.';
  } else {
    const dob = new Date(values.date_of_birth);
    const today = new Date();
    if (Number.isNaN(dob.getTime())) {
      errors.date_of_birth = 'Invalid date of birth.';
    } else {
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
      if (age < 18) errors.date_of_birth = 'Applicant must be at least 18 years old.';
      if (age > 110) errors.date_of_birth = 'Please enter a valid date of birth.';
    }
  }

  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhone(values.phone);
  if (phoneErr) errors.phone = phoneErr;

  if (!values.address || values.address.trim().length < 5) {
    errors.address = 'Residential address must be at least 5 characters.';
  }

  if (!EMPLOYMENT_TYPES.includes(values.employment_type)) {
    errors.employment_type = 'Please select a valid employment type.';
  }

  if (!values.employment_details || values.employment_details.trim().length < 3) {
    errors.employment_details = 'Please provide employer, business, or occupation details.';
  }

  const income = Number(values.monthly_income);
  if (values.monthly_income === '' || values.monthly_income === null || Number.isNaN(income) || income < 0) {
    errors.monthly_income = 'Monthly income must be a valid non-negative number.';
  } else if (income > 10000000) {
    errors.monthly_income = 'Monthly income exceeds reasonable prototype bounds.';
  }

  if (!CARD_TYPES.includes(values.requested_card_type)) {
    errors.requested_card_type = 'Please select a valid credit card type.';
  }

  return errors;
}

export function validateIssueCardForm(values) {
  const errors = {};
  if (!CARD_NETWORKS.includes(values.cardNetwork)) {
    errors.cardNetwork = 'Select Visa or Mastercard.';
  }
  const limit = Number(values.creditLimit);
  if (Number.isNaN(limit) || limit < 500 || limit > 500000) {
    errors.creditLimit = 'Credit limit must be between $500 and $500,000.';
  }
  if (!['Active', 'Pending Activation'].includes(values.cardStatus)) {
    errors.cardStatus = 'Initial status must be Active or Pending Activation.';
  }
  return errors;
}

export function validateDemoTransactionForm(values) {
  const errors = {};
  if (!values.card_id) errors.card_id = 'Please select a credit card.';
  if (!values.merchant_name || values.merchant_name.trim().length < 2) {
    errors.merchant_name = 'Merchant name must be at least 2 characters.';
  }
  const amount = Number(values.amount);
  if (Number.isNaN(amount) || amount <= 0 || amount > 100000) {
    errors.amount = 'Amount must be greater than $0 and at most $100,000.';
  }
  if (!TRANSACTION_TYPES.includes(values.transaction_type)) {
    errors.transaction_type = 'Invalid transaction type.';
  }
  if (!TRANSACTION_STATUSES.includes(values.transaction_status)) {
    errors.transaction_status = 'Invalid transaction status.';
  }
  return errors;
}

export function validateDemoTransferForm(values) {
  const errors = {};
  if (!values.sender_card_id) {
    errors.sender_card_id = 'Please select a fictional sender account.';
  }
  if (!values.receiver_card_id) {
    errors.receiver_card_id = 'Please select a fictional receiver account.';
  }
  if (values.sender_card_id && values.receiver_card_id && values.sender_card_id === values.receiver_card_id) {
    errors.receiver_card_id = 'Sender and receiver accounts must be different.';
  }
  if (values.sender_user_id && values.receiver_user_id && values.sender_user_id === values.receiver_user_id) {
    errors.receiver_card_id = 'Sender and receiver must belong to different fictional customers.';
  }
  const amount = Number(values.amount);
  if (values.amount === '' || values.amount === null || Number.isNaN(amount) || amount <= 0) {
    errors.amount = 'Amount must be greater than ₹0.';
  } else if (amount > 1000000) {
    errors.amount = 'Demo transfer amount cannot exceed ₹10,00,000.';
  } else if (values.senderAvailable !== undefined && amount > Number(values.senderAvailable)) {
    errors.amount = 'Amount exceeds available demo balance on the selected sender account.';
  }
  if (!values.description || values.description.trim().length < 3) {
    errors.description = 'Please enter a short description (at least 3 characters).';
  }
  return errors;
}
