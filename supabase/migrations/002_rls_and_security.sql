-- ============================================================================
-- CCMS - Migration 002: Row Level Security (RLS), Triggers & Auth Sync
-- ============================================================================

-- Helper function to check whether the current authenticated user is an admin.
-- SECURITY DEFINER with fixed search_path avoids RLS infinite recursion on profiles.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND account_status = 'Active'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============================================================================
-- Auth Trigger: Automatically create customer profile on auth.users sign-up
-- Never trusts client-supplied roles; always assigns role = 'customer'.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_phone TEXT;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    split_part(COALESCE(NEW.email, 'Customer'), '@', 1)
  );
  v_phone := COALESCE(trim(NEW.raw_user_meta_data->>'phone'), '');

  INSERT INTO public.profiles (id, full_name, email, phone, role, account_status)
  VALUES (NEW.id, v_full_name, COALESCE(NEW.email, ''), v_phone, 'customer', 'Active')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, notification_type)
  VALUES (
    NEW.id,
    'Welcome to CCMS',
    'Your Credit Card Management System account has been created successfully. You can now apply for a demonstration credit card.',
    'success'
  );

  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    NEW.id,
    NEW.id,
    'USER_REGISTERED',
    'profile',
    NEW.id,
    'Customer registered a new CCMS account.'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- Prevent Privilege Escalation on Profiles
-- Non-admins cannot change role, account_status, or email via profile update.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_privileged_profile_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized: You cannot change your account role.';
    END IF;
    IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      RAISE EXCEPTION 'Unauthorized: You cannot change your account status.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Unauthorized: Email address changes are managed through authentication settings.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_privileged_profile_updates ON public.profiles;
CREATE TRIGGER trg_prevent_privileged_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_privileged_profile_updates();

-- ============================================================================
-- Prevent Notification Tampering
-- Non-admins can only update is_read on their own notifications.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_notification_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.notification_type IS DISTINCT FROM OLD.notification_type
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Unauthorized: Customers may only update notification read status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_notification_tampering ON public.notifications;
CREATE TRIGGER trg_prevent_notification_tampering
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_notification_tampering();

-- ============================================================================
-- Application Submission Trigger: Auto-create notification & activity log
-- ============================================================================
CREATE OR REPLACE FUNCTION public.on_application_submitted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (
    user_id,
    title,
    message,
    notification_type,
    related_entity_type,
    related_entity_id
  ) VALUES (
    NEW.user_id,
    'Card Application Submitted',
    format('Your %s credit card application (%s) has been received and is currently Pending review.', NEW.requested_card_type, NEW.application_reference),
    'application',
    'card_application',
    NEW.id
  );

  INSERT INTO public.activity_logs (
    user_id,
    performed_by,
    action,
    entity_type,
    entity_id,
    description
  ) VALUES (
    NEW.user_id,
    COALESCE(auth.uid(), NEW.user_id),
    'APPLICATION_SUBMITTED',
    'card_application',
    NEW.id,
    format('Submitted %s card application (%s).', NEW.requested_card_type, NEW.application_reference)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_application_submitted ON public.card_applications;
CREATE TRIGGER trg_on_application_submitted
  AFTER INSERT ON public.card_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.on_application_submitted();

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES: profiles
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- ============================================================================
-- RLS POLICIES: card_applications
-- ============================================================================
DROP POLICY IF EXISTS "applications_select_own_or_admin" ON public.card_applications;
CREATE POLICY "applications_select_own_or_admin"
  ON public.card_applications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "applications_insert_own" ON public.card_applications;
CREATE POLICY "applications_insert_own"
  ON public.card_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND application_status = 'Pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND rejection_reason IS NULL
  );

DROP POLICY IF EXISTS "applications_update_admin_only" ON public.card_applications;
CREATE POLICY "applications_update_admin_only"
  ON public.card_applications FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS POLICIES: credit_cards
-- ============================================================================
DROP POLICY IF EXISTS "cards_select_own_or_admin" ON public.credit_cards;
CREATE POLICY "cards_select_own_or_admin"
  ON public.credit_cards FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "cards_insert_admin_only" ON public.credit_cards;
CREATE POLICY "cards_insert_admin_only"
  ON public.credit_cards FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "cards_update_admin_only" ON public.credit_cards;
CREATE POLICY "cards_update_admin_only"
  ON public.credit_cards FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS POLICIES: transactions
-- ============================================================================
DROP POLICY IF EXISTS "transactions_select_own_or_admin" ON public.transactions;
CREATE POLICY "transactions_select_own_or_admin"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "transactions_insert_admin_only" ON public.transactions;
CREATE POLICY "transactions_insert_admin_only"
  ON public.transactions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "transactions_update_admin_only" ON public.transactions;
CREATE POLICY "transactions_update_admin_only"
  ON public.transactions FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "transactions_delete_admin_only" ON public.transactions;
CREATE POLICY "transactions_delete_admin_only"
  ON public.transactions FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- RLS POLICIES: notifications
-- ============================================================================
DROP POLICY IF EXISTS "notifications_select_own_or_admin" ON public.notifications;
CREATE POLICY "notifications_select_own_or_admin"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "notifications_update_own_or_admin" ON public.notifications;
CREATE POLICY "notifications_update_own_or_admin"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "notifications_insert_admin_only" ON public.notifications;
CREATE POLICY "notifications_insert_admin_only"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS POLICIES: activity_logs
-- ============================================================================
DROP POLICY IF EXISTS "activity_logs_select_own_or_admin" ON public.activity_logs;
CREATE POLICY "activity_logs_select_own_or_admin"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR performed_by = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "activity_logs_insert_authenticated" ON public.activity_logs;
CREATE POLICY "activity_logs_insert_authenticated"
  ON public.activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (performed_by = auth.uid() AND (user_id = auth.uid() OR public.is_admin()));

-- ============================================================================
-- TABLE & SEQUENCE PRIVILEGES (Required alongside RLS policies in PostgreSQL)
-- ============================================================================
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.card_applications FROM anon;
REVOKE ALL ON public.credit_cards FROM anon;
REVOKE ALL ON public.transactions FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.activity_logs FROM anon;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.application_ref_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.card_ref_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.transaction_ref_seq TO authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.card_applications TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.credit_cards TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;
