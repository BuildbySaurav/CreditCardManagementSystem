-- ============================================================================
-- CCMS - Migration 004: Schema/Table/Sequence GRANTs & Profile Backfill
-- ============================================================================
-- Fixes PostgreSQL 42501 ("permission denied for table profiles") for
-- authenticated sessions. RLS policies still enforce strict row-level isolation.
-- ============================================================================

-- 1. Revoke table access from anonymous visitors
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.card_applications FROM anon;
REVOKE ALL ON public.credit_cards FROM anon;
REVOKE ALL ON public.transactions FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.activity_logs FROM anon;

-- 2. Grant schema, sequence, and least-privilege table permissions to authenticated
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

-- 3. Backfill missing profiles for any auth.users registered before triggers ran
INSERT INTO public.profiles (id, full_name, email, phone, role, account_status)
SELECT
  u.id,
  COALESCE(
    NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''),
    split_part(COALESCE(u.email, 'Customer'), '@', 1)
  ),
  COALESCE(u.email, ''),
  COALESCE(trim(u.raw_user_meta_data->>'phone'), ''),
  'customer',
  'Active'
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
ON CONFLICT (id) DO NOTHING;

-- 4. Safe self-healing RPC if an authenticated user ever lacks a profile row
CREATE OR REPLACE FUNCTION public.ensure_own_profile()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user auth.users;
  v_profile public.profiles;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid();
  IF FOUND THEN
    RETURN v_profile;
  END IF;

  SELECT * INTO v_user FROM auth.users WHERE id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Authenticated user record not found.';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, phone, role, account_status)
  VALUES (
    v_user.id,
    COALESCE(
      NULLIF(trim(v_user.raw_user_meta_data->>'full_name'), ''),
      split_part(COALESCE(v_user.email, 'Customer'), '@', 1)
    ),
    COALESCE(v_user.email, ''),
    COALESCE(trim(v_user.raw_user_meta_data->>'phone'), ''),
    'customer',
    'Active'
  )
  ON CONFLICT (id) DO UPDATE SET updated_at = NOW()
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_own_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_own_profile() TO authenticated;
