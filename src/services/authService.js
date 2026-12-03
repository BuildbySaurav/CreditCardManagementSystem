import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

export async function registerCustomer({ fullName, email, phone, password }) {
  assertSupabaseConfigured();
  const emailRedirectTo = `${window.location.origin}/login`;
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      emailRedirectTo,
      data: {
        full_name: fullName.trim(),
        phone: phone.trim(),
      },
    },
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Registration failed. Please try again.'));
  }

  // Supabase returns identities: [] when email already exists with confirmation enabled
  if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email address already exists. Please log in instead.');
  }

  return data;
}

export async function resendConfirmationEmail(email) {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to resend confirmation email.'));
  }
}

export async function loginWithEmail({ email, password }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Sign in failed. Please check your credentials.'));
  }

  return data;
}

export async function logoutUser() {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to sign out.'));
  }
}

export async function requestPasswordReset(email) {
  assertSupabaseConfigured();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to send password reset email.'));
  }
}

export async function updatePassword(newPassword) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to update password.'));
  }

  return data;
}

export async function getActiveSession() {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to verify session.'));
  }
  return data.session;
}

export async function fetchProfile(userId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load user profile.'));
  }

  if (!data) {
    // Self-heal missing profile rows for auth users created before triggers were applied
    const { data: ensured, error: ensureError } = await supabase.rpc('ensure_own_profile');
    if (ensureError || !ensured) {
      throw new Error(
        getFriendlyErrorMessage(
          ensureError,
          'Your user profile could not be found in the database. Please contact an administrator.'
        )
      );
    }
    return ensured;
  }

  return data;
}

export async function updateOwnProfile(userId, updates) {
  assertSupabaseConfigured();
  const payload = {
    full_name: updates.full_name.trim(),
    phone: updates.phone.trim(),
    address: (updates.address || '').trim(),
  };

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to update profile.'));
  }

  await supabase.from('activity_logs').insert({
    user_id: userId,
    performed_by: userId,
    action: 'PROFILE_UPDATED',
    entity_type: 'profile',
    entity_id: userId,
    description: 'Updated account profile details.',
  });

  return data;
}

export async function fetchUserActivityLogs(userId, limit = 25) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load account activity.'));
  }
  return data || [];
}
