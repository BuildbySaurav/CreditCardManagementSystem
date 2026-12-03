import { assertSupabaseConfigured, supabase } from './supabaseClient';
import { getFriendlyErrorMessage } from '../utils/errorHandling';

export async function fetchNotifications(userId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to load notifications.'));
  }
  return data || [];
}

export async function fetchUnreadNotificationCount(userId) {
  assertSupabaseConfigured();
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) return 0;
  return count || 0;
}

export async function markNotificationAsRead(notificationId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .select()
    .single();

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to mark notification as read.'));
  }
  return data;
}

export async function markAllNotificationsAsRead(userId) {
  assertSupabaseConfigured();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to mark all notifications as read.'));
  }
}
