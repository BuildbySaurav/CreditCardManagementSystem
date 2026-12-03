import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

export async function fetchAdminDashboardOverview() {
  assertSupabaseConfigured();
  const [customersRes, cardsRes, appsRes, txnsRes, logsRes] = await Promise.all([
    supabase.from('profiles').select('id, role, account_status, created_at').eq('role', 'customer'),
    supabase.from('credit_cards').select('id, card_status, card_type, card_network, credit_limit, outstanding_balance'),
    supabase.from('card_applications').select('id, application_status, requested_card_type, submitted_at'),
    supabase.from('transactions').select('id, amount, transaction_type, transaction_status, transaction_date'),
    supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(8),
  ]);

  const errors = [customersRes.error, cardsRes.error, appsRes.error, txnsRes.error, logsRes.error].filter(Boolean);
  if (errors.length > 0) {
    throw new Error(getFriendlyErrorMessage(errors[0], 'Unable to load admin dashboard statistics.'));
  }

  const customers = customersRes.data || [];
  const cards = cardsRes.data || [];
  const applications = appsRes.data || [];
  const transactions = txnsRes.data || [];

  return {
    stats: {
      totalCustomers: customers.length,
      totalCards: cards.length,
      activeCards: cards.filter((c) => c.card_status === 'Active').length,
      blockedCards: cards.filter((c) => c.card_status === 'Blocked').length,
      totalApplications: applications.length,
      pendingApplications: applications.filter((a) => ['Pending', 'Under Review'].includes(a.application_status)).length,
      approvedApplications: applications.filter((a) => a.application_status === 'Approved').length,
      rejectedApplications: applications.filter((a) => a.application_status === 'Rejected').length,
      totalTransactions: transactions.length,
    },
    customers,
    cards,
    applications,
    transactions,
    recentLogs: logsRes.data || [],
  };
}

export async function fetchAllCustomers() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'customer')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load customer records.'));
  }
  return data || [];
}

export async function updateCustomerAccountStatus(customerId, accountStatus, adminId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .update({ account_status: accountStatus })
    .eq('id', customerId)
    .select()
    .single();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to update customer account status.'));
  }

  await supabase.from('activity_logs').insert({
    user_id: customerId,
    performed_by: adminId,
    action: 'ACCOUNT_STATUS_UPDATED',
    entity_type: 'profile',
    entity_id: customerId,
    description: `Administrator set customer account status to ${accountStatus}.`,
  });

  await supabase.from('notifications').insert({
    user_id: customerId,
    title: 'Account Status Updated',
    message: `Your account status has been updated to ${accountStatus} by an administrator.`,
    notification_type: accountStatus === 'Active' ? 'info' : 'warning',
  });

  return data;
}

export async function fetchAllCards() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('credit_cards')
    .select('*, profiles(full_name, email)')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load credit cards.'));
  }
  return data || [];
}

export async function adminUpdateCardStatus(cardId, newStatus, reason = '') {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_update_card_status', {
    p_card_id: cardId,
    p_new_status: newStatus,
    p_reason: reason || null,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to update card status.'));
  }
  return data;
}

export async function fetchAllApplications() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('card_applications')
    .select('*, credit_cards(id, card_reference)')
    .order('submitted_at', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load card applications.'));
  }
  return data || [];
}

export async function adminReviewApplication(applicationId, newStatus, rejectionReason = '') {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_review_application', {
    p_application_id: applicationId,
    p_new_status: newStatus,
    p_rejection_reason: rejectionReason || null,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to review application.'));
  }
  return data;
}

export async function adminIssueCardForApplication(applicationId, { cardNetwork, creditLimit, cardStatus }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_issue_card_for_application', {
    p_application_id: applicationId,
    p_card_network: cardNetwork,
    p_credit_limit: Number(creditLimit),
    p_card_status: cardStatus,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to issue credit card.'));
  }
  return data;
}

export async function fetchAllTransactions() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('transactions')
    .select(
      '*, profiles:user_id(full_name, email), credit_cards:card_id(card_reference, masked_card_number, card_type)'
    )
    .order('transaction_date', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load system transactions.'));
  }
  return data || [];
}

export async function adminCreateDemoTransfer({ senderCardId, receiverCardId, amount, description }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_create_demo_transfer', {
    p_sender_card_id: senderCardId,
    p_receiver_card_id: receiverCardId,
    p_amount: Number(amount),
    p_description: description?.trim() || 'Demo Account Transfer',
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to create simulated demo transfer.'));
  }
  return data;
}

export async function adminCreateDemoTransaction(payload) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_create_demo_transaction', {
    p_card_id: payload.card_id,
    p_merchant_name: payload.merchant_name,
    p_merchant_category: payload.merchant_category || 'General',
    p_amount: Number(payload.amount),
    p_transaction_type: payload.transaction_type,
    p_transaction_status: payload.transaction_status,
    p_description: payload.description || '',
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to create demonstration transaction.'));
  }
  return data;
}

export async function fetchAllActivityLogs(limit = 100) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load activity logs.'));
  }
  return data || [];
}

export async function fetchAllSystemNotifications(limit = 60) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('notifications')
    .select('*, profiles(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load system notifications.'));
  }
  return data || [];
}
