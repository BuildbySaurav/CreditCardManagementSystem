// Centralized Feature Flags for CCMS
// Billing & real payment processing remain disabled in this academic prototype.
// Set VITE_BILLING_ENABLED=true only when a verified payment provider is integrated.

export const BILLING_ENABLED = import.meta.env.VITE_BILLING_ENABLED === 'true';
