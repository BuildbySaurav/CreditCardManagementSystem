-- ============================================================================
-- CCMS - Migration 003: Secure Business-Logic RPC Functions
-- ============================================================================

-- 1. Customer Card Status Update (Activation / Blocking / Reactivation)
CREATE OR REPLACE FUNCTION public.customer_update_card_status(
  p_card_id UUID,
  p_new_status TEXT
)
RETURNS public.credit_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_card public.credit_cards;
  v_updated public.credit_cards;
  v_action TEXT;
  v_message TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_card
  FROM public.credit_cards
  WHERE id = p_card_id AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card not found or access denied.';
  END IF;

  IF p_new_status NOT IN ('Active', 'Blocked') THEN
    RAISE EXCEPTION 'Invalid target card status requested.';
  END IF;

  IF v_card.card_status = 'Expired' THEN
    RAISE EXCEPTION 'Expired cards cannot be activated or modified by the cardholder.';
  END IF;

  IF v_card.card_status = p_new_status THEN
    RETURN v_card;
  END IF;

  IF p_new_status = 'Active' AND v_card.card_status = 'Blocked' AND v_card.blocked_by_admin THEN
    RAISE EXCEPTION 'This card was blocked by an administrator. Please contact support to request reactivation.';
  END IF;

  UPDATE public.credit_cards
  SET
    card_status = p_new_status,
    blocked_by_admin = FALSE,
    status_reason = CASE
      WHEN p_new_status = 'Blocked' THEN 'Blocked by cardholder request'
      WHEN v_card.card_status = 'Pending Activation' THEN 'Activated by cardholder'
      ELSE 'Reactivated by cardholder'
    END
  WHERE id = p_card_id
  RETURNING * INTO v_updated;

  v_action := CASE
    WHEN p_new_status = 'Blocked' THEN 'CARD_BLOCKED'
    WHEN v_card.card_status = 'Pending Activation' THEN 'CARD_ACTIVATED'
    ELSE 'CARD_REACTIVATED'
  END;

  v_message := CASE
    WHEN p_new_status = 'Blocked' THEN format('Your %s card (%s) has been blocked as requested.', v_card.card_type, v_card.masked_card_number)
    WHEN v_card.card_status = 'Pending Activation' THEN format('Your %s card (%s) is now Active and ready for demonstration use.', v_card.card_type, v_card.masked_card_number)
    ELSE format('Your %s card (%s) has been reactivated.', v_card.card_type, v_card.masked_card_number)
  END;

  INSERT INTO public.notifications (user_id, title, message, notification_type, related_entity_type, related_entity_id)
  VALUES (
    auth.uid(),
    CASE WHEN p_new_status = 'Blocked' THEN 'Card Blocked' ELSE 'Card Status Updated' END,
    v_message,
    CASE WHEN p_new_status = 'Blocked' THEN 'warning' ELSE 'success' END,
    'credit_card',
    p_card_id
  );

  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    auth.uid(),
    auth.uid(),
    v_action,
    'credit_card',
    p_card_id,
    format('Card %s changed status from %s to %s.', v_card.card_reference, v_card.card_status, p_new_status)
  );

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_update_card_status(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.customer_update_card_status(UUID, TEXT) TO authenticated;

-- 2. Admin Review Application (Under Review / Approved / Rejected)
CREATE OR REPLACE FUNCTION public.admin_review_application(
  p_application_id UUID,
  p_new_status TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS public.card_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app public.card_applications;
  v_updated public.card_applications;
  v_clean_reason TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;

  IF p_new_status NOT IN ('Under Review', 'Approved', 'Rejected') THEN
    RAISE EXCEPTION 'Invalid application decision status.';
  END IF;

  SELECT * INTO v_app FROM public.card_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  IF v_app.application_status IN ('Approved', 'Rejected') THEN
    RAISE EXCEPTION 'This application has already been finalized (%).', v_app.application_status;
  END IF;

  v_clean_reason := NULLIF(trim(COALESCE(p_rejection_reason, '')), '');
  IF p_new_status = 'Rejected' AND v_clean_reason IS NULL THEN
    RAISE EXCEPTION 'A rejection reason is required when rejecting an application.';
  END IF;

  UPDATE public.card_applications
  SET
    application_status = p_new_status,
    rejection_reason = CASE WHEN p_new_status = 'Rejected' THEN v_clean_reason ELSE NULL END,
    reviewed_by = auth.uid(),
    reviewed_at = NOW()
  WHERE id = p_application_id
  RETURNING * INTO v_updated;

  INSERT INTO public.notifications (user_id, title, message, notification_type, related_entity_type, related_entity_id)
  VALUES (
    v_app.user_id,
    format('Application %s', p_new_status),
    CASE
      WHEN p_new_status = 'Approved' THEN format('Congratulations! Your %s card application (%s) has been approved. A demonstration card can now be issued.', v_app.requested_card_type, v_app.application_reference)
      WHEN p_new_status = 'Rejected' THEN format('Your %s card application (%s) was rejected. Reason: %s', v_app.requested_card_type, v_app.application_reference, v_clean_reason)
      ELSE format('Your %s card application (%s) is now Under Review.', v_app.requested_card_type, v_app.application_reference)
    END,
    CASE
      WHEN p_new_status = 'Approved' THEN 'success'
      WHEN p_new_status = 'Rejected' THEN 'error'
      ELSE 'info'
    END,
    'card_application',
    p_application_id
  );

  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    v_app.user_id,
    auth.uid(),
    'APPLICATION_' || upper(replace(p_new_status, ' ', '_')),
    'card_application',
    p_application_id,
    format('Admin set application %s status to %s.', v_app.application_reference, p_new_status)
  );

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_application(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_review_application(UUID, TEXT, TEXT) TO authenticated;

-- 3. Admin Issue Fictional Credit Card for Approved Application
CREATE OR REPLACE FUNCTION public.admin_issue_card_for_application(
  p_application_id UUID,
  p_card_network TEXT DEFAULT 'Visa',
  p_credit_limit NUMERIC DEFAULT 5000,
  p_card_status TEXT DEFAULT 'Active'
)
RETURNS public.credit_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app public.card_applications;
  v_existing public.credit_cards;
  v_card public.credit_cards;
  v_prefix TEXT;
  v_last_four TEXT;
  v_masked TEXT;
  v_exp_month INTEGER;
  v_exp_year INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;

  IF p_card_network NOT IN ('Visa', 'Mastercard') THEN
    RAISE EXCEPTION 'Card network must be Visa or Mastercard.';
  END IF;

  IF p_credit_limit IS NULL OR p_credit_limit < 500 OR p_credit_limit > 500000 THEN
    RAISE EXCEPTION 'Credit limit must be between 500 and 500,000.';
  END IF;

  IF p_card_status NOT IN ('Active', 'Pending Activation') THEN
    RAISE EXCEPTION 'Initial card status must be Active or Pending Activation.';
  END IF;

  SELECT * INTO v_app FROM public.card_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  IF v_app.application_status <> 'Approved' THEN
    RAISE EXCEPTION 'Cards can only be issued for Approved applications.';
  END IF;

  SELECT * INTO v_existing FROM public.credit_cards WHERE application_id = p_application_id;
  IF FOUND THEN
    RAISE EXCEPTION 'A credit card has already been issued for this application.';
  END IF;

  -- Strictly fictional demonstration masked card number (no real PAN/CVV/PIN)
  v_prefix := CASE WHEN p_card_network = 'Visa' THEN '4532' ELSE '5412' END;
  v_last_four := lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
  v_masked := v_prefix || ' •••• •••• ' || v_last_four;
  v_exp_month := EXTRACT(MONTH FROM NOW())::int;
  v_exp_year := EXTRACT(YEAR FROM NOW())::int + 4;

  INSERT INTO public.credit_cards (
    user_id,
    application_id,
    masked_card_number,
    last_four,
    cardholder_name,
    card_type,
    card_network,
    expiry_month,
    expiry_year,
    credit_limit,
    available_credit,
    outstanding_balance,
    card_status,
    blocked_by_admin,
    status_reason
  ) VALUES (
    v_app.user_id,
    v_app.id,
    v_masked,
    v_last_four,
    upper(v_app.full_name),
    v_app.requested_card_type,
    p_card_network,
    v_exp_month,
    v_exp_year,
    p_credit_limit,
    p_credit_limit,
    0,
    p_card_status,
    FALSE,
    'Issued upon application approval'
  )
  RETURNING * INTO v_card;

  INSERT INTO public.notifications (user_id, title, message, notification_type, related_entity_type, related_entity_id)
  VALUES (
    v_app.user_id,
    'New Credit Card Issued',
    format('Your new %s %s card (%s) has been issued with a credit limit of $%s.', p_card_network, v_app.requested_card_type, v_masked, to_char(p_credit_limit, 'FM999,999,990.00')),
    'card',
    'credit_card',
    v_card.id
  );

  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    v_app.user_id,
    auth.uid(),
    'CARD_ISSUED',
    'credit_card',
    v_card.id,
    format('Issued fictional %s %s card (%s) for application %s.', p_card_network, v_app.requested_card_type, v_card.card_reference, v_app.application_reference)
  );

  RETURN v_card;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_issue_card_for_application(UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_issue_card_for_application(UUID, TEXT, NUMERIC, TEXT) TO authenticated;

-- 4. Admin Update Card Status
CREATE OR REPLACE FUNCTION public.admin_update_card_status(
  p_card_id UUID,
  p_new_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.credit_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_card public.credit_cards;
  v_updated public.credit_cards;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;

  IF p_new_status NOT IN ('Active', 'Blocked', 'Pending Activation', 'Expired') THEN
    RAISE EXCEPTION 'Invalid card status.';
  END IF;

  SELECT * INTO v_card FROM public.credit_cards WHERE id = p_card_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Credit card not found.';
  END IF;

  UPDATE public.credit_cards
  SET
    card_status = p_new_status,
    blocked_by_admin = (p_new_status = 'Blocked'),
    status_reason = COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''), 'Updated by administrator')
  WHERE id = p_card_id
  RETURNING * INTO v_updated;

  INSERT INTO public.notifications (user_id, title, message, notification_type, related_entity_type, related_entity_id)
  VALUES (
    v_card.user_id,
    'Card Status Updated by Admin',
    format('Your %s card (%s) status has been updated to %s.', v_card.card_type, v_card.masked_card_number, p_new_status),
    CASE WHEN p_new_status IN ('Blocked', 'Expired') THEN 'warning' ELSE 'card' END,
    'credit_card',
    p_card_id
  );

  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    v_card.user_id,
    auth.uid(),
    'ADMIN_CARD_STATUS_UPDATED',
    'credit_card',
    p_card_id,
    format('Admin changed card %s status from %s to %s.', v_card.card_reference, v_card.card_status, p_new_status)
  );

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_card_status(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_card_status(UUID, TEXT, TEXT) TO authenticated;

-- 5. Admin Create Demonstration Transaction
CREATE OR REPLACE FUNCTION public.admin_create_demo_transaction(
  p_card_id UUID,
  p_merchant_name TEXT,
  p_merchant_category TEXT,
  p_amount NUMERIC,
  p_transaction_type TEXT,
  p_transaction_status TEXT,
  p_description TEXT DEFAULT ''
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_card public.credit_cards;
  v_txn public.transactions;
  v_new_balance NUMERIC;
  v_new_available NUMERIC;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Transaction amount must be greater than zero.';
  END IF;

  IF p_transaction_type NOT IN ('Purchase', 'Refund', 'Adjustment') THEN
    RAISE EXCEPTION 'Invalid transaction type.';
  END IF;

  IF p_transaction_status NOT IN ('Successful', 'Pending', 'Failed') THEN
    RAISE EXCEPTION 'Invalid transaction status.';
  END IF;

  SELECT * INTO v_card FROM public.credit_cards WHERE id = p_card_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target credit card not found.';
  END IF;

  IF p_transaction_status = 'Successful' THEN
    IF p_transaction_type = 'Purchase' THEN
      IF v_card.card_status <> 'Active' THEN
        RAISE EXCEPTION 'Successful demonstration purchases require an Active card.';
      END IF;
      IF v_card.available_credit < p_amount THEN
        RAISE EXCEPTION 'Insufficient available credit on this demonstration card.';
      END IF;
      v_new_balance := v_card.outstanding_balance + p_amount;
      v_new_available := v_card.available_credit - p_amount;
    ELSE
      -- Refund or Adjustment reduces outstanding balance and restores available credit
      v_new_balance := GREATEST(0, v_card.outstanding_balance - p_amount);
      v_new_available := LEAST(v_card.credit_limit, v_card.available_credit + p_amount);
    END IF;

    UPDATE public.credit_cards
    SET
      outstanding_balance = v_new_balance,
      available_credit = v_new_available
    WHERE id = p_card_id;
  END IF;

  INSERT INTO public.transactions (
    user_id,
    card_id,
    merchant_name,
    merchant_category,
    amount,
    transaction_type,
    transaction_status,
    description,
    transaction_date
  ) VALUES (
    v_card.user_id,
    p_card_id,
    trim(p_merchant_name),
    COALESCE(NULLIF(trim(p_merchant_category), ''), 'General'),
    p_amount,
    p_transaction_type,
    p_transaction_status,
    COALESCE(trim(p_description), ''),
    NOW()
  )
  RETURNING * INTO v_txn;

  INSERT INTO public.notifications (user_id, title, message, notification_type, related_entity_type, related_entity_id)
  VALUES (
    v_card.user_id,
    'Demonstration Transaction Recorded',
    format('%s of $%s at %s (%s) was recorded on card %s.', p_transaction_type, to_char(p_amount, 'FM999,999,990.00'), trim(p_merchant_name), p_transaction_status, v_card.masked_card_number),
    'transaction',
    'transaction',
    v_txn.id
  );

  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    v_card.user_id,
    auth.uid(),
    'DEMO_TRANSACTION_RECORDED',
    'transaction',
    v_txn.id,
    format('Recorded demonstration %s (%s) of $%s at %s.', p_transaction_type, v_txn.transaction_reference, to_char(p_amount, 'FM999,999,990.00'), trim(p_merchant_name))
  );

  RETURN v_txn;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_demo_transaction(UUID, TEXT, TEXT, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_create_demo_transaction(UUID, TEXT, TEXT, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;
