import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

export async function fetchCustomerCards(userId) {
  assertSupabaseConfigured();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    throw new Error('Authentication session required to view credit cards.');
  }

  const { data, error } = await supabase
    .from('credit_cards')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to fetch your credit cards.'));
  }
  return data || [];
}

export async function fetchCustomerCardById(cardId) {
  assertSupabaseConfigured();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    throw new Error('Authentication session missing. Please log in to view card details.');
  }

  const { data, error } = await supabase
    .from('credit_cards')
    .select('*')
    .eq('id', cardId)
    .eq('user_id', sessionData.session.user.id)
    .maybeSingle();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to fetch card details.'));
  }
  return data;
}

export async function verifySessionForCardReveal() {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    throw new Error('Active authentication session verified failed. Please log in again.');
  }
  return data.user;
}

export async function updateCustomerCardStatus(cardId, newStatus) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('customer_update_card_status', {
    p_card_id: cardId,
    p_new_status: newStatus,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to update card status.'));
  }
  return data;
}
