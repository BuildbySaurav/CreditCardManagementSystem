// Sanitized user-friendly error mapping (never leaks SQL/internal details)

export function getFriendlyErrorMessage(error, fallback = 'An unexpected error occurred. Please try again.') {
  if (!error) return fallback;

  const raw = typeof error === 'string' ? error : error.message || error.error_description || '';
  const lower = raw.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Invalid email address or password. Please verify your credentials.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address from your inbox before signing in.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('over_email_send')) {
    return 'Too many email requests were sent recently. Please wait a minute and try again.';
  }
  if (lower.includes('email address') && lower.includes('invalid')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('user already registered') || lower.includes('duplicate key')) {
    return 'An account or record with these details already exists.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password does not meet the minimum security requirements.';
  }
  if (lower.includes('jwt') || lower.includes('session') || lower.includes('not authenticated')) {
    return 'Your session has expired or is missing. Please log in again.';
  }
  if (lower.includes('unauthorized') || lower.includes('permission denied') || lower.includes('row-level security')) {
    return 'You are not authorized to perform this operation.';
  }
  if (lower.includes('blocked by an administrator')) {
    return 'This card was blocked by an administrator. Please contact support to reactivate it.';
  }
  if (lower.includes('insufficient available credit')) {
    return 'Insufficient available credit on the selected demonstration card.';
  }
  if (lower.includes('rejection reason is required')) {
    return 'Please enter a clear rejection reason before rejecting the application.';
  }
  if (lower.includes('already been issued')) {
    return 'A credit card has already been issued for this application.';
  }
  if (lower.includes('already been finalized')) {
    return 'This application has already been finalized.';
  }
  if (
    lower.includes("failed to execute 'fetch'") ||
    lower.includes('invalid http header') ||
    lower.includes('invalid request url') ||
    lower.includes('malformed request url')
  ) {
    return 'Unable to send the authentication request due to an invalid Supabase URL or header configuration. Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY have no quotes, spaces, or line breaks.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to connect to the server. Please check your internet connection and Supabase configuration.';
  }

  // Strip PostgreSQL internal syntax if present
  if (lower.includes('pg_') || lower.includes('sql') || lower.includes('violates')) {
    return fallback;
  }

  return raw || fallback;
}
