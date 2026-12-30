# Crafts of Joy — Gifting & Inventory Website

A Next.js (App Router) website built from the *Crafts of Joy: Website Plan* PDF, ready to deploy directly to **Vercel**.

## What's Included

- **Vercel Configuration (`vercel.json`)**
  - Configured for Next.js in the Mumbai region (`bom1`) for low latency in India
  - Security headers & `no-store` cache headers on `/api/*`
  - Vercel Cron job (`/api/cron/expire-otps` every 5 minutes) to release reserved stock from expired 10-minute OTPs
- **Buyer Side (7-step flow)**
  1. Landing page (`/`) — SHG women showcase, making-of video slot, 8-day schedule, and login restricted to `@goa.bits-pilani.ac.in`
  2. Buyer details (`/order`) — Name, Student ID (validated against logged-in email), phone, mess/stall selector
  3. Product selection — Live available stock per stall (`total - reserved`), out-of-stock greyed out & labelled, live subtotal
  4. Recipient details — `"Gift to myself (collect now at stall)"` skip toggle, validated recipient ID (auto-derives email), 23 hostels (`AH1`–`AH10`, `CH1`–`CH7`, `DH1`–`DH6`), phone
  5. Review order
  6. OTP verification — Per-order 6-digit OTP with 10-minute expiry
  7. Thank-you page — Custom printable receipt (`Print Receipt`)
- **Admin Side (4 pages, single shared login)**
  1. `/admin/inventory` — SKUs × A/C/D Mess table (`total`, `reserved`, `available`), aggregate totals, low-stock/out-of-stock alerts, confirmation modal, GitHub-commit style history log
  2. `/admin/orders` — Sender, recipient, hostel, items, date/time, stall, green/red **Delivered** toggle (finalizes stock deduction), Cancel button, stored printable receipts, live Google Sheet sync
  3. `/admin/otp` — Live auto-refreshing view of active 6-digit stall OTPs with countdown timers
  4. `/admin/email` — Sent/failed email log, Resend button, editable anonymous email template
  - Plus an **Open / Close Sales** toggle switch in the admin top bar.

## ID & Email Validation Rules

`lib/id-validator.ts` enforces the exact rules from the PDF:
- `2025B7PS1103G` → `f20251103@goa.bits-pilani.ac.in`
- `2025PHXP0440G` → `p20250440@goa.bits-pilani.ac.in`
- `2025H1030131G` → `h20250131@goa.bits-pilani.ac.in`
- Prefix: `H` → `h`, `P`/`PHXP` → `p`, everything else → `f`. Domain is always `@goa.bits-pilani.ac.in`.

## Demo Mode (Works Immediately Without Env Vars)

If Supabase/Gmail SMTP/Google Sheets env vars are not set, the app runs automatically in **Demo Mode** with seeded sample products, stock, simulated `@goa.bits-pilani.ac.in` login, and in-memory orders/emails.
- Default admin login in Demo Mode: `admin` / `coj2026admin`

## Deploy to Vercel (Step-by-Step)

1. Push this folder to a **GitHub** repository.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the repo.
   - Vercel will automatically detect **Next.js** and apply `vercel.json`.
3. Add **Environment Variables** (copy from `.env.example`):
   - **Supabase**: Create a project, run `supabase/schema.sql` in the SQL Editor, enable Google OAuth in Authentication → Providers (restrict hosted domain to `goa.bits-pilani.ac.in`), and set:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
   - **Admin login**:
     - `ADMIN_USERNAME`
     - `ADMIN_PASSWORD`
     - `ADMIN_SESSION_SECRET` (any long random string)
   - **Gmail SMTP (Email via Nodemailer)**: Enable 2-Step Verification on your Google account, create an App Password, then set:
     - `GMAIL_USER` (e.g. `keshav.himself@gmail.com`)
     - `GMAIL_APP_PASSWORD` (the 16-character App Password)
   - **Google Sheets (Live Orders Sheet)**: Create a Google Cloud service account with Sheets API enabled, share your sheet (tab name: `Orders`) with the service account email as Editor, and set:
     - `GOOGLE_SHEET_ID`
     - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
     - `GOOGLE_PRIVATE_KEY`
     - In Google Sheets, add conditional formatting on rows `A2:K`: custom formula `=$K2="Delivered"` → green background.
   - **Cron Secret**:
     - `CRON_SECRET` (random string to protect `/api/cron/expire-otps`)
4. Click **Deploy**.
5. **Local Development**:
   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```
