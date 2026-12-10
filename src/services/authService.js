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
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail || typeof password !== 'string' || !password.length) {
    throw new Error('Email address and password are required.');
  }

  const emailDomain = normalizedEmail.includes('@') ? normalizedEmail.split('@')[1] : 'unknown';
  console.info('[CCMS Auth] Login initiated', { emailDomain });

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  console.info('[CCMS Auth] Supabase authentication response', {
    hasUser: Boolean(data?.user?.id),
    hasSession: Boolean(data?.session),
    errorName: error?.name || null,
    errorStatus: error?.status ?? null,
    errorMessage: error?.message || null,
  });

  if (error) {
    console.error('[CCMS Auth] signInWithPassword error:', {
      name: error.name,
      status: error.status ?? null,
      code: error.code || null,
      message: error.message,
    });
    throw new Error(getFriendlyErrorMessage(error, 'Sign in failed. Please check your credentials.'));
  }

  if (!data?.user?.id || !data?.session) {
    throw new Error('Authentication did not return an active user session. Please try again.');
  }

  console.info('[CCMS Auth] Session retrieved', {
    userId: data.user.id,
    hasSession: true,
    expiresAt: data.session.expires_at ?? null,
  });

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
  if (!userId || typeof userId !== 'string') {
    throw new Error('Authenticated user ID is missing.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('[CCMS Auth] fetchProfile failed:', {
      code: error.code || null,
      message: error.message,
    });
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load user profile.'));
  }

  if (!data) {
    // Self-heal missing profile rows for auth users created before triggers were applied
    const { data: ensured, error: ensureError } = await supabase.rpc('ensure_own_profile');
    if (ensureError || !ensured) {
      console.error('[CCMS Auth] ensure_own_profile failed:', {
        code: ensureError?.code || null,
        message: ensureError?.message || null,
      });
      throw new Error(
        getFriendlyErrorMessage(
          ensureError,
          'Your user profile could not be found in the database. Please contact an administrator.'
        )
      );
    }
    console.info('[CCMS Auth] Profile retrieved (self-healed)', {
      userId: ensured.id,
      role: ensured.role,
      accountStatus: ensured.account_status,
    });
    return ensured;
  }

  console.info('[CCMS Auth] Profile retrieved', {
    userId: data.id,
    role: data.role,
    accountStatus: data.account_status,
  });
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
