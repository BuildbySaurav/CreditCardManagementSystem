-- ============================================================================
-- CCMS - Fictional Demonstration Seed Data
-- ============================================================================
-- Academic Prototype Only: All identities, card numbers, and transactions are
-- completely fictional. Never contains real PAN, CVV, PIN, or OTP values.
--
-- Demo Accounts Created:
--   Admin:     admin@ccms-demo.edu       / AdminDemo@2026!
--   Customer1: aarav.sharma@ccms-demo.edu / DemoUser@2026!
--   Customer2: priya.patel@ccms-demo.edu  / DemoUser@2026!
--   Customer3: rohan.verma@ccms-demo.edu  / DemoUser@2026!
-- ============================================================================

DO $$
DECLARE
  v_admin_id UUID := '11111111-1111-4111-8111-111111111101';
  v_cust1_id UUID := '22222222-2222-4222-8222-222222222201';
  v_cust2_id UUID := '22222222-2222-4222-8222-222222222202';
  v_cust3_id UUID := '22222222-2222-4222-8222-222222222203';

  v_app1_id UUID := '33333333-3333-4333-8333-333333333301';
  v_app2_id UUID := '33333333-3333-4333-8333-333333333302';
  v_app3_id UUID := '33333333-3333-4333-8333-333333333303';
  v_app4_id UUID := '33333333-3333-4333-8333-333333333304';
  v_app5_id UUID := '33333333-3333-4333-8333-333333333305';

  v_card1_id UUID := '44444444-4444-4444-8444-444444444401';
  v_card2_id UUID := '44444444-4444-4444-8444-444444444402';
  v_card3_id UUID := '44444444-4444-4444-8444-444444444403';
  v_card4_id UUID := '44444444-4444-4444-8444-444444444404';
  v_card5_id UUID := '44444444-4444-4444-8444-444444444405';
