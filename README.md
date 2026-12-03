# Credit Card Management System (CCMS)

An academic full-stack **Credit Card Management System (CCMS)** prototype built with **React.js**, **Vite**, and **Supabase (PostgreSQL + Auth + Row Level Security)**.

> **Important Scope Disclaimer:** This is an academic Software Engineering prototype using strictly fictional demonstration data. It does **not** connect to real banking systems, never stores real PAN, CVV, PIN, or OTP credentials, and **Billing & Payment processing is intentionally disabled** in this version.

---

## 1. Project Name
**Credit Card Management System (CCMS)**

## 2. Project Description
CCMS is a web-based platform enabling customers to register, authenticate, apply for demonstration credit cards, inspect masked card details after session verification, track applications, filter demonstration transactions, receive real-time in-app notifications, and update their profile. Administrators have an authorized portal to manage customers, cards, application reviews, card issuance, demonstration transactions, analytical reports, audit logs, and CSV dataset exports.

## 3. Objectives
- Implement a realistic, database-driven credit card management workflow rather than a static UI mockup.
- Enforce strict role-based access control (Customer vs. Administrator) via Supabase Row Level Security (RLS) and `SECURITY DEFINER` PostgreSQL RPC functions.
- Protect sensitive demonstration card information behind session checks and default masking.
- Provide dynamic administrative analytics and sanitized CSV dataset exports.

## 4. Features
### Customer Portal
- Registration, Login, Remember Email, Password Reset & Recovery Flow
- Dynamic Customer Dashboard with Credit Limit Utilization Summary
- My Credit Cards & Session-Gated Card Details (masked by default with Show/Hide verification)
- Card Activation, Blocking, and Reactivation (enforcing admin-block & expiry rules)
- Credit Card Application Submission & Application Status Tracking (`Pending`, `Under Review`, `Approved`, `Rejected`)
- Demonstration Transaction History with search and multi-facet filtering
- In-App Notifications with unread count badge, read marking, and detail modal
- Profile Management & Account Activity Log
- Billing & Payments placeholder clearly marked **Under Development / Coming Soon**

### Administrator Portal
- Dynamic Admin Dashboard (customers, active/blocked cards, applications by status, demo transactions)
- Customer Management (search, inspect associated cards, manage account status)
- Card Management (filter, inspect, update status with audit reason)
- Application Management (review, approve, reject with mandatory reason, issue fictional cards)
- Transaction Management (view all records, record fictional demonstration transactions)
- Reports & Analytics (interactive Recharts visualizations backed by live PostgreSQL data)
- Dataset Management (tabular explorer with sanitized CSV export)
- Immutable Activity Logs & System Notifications Overview

## 5. Technology Stack
- **Frontend:** React.js 19, JavaScript, HTML5, CSS3, React Router, Recharts, Lucide Icons
- **Backend / Database / Auth:** Supabase (PostgreSQL, Supabase Auth, RLS Policies, PL/pgSQL RPCs)
- **Testing:** Vitest, React Testing Library
- **Deployment & VCS:** Vercel, Git, GitHub

## 6. System Architecture
```
src/
├── components/
│   ├── cards/           # DigitalCreditCard UI
│   ├── charts/          # Recharts analytical charts
│   ├── common/          # ErrorBoundary, Modal, StatusBadge, Loading/Empty/Error states
│   ├── dashboard/       # CreditLimitSummary widget
│   └── layout/          # PublicNavbar, PublicFooter, PortalLayout (Sidebar + Topbar)
├── contexts/            # AuthContext (session, profile, unreadCount)
├── pages/
│   ├── public/          # Landing, About, Features, Register, Login, Forgot/Reset Password
│   ├── customer/        # 11 Customer portal pages + Billing Coming Soon placeholder
│   └── admin/           # 9 Admin portal pages
├── routes/              # ProtectedRoute role guard
├── services/            # Modular Supabase API & RPC wrappers
├── styles/              # Responsive banking design system (index.css)
└── utils/               # Validation, formatting, CSV export, permissions, error sanitization
supabase/
├── migrations/          # 001_initial_schema.sql, 002_rls_and_security.sql, 003_rpc_functions.sql
└── seed.sql             # Idempotent fictional demo users & sample dataset
```

