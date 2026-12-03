-- ============================================================================
-- CCMS (Credit Card Management System) - Migration 001: Initial Schema
-- ============================================================================
-- Academic Prototype Database Schema for Supabase PostgreSQL
-- NOTE: Stores only fictional demonstration card references and masked numbers.
-- NEVER stores real PAN, CVV, PIN, OTP, or actual banking credentials.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Sequences for human-readable unique references
CREATE SEQUENCE IF NOT EXISTS public.application_ref_seq START WITH 1001 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.card_ref_seq START WITH 1001 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.transaction_ref_seq START WITH 1001 INCREMENT BY 1;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  account_status TEXT NOT NULL DEFAULT 'Active' CHECK (account_status IN ('Active', 'Suspended', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(account_status);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 2. CARD APPLICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.card_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_reference TEXT NOT NULL UNIQUE DEFAULT ('APP-2026-' || lpad(nextval('public.application_ref_seq')::text, 4, '0')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  date_of_birth DATE NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL CHECK (char_length(trim(address)) >= 5),
  employment_type TEXT NOT NULL CHECK (employment_type IN ('Salaried', 'Self-Employed', 'Business Owner', 'Freelancer', 'Student', 'Retired')),
  employment_details TEXT NOT NULL CHECK (char_length(trim(employment_details)) >= 2),
  monthly_income NUMERIC(12, 2) NOT NULL CHECK (monthly_income >= 0),
  requested_card_type TEXT NOT NULL CHECK (requested_card_type IN ('Classic', 'Gold', 'Platinum', 'Rewards', 'Business')),
  application_status TEXT NOT NULL DEFAULT 'Pending' CHECK (application_status IN ('Pending', 'Under Review', 'Approved', 'Rejected')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.card_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.card_applications(application_status);
CREATE INDEX IF NOT EXISTS idx_applications_submitted_at ON public.card_applications(submitted_at DESC);

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.card_applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.card_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 3. CREDIT CARDS TABLE (Fictional Demonstration Data Only)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.credit_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  application_id UUID UNIQUE REFERENCES public.card_applications(id) ON DELETE SET NULL,
  card_reference TEXT NOT NULL UNIQUE DEFAULT ('CCMS-CARD-' || nextval('public.card_ref_seq')::text),
  masked_card_number TEXT NOT NULL,
  last_four TEXT NOT NULL CHECK (char_length(last_four) = 4),
  cardholder_name TEXT NOT NULL CHECK (char_length(trim(cardholder_name)) >= 2),
  card_type TEXT NOT NULL CHECK (card_type IN ('Classic', 'Gold', 'Platinum', 'Rewards', 'Business')),
  card_network TEXT NOT NULL CHECK (card_network IN ('Visa', 'Mastercard')),
  expiry_month INTEGER NOT NULL CHECK (expiry_month BETWEEN 1 AND 12),
  expiry_year INTEGER NOT NULL CHECK (expiry_year >= 2026),
  credit_limit NUMERIC(12, 2) NOT NULL CHECK (credit_limit > 0),
  available_credit NUMERIC(12, 2) NOT NULL CHECK (available_credit >= 0 AND available_credit <= credit_limit),
  outstanding_balance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (outstanding_balance >= 0),
  card_status TEXT NOT NULL DEFAULT 'Active' CHECK (card_status IN ('Active', 'Blocked', 'Pending Activation', 'Expired')),
  blocked_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  status_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_cards_user_id ON public.credit_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_cards_status ON public.credit_cards(card_status);
CREATE INDEX IF NOT EXISTS idx_credit_cards_reference ON public.credit_cards(card_reference);

DROP TRIGGER IF EXISTS trg_credit_cards_updated_at ON public.credit_cards;
CREATE TRIGGER trg_credit_cards_updated_at
  BEFORE UPDATE ON public.credit_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 4. TRANSACTIONS TABLE (Fictional Demonstration Data Only)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_reference TEXT NOT NULL UNIQUE DEFAULT ('TXN-2026-' || lpad(nextval('public.transaction_ref_seq')::text, 4, '0')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.credit_cards(id) ON DELETE CASCADE,
  merchant_name TEXT NOT NULL CHECK (char_length(trim(merchant_name)) >= 2),
  merchant_category TEXT NOT NULL DEFAULT 'General',
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('Purchase', 'Refund', 'Adjustment')),
  transaction_status TEXT NOT NULL CHECK (transaction_status IN ('Successful', 'Pending', 'Failed')),
  description TEXT NOT NULL DEFAULT '',
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_card_id ON public.transactions(card_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions(transaction_status);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(transaction_type);

-- ============================================================================
-- 5. NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'info' CHECK (
    notification_type IN ('info', 'success', 'warning', 'error', 'application', 'card', 'transaction', 'security')
  ),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  related_entity_type TEXT,
  related_entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- ============================================================================
-- 6. ACTIVITY LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_performed_by ON public.activity_logs(performed_by);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
