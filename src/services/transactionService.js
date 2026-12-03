import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

function buildBaseTransactionQuery(userId, filters, includeDemoTransferCols) {
  let query = supabase
    .from('transactions')
    .select(
      '*, profiles:user_id(full_name), credit_cards:card_id(card_reference, masked_card_number, card_type, card_network)'
    )
    .order('transaction_date', { ascending: false });

  if (includeDemoTransferCols) {
    query = query.or(`user_id.eq.${userId},sender_user_id.eq.${userId},receiver_user_id.eq.${userId}`);
  } else {
    query = query.eq('user_id', userId);
  }

  if (filters.type && filters.type !== 'All') {
    query = query.eq('transaction_type', filters.type);
  }
  if (filters.status && filters.status !== 'All') {
    query = query.eq('transaction_status', filters.status);
  }
  if (filters.cardId && filters.cardId !== 'All') {
    if (includeDemoTransferCols) {
      query = query.or(
        `card_id.eq.${filters.cardId},sender_card_id.eq.${filters.cardId},receiver_card_id.eq.${filters.cardId}`
      );
    } else {
      query = query.eq('card_id', filters.cardId);
    }
  }
  if (filters.dateFrom) {
    query = query.gte('transaction_date', `${filters.dateFrom}T00:00:00`);
  }
  if (filters.dateTo) {
    query = query.lte('transaction_date', `${filters.dateTo}T23:59:59`);
  }
  if (filters.amountMin !== '' && filters.amountMin !== undefined) {
    const minVal = Number(filters.amountMin);
    if (!Number.isNaN(minVal) && minVal >= 0) {
      query = query.gte('amount', minVal);
    }
  }
  if (filters.amountMax !== '' && filters.amountMax !== undefined) {
    const maxVal = Number(filters.amountMax);
    if (!Number.isNaN(maxVal) && maxVal >= 0) {
      query = query.lte('amount', maxVal);
    }
  }

  return query;
}

export async function fetchCustomerTransactions(userId, filters = {}) {
  assertSupabaseConfigured();

  let { data, error } = await buildBaseTransactionQuery(userId, filters, true);

  // Graceful fallback if migration 005_demo_transfers.sql has not been applied in Supabase yet
  if (
    error &&
    (error.code === '42703' || String(error.message || '').toLowerCase().includes('does not exist'))
  ) {
    const fallbackRes = await buildBaseTransactionQuery(userId, filters, false);
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load transaction history.'));
  }

  let rows = data || [];
  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (t) =>
        t.merchant_name?.toLowerCase().includes(term) ||
        t.transaction_reference?.toLowerCase().includes(term) ||
        t.sender_name?.toLowerCase().includes(term) ||
        t.receiver_name?.toLowerCase().includes(term) ||
        t.description?.toLowerCase().includes(term) ||
        t.merchant_category?.toLowerCase().includes(term)
    );
  }

  return rows;
}

export async function fetchCustomerTransactionById(_userId, transactionId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('transactions')
    .select(
      '*, profiles:user_id(full_name), credit_cards:card_id(card_reference, masked_card_number, card_type, card_network)'
    )
    .eq('id', transactionId)
    .maybeSingle();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to fetch transaction details.'));
  }
  return data;
}
