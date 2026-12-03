-- ============================================================================
-- CCMS - Migration 005: Additive Demo Account Transfers Support
-- ============================================================================
-- Academic Prototype Only: Supports simulated INR demo transfers between
-- fictional accounts with atomic balance updates, dual-party visibility via RLS,
-- and strict administrator-only execution.
-- ============================================================================

-- 1. Expand CHECK constraints on public.transactions additively
ALTER TABLE public.transactions
  DROP CONSTRAINT IF EXISTS transactions_transaction_type_check;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_transaction_type_check
  CHECK (transaction_type IN ('Purchase', 'Refund', 'Adjustment', 'DEMO_TRANSFER'));

ALTER TABLE public.transactions
  DROP CONSTRAINT IF EXISTS transactions_transaction_status_check;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_transaction_status_check
  CHECK (transaction_status IN ('Successful', 'Pending', 'Failed', 'COMPLETED'));

-- 2. Add additive columns for sender/receiver relationships & demo indicators
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR')),
  ADD COLUMN IF NOT EXISTS sender_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sender_card_id UUID REFERENCES public.credit_cards(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sender_name TEXT,
  ADD COLUMN IF NOT EXISTS sender_masked_account TEXT,
  ADD COLUMN IF NOT EXISTS receiver_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS receiver_card_id UUID REFERENCES public.credit_cards(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS receiver_name TEXT,
  ADD COLUMN IF NOT EXISTS receiver_masked_account TEXT;

CREATE INDEX IF NOT EXISTS idx_transactions_sender_user_id ON public.transactions(sender_user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_receiver_user_id ON public.transactions(receiver_user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_is_demo ON public.transactions(is_demo);

-- 3. Update transactions SELECT RLS policy so both sender and receiver see
-- their own demo transfer records, while third-party customers remain blocked.
DROP POLICY IF EXISTS "transactions_select_own_or_admin" ON public.transactions;
CREATE POLICY "transactions_select_own_or_admin"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR sender_user_id = auth.uid()
    OR receiver_user_id = auth.uid()
    OR public.is_admin()
  );

-- 4. Secure Admin-Only Atomic Demo Transfer RPC
CREATE OR REPLACE FUNCTION public.admin_create_demo_transfer(
  p_sender_card_id UUID,
  p_receiver_card_id UUID,
  p_amount NUMERIC,
  p_description TEXT DEFAULT 'Demo Account Transfer'
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender_card public.credit_cards;
  v_receiver_card public.credit_cards;
  v_sender_profile public.profiles;
  v_receiver_profile public.profiles;
  v_clean_desc TEXT;
  v_txn public.transactions;
  v_new_sender_avail NUMERIC;
  v_new_sender_bal NUMERIC;
  v_new_receiver_avail NUMERIC;
  v_new_receiver_bal NUMERIC;
BEGIN
  -- Strict server-side Admin authorization check
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only administrators may create demo transfers.';
  END IF;

  IF p_sender_card_id IS NULL OR p_receiver_card_id IS NULL THEN
    RAISE EXCEPTION 'Both sender and receiver demo accounts are required.';
  END IF;

  IF p_sender_card_id = p_receiver_card_id THEN
    RAISE EXCEPTION 'Sender and receiver accounts must be different.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 1000000 THEN
    RAISE EXCEPTION 'Transfer amount must be greater than 0 and at most 1,000,000.';
  END IF;

  v_clean_desc := COALESCE(NULLIF(trim(COALESCE(p_description, '')), ''), 'Demo Account Transfer');

  -- Deterministic row-level locking order to prevent deadlocks during atomic updates
  IF p_sender_card_id < p_receiver_card_id THEN
    SELECT * INTO v_sender_card FROM public.credit_cards WHERE id = p_sender_card_id FOR UPDATE;
    SELECT * INTO v_receiver_card FROM public.credit_cards WHERE id = p_receiver_card_id FOR UPDATE;
  ELSE
    SELECT * INTO v_receiver_card FROM public.credit_cards WHERE id = p_receiver_card_id FOR UPDATE;
    SELECT * INTO v_sender_card FROM public.credit_cards WHERE id = p_sender_card_id FOR UPDATE;
  END IF;

  IF v_sender_card.id IS NULL OR v_receiver_card.id IS NULL THEN
    RAISE EXCEPTION 'Selected sender or receiver demo account does not exist.';
  END IF;

  IF v_sender_card.user_id = v_receiver_card.user_id THEN
    RAISE EXCEPTION 'Sender and receiver must belong to different fictional customer accounts.';
  END IF;

  IF v_sender_card.card_status <> 'Active' THEN
    RAISE EXCEPTION 'Sender demo card must be Active to send a demo transfer.';
  END IF;

  IF v_receiver_card.card_status <> 'Active' THEN
    RAISE EXCEPTION 'Receiver demo card must be Active to receive a demo transfer.';
  END IF;

  SELECT * INTO v_sender_profile FROM public.profiles WHERE id = v_sender_card.user_id;
  SELECT * INTO v_receiver_profile FROM public.profiles WHERE id = v_receiver_card.user_id;

  IF v_sender_profile.id IS NULL OR v_sender_profile.account_status <> 'Active' THEN
    RAISE EXCEPTION 'Sender customer account is not active.';
  END IF;

  IF v_receiver_profile.id IS NULL OR v_receiver_profile.account_status <> 'Active' THEN
    RAISE EXCEPTION 'Receiver customer account is not active.';
  END IF;

  IF v_sender_card.available_credit < p_amount THEN
    RAISE EXCEPTION 'Insufficient available demo balance on the selected sender account.';
  END IF;

  -- Atomic balance adjustments on explicitly designated fictional demo accounts
  v_new_sender_avail := v_sender_card.available_credit - p_amount;
  v_new_sender_bal := v_sender_card.outstanding_balance + p_amount;

  v_new_receiver_bal := GREATEST(0, v_receiver_card.outstanding_balance - p_amount);
  v_new_receiver_avail := LEAST(v_receiver_card.credit_limit, v_receiver_card.available_credit + p_amount);

  UPDATE public.credit_cards
  SET
    available_credit = v_new_sender_avail,
    outstanding_balance = v_new_sender_bal
  WHERE id = v_sender_card.id;

  UPDATE public.credit_cards
  SET
    available_credit = v_new_receiver_avail,
    outstanding_balance = v_new_receiver_bal
  WHERE id = v_receiver_card.id;

  INSERT INTO public.transactions (
    user_id,
    card_id,
    merchant_name,
    merchant_category,
    amount,
    currency,
    transaction_type,
    transaction_status,
    is_demo,
    sender_user_id,
    sender_card_id,
    sender_name,
    sender_masked_account,
    receiver_user_id,
    receiver_card_id,
    receiver_name,
    receiver_masked_account,
    description,
    transaction_date
  ) VALUES (
    v_sender_card.user_id,
    v_sender_card.id,
    'Demo Transfer: ' || v_receiver_profile.full_name,
    'Demo Account Transfer',
    p_amount,
    'INR',
    'DEMO_TRANSFER',
    'COMPLETED',
    TRUE,
    v_sender_profile.id,
    v_sender_card.id,
    v_sender_profile.full_name,
    v_sender_card.masked_card_number,
    v_receiver_profile.id,
    v_receiver_card.id,
    v_receiver_profile.full_name,
    v_receiver_card.masked_card_number,
    v_clean_desc,
    NOW()
  )
  RETURNING * INTO v_txn;

  -- Notify Sender & Receiver
  INSERT INTO public.notifications (user_id, title, message, notification_type, related_entity_type, related_entity_id)
  VALUES
    (
      v_sender_profile.id,
      'Demo Transfer Sent',
      format('DEMO: INR %s transferred to %s (%s). Ref: %s', to_char(p_amount, 'FM999,999,990.00'), v_receiver_profile.full_name, v_receiver_card.masked_card_number, v_txn.transaction_reference),
      'transaction',
      'transaction',
      v_txn.id
    ),
    (
      v_receiver_profile.id,
      'Demo Transfer Received',
      format('DEMO: INR %s received from %s (%s). Ref: %s', to_char(p_amount, 'FM999,999,990.00'), v_sender_profile.full_name, v_sender_card.masked_card_number, v_txn.transaction_reference),
      'transaction',
      'transaction',
      v_txn.id
    );

  -- Audit log
  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description)
  VALUES (
    v_sender_profile.id,
    auth.uid(),
    'DEMO_TRANSFER_CREATED',
    'transaction',
    v_txn.id,
    format('Admin executed demo transfer %s of INR %s from %s to %s.', v_txn.transaction_reference, to_char(p_amount, 'FM999,999,990.00'), v_sender_profile.full_name, v_receiver_profile.full_name)
  );

  RETURN v_txn;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_demo_transfer(UUID, UUID, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_create_demo_transfer(UUID, UUID, NUMERIC, TEXT) TO authenticated;
