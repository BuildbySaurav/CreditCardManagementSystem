import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

export async function submitCardApplication(userId, formData) {
  assertSupabaseConfigured();
  const payload = {
    user_id: userId,
    full_name: formData.full_name.trim(),
    date_of_birth: formData.date_of_birth,
    email: formData.email.trim().toLowerCase(),
    phone: formData.phone.trim(),
    address: formData.address.trim(),
    employment_type: formData.employment_type,
    employment_details: formData.employment_details.trim(),
    monthly_income: Number(formData.monthly_income),
    requested_card_type: formData.requested_card_type,
    application_status: 'Pending',
  };

  const { data, error } = await supabase
    .from('card_applications')
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to submit your credit card application.'));
  }
  return data;
}

export async function fetchCustomerApplications(userId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('card_applications')
    .select('*')
    .eq('user_id', userId)
    .order('submitted_at', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load your applications.'));
  }
  return data || [];
}