## 7. Database Structure
Normalized PostgreSQL schema in `supabase/migrations/001_initial_schema.sql`:
- `profiles`: Linked 1:1 with `auth.users` (`id`, `full_name`, `email`, `phone`, `address`, `role`, `account_status`)
- `card_applications`: Customer applications with auto-generated `application_reference` (`APP-2026-XXXX`)
- `credit_cards`: Fictional card records (`card_reference`, `masked_card_number`, `last_four`, `card_type`, `card_network`, limits, balances, `card_status`)
- `transactions`: Fictional demonstration transactions (`transaction_reference`, `merchant_name`, `amount`, `transaction_type`, `transaction_status`)
- `notifications`: Per-user read/unread alerts
- `activity_logs`: Immutable audit trail of user and admin actions

## 8. Authentication Process
- Managed via **Supabase Auth** (`signUp`, `signInWithPassword`, `resetPasswordForEmail`, `updateUser`, `signOut`).
- Database trigger `handle_new_user()` automatically creates a `profiles` row with `role = 'customer'` (ignoring any client-supplied role).
- `prevent_privileged_profile_updates()` trigger blocks non-admin users from altering `role`, `account_status`, or `email`.
- Card details routes require an active verified session (`getSession()` + `getUser()`) before revealing masked card information.

## 9. Installation Instructions
```bash
cd PrototypeCCMS
npm install
```

## 10. Environment Variables
Copy `.env.example` to `.env`:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
```
> **Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or `.env` files prefixed with `VITE_`.

## 11. Supabase Setup
1. Create a new project at [supabase.com](https://supabase.com).
2. In **Authentication → URL Configuration**, add your local (`http://localhost:5173`) and deployed Vercel URLs to **Redirect URLs** (for password reset links to `/reset-password`).
3. Copy your Project URL and `anon` public key into `.env`.

## 12. Database Migration Instructions
Run the SQL migration files **in order** inside the **Supabase SQL Editor** (or via Supabase CLI `supabase db push`):
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_security.sql`
3. `supabase/migrations/003_rpc_functions.sql`
4. `supabase/migrations/004_grants_and_profile_backfill.sql`
5. `supabase/migrations/005_demo_transfers.sql`

## 13. Seed Data Instructions
Run `supabase/seed.sql` in the **Supabase SQL Editor** to create fictional demonstration users, cards, applications, transactions, notifications, and audit logs.

## 14. Local Development
```bash
npm run dev       # Start Vite dev server
npm test          # Run Vitest unit & routing tests
npm run lint      # Run oxlint checks
npm run build     # Build production bundle in dist/
```

## 15. Deployment (Vercel)
1. Push the `PrototypeCCMS` project to a GitHub repository (ensure `.env` is ignored).
2. Import the repository in **Vercel** (`vercel.json` is pre-configured for SPA routing and security headers).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project **Environment Variables**.
4. Deploy and verify authentication + database connectivity on the live URL.

## 16. Demo Credentials Setup
After running `supabase/seed.sql`, the following fictional accounts are available:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@ccms-demo.edu` | `AdminDemo@2026!` |
| **Customer 1** | `aarav.sharma@ccms-demo.edu` | `DemoUser@2026!` |
| **Customer 2** | `priya.patel@ccms-demo.edu` | `DemoUser@2026!` |
| **Customer 3** | `rohan.verma@ccms-demo.edu` | `DemoUser@2026!` |

## 17. Known Limitations
- **Billing & Payment Processing Disabled:** Monthly bill generation, payment gateway integration, online payment collection, and bank settlement are intentionally omitted in this prototype version and represented by a "Coming Soon" module.
- **No Real Banking Integration:** All card numbers, limits, balances, and transactions are strictly fictional academic demonstration data.