BEGIN
  -- 1. Insert Demo Auth Users (trigger creates profiles automatically)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES
    (
      v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'admin@ccms-demo.edu', crypt('AdminDemo@2026!', gen_salt('bf')), NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Vikram Mehta","phone":"+91 98000 10001"}',
      NOW() - INTERVAL '60 days', NOW(), '', '', '', ''
    ),
    (
      v_cust1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'aarav.sharma@ccms-demo.edu', crypt('DemoUser@2026!', gen_salt('bf')), NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Aarav Sharma","phone":"+91 98111 20001"}',
      NOW() - INTERVAL '45 days', NOW(), '', '', '', ''
    ),
    (
      v_cust2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'priya.patel@ccms-demo.edu', crypt('DemoUser@2026!', gen_salt('bf')), NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Priya Patel","phone":"+91 98222 30002"}',
      NOW() - INTERVAL '30 days', NOW(), '', '', '', ''
    ),
    (
      v_cust3_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'rohan.verma@ccms-demo.edu', crypt('DemoUser@2026!', gen_salt('bf')), NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Rohan Verma","phone":"+91 98333 40003"}',
      NOW() - INTERVAL '15 days', NOW(), '', '', '', ''
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) VALUES
    (v_admin_id, v_admin_id, 'admin@ccms-demo.edu', jsonb_build_object('sub', v_admin_id::text, 'email', 'admin@ccms-demo.edu'), 'email', NOW(), NOW(), NOW()),
    (v_cust1_id, v_cust1_id, 'aarav.sharma@ccms-demo.edu', jsonb_build_object('sub', v_cust1_id::text, 'email', 'aarav.sharma@ccms-demo.edu'), 'email', NOW(), NOW(), NOW()),
    (v_cust2_id, v_cust2_id, 'priya.patel@ccms-demo.edu', jsonb_build_object('sub', v_cust2_id::text, 'email', 'priya.patel@ccms-demo.edu'), 'email', NOW(), NOW(), NOW()),
    (v_cust3_id, v_cust3_id, 'rohan.verma@ccms-demo.edu', jsonb_build_object('sub', v_cust3_id::text, 'email', 'rohan.verma@ccms-demo.edu'), 'email', NOW(), NOW(), NOW())
  ON CONFLICT DO NOTHING;

  -- Promote Admin & enrich fictional profile addresses
  UPDATE public.profiles
  SET role = 'admin', address = 'CCMS Operations HQ, Sector V, Salt Lake, Kolkata 700091'
  WHERE id = v_admin_id;

  UPDATE public.profiles
  SET address = '42 Parkview Residency, Salt Lake Sector II, Kolkata 700091'
  WHERE id = v_cust1_id;

  UPDATE public.profiles
  SET address = '18B Emerald Heights, Satellite Road, Ahmedabad 380015'
  WHERE id = v_cust2_id;

  UPDATE public.profiles
  SET address = '704 Horizon Towers, Indiranagar, Bengaluru 560038'
  WHERE id = v_cust3_id;

  -- 2. Fictional Card Applications (All statuses represented)
  INSERT INTO public.card_applications (
    id, application_reference, user_id, full_name, date_of_birth, email, phone, address,
    employment_type, employment_details, monthly_income, requested_card_type,
    application_status, rejection_reason, reviewed_by, submitted_at, reviewed_at
  ) VALUES
    (
      v_app1_id, 'APP-2026-0901', v_cust1_id, 'Aarav Sharma', '1997-04-14',
      'aarav.sharma@ccms-demo.edu', '+91 98111 20001',
      '42 Parkview Residency, Salt Lake Sector II, Kolkata 700091',
      'Salaried', 'Senior Software Analyst at Northstar Tech Systems', 9500.00, 'Platinum',
      'Approved', NULL, v_admin_id, NOW() - INTERVAL '40 days', NOW() - INTERVAL '38 days'
    ),
    (
      v_app2_id, 'APP-2026-0902', v_cust1_id, 'Aarav Sharma', '1997-04-14',
      'aarav.sharma@ccms-demo.edu', '+91 98111 20001',
      '42 Parkview Residency, Salt Lake Sector II, Kolkata 700091',
      'Salaried', 'Senior Software Analyst at Northstar Tech Systems', 9500.00, 'Business',
      'Pending', NULL, NULL, NOW() - INTERVAL '2 days', NULL
    ),
    (
      v_app3_id, 'APP-2026-0903', v_cust2_id, 'Priya Patel', '1995-09-22',
      'priya.patel@ccms-demo.edu', '+91 98222 30002',
      '18B Emerald Heights, Satellite Road, Ahmedabad 380015',
      'Business Owner', 'Founder at Meridian Design Studio', 12000.00, 'Gold',
      'Approved', NULL, v_admin_id, NOW() - INTERVAL '25 days', NOW() - INTERVAL '24 days'
    ),
    (
      v_app4_id, 'APP-2026-0904', v_cust2_id, 'Priya Patel', '1995-09-22',
      'priya.patel@ccms-demo.edu', '+91 98222 30002',
      '18B Emerald Heights, Satellite Road, Ahmedabad 380015',
      'Business Owner', 'Founder at Meridian Design Studio', 12000.00, 'Rewards',
      'Under Review', NULL, v_admin_id, NOW() - INTERVAL '4 days', NOW() - INTERVAL '1 day'
    ),
    (
      v_app5_id, 'APP-2026-0905', v_cust3_id, 'Rohan Verma', '2001-11-05',
      'rohan.verma@ccms-demo.edu', '+91 98333 40003',
      '704 Horizon Towers, Indiranagar, Bengaluru 560038',
      'Student', 'M.Tech Computer Science Candidate', 1100.00, 'Platinum',
      'Rejected', 'Requested Platinum tier requires higher verified monthly income threshold. Eligible for Classic tier.',
      v_admin_id, NOW() - INTERVAL '12 days', NOW() - INTERVAL '10 days'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 3. Fictional Credit Cards (All statuses: Active, Blocked, Pending Activation, Expired)
  INSERT INTO public.credit_cards (
    id, user_id, application_id, card_reference, masked_card_number, last_four,
    cardholder_name, card_type, card_network, expiry_month, expiry_year,
    credit_limit, available_credit, outstanding_balance, card_status, blocked_by_admin, status_reason, created_at
  ) VALUES
    (
      v_card1_id, v_cust1_id, v_app1_id, 'CCMS-CARD-0901', '4532 •••• •••• 8491', '8491',
      'AARAV SHARMA', 'Platinum', 'Visa', 8, 2029,
      15000.00, 11420.50, 3579.50, 'Active', FALSE, 'Active primary demonstration card', NOW() - INTERVAL '38 days'
    ),
    (
      v_card2_id, v_cust1_id, NULL, 'CCMS-CARD-0902', '5412 •••• •••• 3074', '3074',
      'AARAV SHARMA', 'Rewards', 'Mastercard', 11, 2028,
      6000.00, 5650.00, 350.00, 'Pending Activation', FALSE, 'Awaiting cardholder activation', NOW() - INTERVAL '5 days'
    ),
    (
      v_card3_id, v_cust2_id, v_app3_id, 'CCMS-CARD-0903', '4532 •••• •••• 6129', '6129',
      'PRIYA PATEL', 'Gold', 'Visa', 5, 2029,
      10000.00, 7850.00, 2150.00, 'Active', FALSE, 'Active demonstration card', NOW() - INTERVAL '24 days'
    ),
    (
      v_card4_id, v_cust2_id, NULL, 'CCMS-CARD-0904', '5412 •••• •••• 9912', '9912',
      'PRIYA PATEL', 'Classic', 'Mastercard', 3, 2027,
      4000.00, 3800.00, 200.00, 'Blocked', FALSE, 'Temporarily blocked by cardholder', NOW() - INTERVAL '18 days'
    ),
    (
      v_card5_id, v_cust3_id, NULL, 'CCMS-CARD-0905', '4532 •••• •••• 1185', '1185',
      'ROHAN VERMA', 'Classic', 'Visa', 1, 2026,
      2500.00, 2500.00, 0.00, 'Expired', FALSE, 'Demonstration card validity period elapsed', NOW() - INTERVAL '90 days'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 4. Fictional Demonstration Transactions (Multiple months, types & statuses)
  INSERT INTO public.transactions (
    transaction_reference, user_id, card_id, merchant_name, merchant_category,
    amount, transaction_type, transaction_status, description, transaction_date
  ) VALUES
    ('TXN-2026-0801', v_cust1_id, v_card1_id, 'CloudNova Hosting', 'Technology', 249.00, 'Purchase', 'Successful', 'Annual developer cloud workspace plan', NOW() - INTERVAL '35 days'),
    ('TXN-2026-0802', v_cust1_id, v_card1_id, 'Metro Rail Transit', 'Travel', 45.50, 'Purchase', 'Successful', 'Monthly smart commuter pass reload', NOW() - INTERVAL '29 days'),
    ('TXN-2026-0803', v_cust1_id, v_card1_id, 'Avenue Books & Tech', 'Retail', 189.00, 'Purchase', 'Successful', 'Software engineering reference textbooks', NOW() - INTERVAL '22 days'),
    ('TXN-2026-0804', v_cust1_id, v_card1_id, 'Avenue Books & Tech', 'Retail', 49.00, 'Refund', 'Successful', 'Returned duplicate order item', NOW() - INTERVAL '20 days'),
    ('TXN-2026-0805', v_cust1_id, v_card1_id, 'Skyline Airways', 'Travel', 1420.00, 'Purchase', 'Successful', 'Round-trip domestic conference flight', NOW() - INTERVAL '14 days'),
    ('TXN-2026-0806', v_cust1_id, v_card1_id, 'BlueBean Coffee Roasters', 'Dining', 18.75, 'Purchase', 'Pending', 'Pending authorization hold', NOW() - INTERVAL '3 days'),
    ('TXN-2026-0807', v_cust1_id, v_card1_id, 'Vertex Electronics', 'Electronics', 1725.00, 'Purchase', 'Successful', 'Workstation monitor upgrade', NOW() - INTERVAL '1 day'),
    ('TXN-2026-0808', v_cust1_id, v_card2_id, 'Horizon Apparel', 'Retail', 350.00, 'Adjustment', 'Successful', 'Promotional welcome balance adjustment', NOW() - INTERVAL '4 days'),
    ('TXN-2026-0809', v_cust2_id, v_card3_id, 'PixelCraft Software', 'Technology', 540.00, 'Purchase', 'Successful', 'Annual design suite subscription', NOW() - INTERVAL '21 days'),
    ('TXN-2026-0810', v_cust2_id, v_card3_id, 'GreenGrocer Market', 'Groceries', 165.40, 'Purchase', 'Successful', 'Weekly organic groceries', NOW() - INTERVAL '12 days'),
    ('TXN-2026-0811', v_cust2_id, v_card3_id, 'Summit Fitness Club', 'Health', 120.00, 'Purchase', 'Failed', 'Declined due to temporary merchant timeout', NOW() - INTERVAL '6 days'),
    ('TXN-2026-0812', v_cust2_id, v_card3_id, 'Grand Harbor Hotel', 'Travel', 1444.60, 'Purchase', 'Successful', 'Client design summit accommodation', NOW() - INTERVAL '2 days'),
    ('TXN-2026-0813', v_cust2_id, v_card4_id, 'City Pharmacy Plus', 'Health', 200.00, 'Purchase', 'Successful', 'Medical supplies purchase before card block', NOW() - INTERVAL '15 days')
  ON CONFLICT (transaction_reference) DO NOTHING;

  -- 5. Seed Sample Notifications
  INSERT INTO public.notifications (user_id, title, message, notification_type, is_read, created_at)
  VALUES
    (v_cust1_id, 'Platinum Card Issued', 'Your Visa Platinum demonstration card (4532 •••• •••• 8491) has been issued.', 'card', TRUE, NOW() - INTERVAL '38 days'),
    (v_cust1_id, 'New Card Ready for Activation', 'Your Mastercard Rewards card (5412 •••• •••• 3074) is Pending Activation. Visit My Credit Cards to activate.', 'info', FALSE, NOW() - INTERVAL '5 days'),
    (v_cust1_id, 'Demonstration Purchase Recorded', 'Purchase of $1,725.00 at Vertex Electronics was recorded on card 4532 •••• •••• 8491.', 'transaction', FALSE, NOW() - INTERVAL '1 day'),
    (v_cust2_id, 'Application Under Review', 'Your Rewards card application (APP-2026-0904) is currently Under Review by our team.', 'application', FALSE, NOW() - INTERVAL '1 day'),
    (v_cust3_id, 'Application Update', 'Your Platinum card application (APP-2026-0905) was rejected. Please review the reason in Application History.', 'error', FALSE, NOW() - INTERVAL '10 days')
  ON CONFLICT DO NOTHING;

  -- 6. Seed Sample Activity Logs
  INSERT INTO public.activity_logs (user_id, performed_by, action, entity_type, entity_id, description, created_at)
  VALUES
    (v_cust1_id, v_admin_id, 'APPLICATION_APPROVED', 'card_application', v_app1_id, 'Admin approved Platinum card application APP-2026-0901.', NOW() - INTERVAL '38 days'),
    (v_cust1_id, v_admin_id, 'CARD_ISSUED', 'credit_card', v_card1_id, 'Issued fictional Visa Platinum card CCMS-CARD-0901.', NOW() - INTERVAL '38 days'),
    (v_cust2_id, v_cust2_id, 'CARD_BLOCKED', 'credit_card', v_card4_id, 'Cardholder temporarily blocked card CCMS-CARD-0904.', NOW() - INTERVAL '10 days'),
    (v_cust3_id, v_admin_id, 'APPLICATION_REJECTED', 'card_application', v_app5_id, 'Admin rejected application APP-2026-0905 due to income threshold.', NOW() - INTERVAL '10 days')
  ON CONFLICT DO NOTHING;
END $$;
