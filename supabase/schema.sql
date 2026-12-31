-- ============================================================================
-- Crafts of Joy — Supabase PostgreSQL Schema
-- Run this entire file in the Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Products (SKUs)
create table if not exists public.products (
  id text primary key,
  name text not null,
  description text not null default '',
  category text not null default 'Handmade',
  price integer not null check (price >= 0),
  artisan_group text not null default 'SHG Women Cooperative',
  low_stock_threshold integer not null default 5,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Inventory per SKU per Mess (tracks total, reserved, available = total - reserved)
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  mess text not null check (mess in ('A Mess', 'C Mess', 'D Mess')),
  total integer not null default 0 check (total >= 0),
  reserved integer not null default 0 check (reserved >= 0),
  updated_at timestamptz not null default now(),
  unique (product_id, mess),
  constraint reserved_lte_total check (reserved <= total)
);

-- 3. Inventory History Log (GitHub-commit style audit trail)
create table if not exists public.inventory_history (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  product_name text not null,
  mess text not null check (mess in ('A Mess', 'C Mess', 'D Mess')),
  changed_by text not null,
  old_value integer not null,
  new_value integer not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

-- 4. Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  buyer_name text not null,
  buyer_email text not null,
  buyer_id text not null,
  buyer_phone text not null,
  mess text not null check (mess in ('A Mess', 'C Mess', 'D Mess')),
  is_self_gift boolean not null default false,
  recipient_name text not null,
  recipient_id text not null,
  recipient_email text not null,
  recipient_hostel text not null,
  recipient_phone text not null,
  items jsonb not null, -- [{ product_id, name, price, quantity }]
  subtotal integer not null check (subtotal >= 0),
  status text not null check (status in ('Pending OTP', 'Placed', 'Delivered', 'Cancelled')) default 'Pending OTP',
  otp_code text not null,
  otp_expires_at timestamptz not null,
  otp_verified_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  email_sent_at timestamptz,
  email_batch_id text,
  soj_enabled boolean not null default false,
  soj_status text not null check (soj_status in ('none', 'pending', 'approved', 'disapproved')) default 'none',
  soj_spotify_track_id text,
  soj_spotify_title text,
  soj_spotify_artist text,
  soj_spotify_album_art text,
  soj_spotify_url text,
  soj_note text,
  soj_photo_path text,
  soj_audio_path text,
  soj_reviewed_by text,
  soj_reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Safe migration for existing deployments (run in Supabase SQL Editor)
alter table public.orders
  add column if not exists soj_enabled boolean not null default false,
  add column if not exists soj_status text not null default 'none',
  add column if not exists soj_spotify_track_id text,
  add column if not exists soj_spotify_title text,
  add column if not exists soj_spotify_artist text,
  add column if not exists soj_spotify_album_art text,
  add column if not exists soj_spotify_url text,
  add column if not exists soj_note text,
  add column if not exists soj_photo_path text,
  add column if not exists soj_audio_path text,
  add column if not exists soj_reviewed_by text,
  add column if not exists soj_reviewed_at timestamptz;

-- Private Supabase Storage bucket for Scan of Joy photos & voice recordings
insert into storage.buckets (id, name, public)
values ('soj-media', 'soj-media', false)
on conflict (id) do nothing;

-- 5. Email Logs (supports end-of-day BCC batch packets)
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  order_code text not null,
  recipient_email text not null,
  subject text not null,
  body text not null,
  status text not null check (status in ('sent', 'failed')),
  error_message text,
  batch_id text,
  recipient_count integer,
  bcc_recipients jsonb,
  mess_label text,
  sent_at timestamptz not null default now()
);

-- 6. App Settings (Open/Close sales toggle + editable email template)
create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.inventory_history enable row level security;
alter table public.orders enable row level security;
alter table public.email_logs enable row level security;
alter table public.settings enable row level security;

-- Public read access for products, inventory, and sales_open setting
create policy "Public read products" on public.products for select using (true);
create policy "Public read inventory" on public.inventory for select using (true);
create policy "Public read settings" on public.settings for select using (true);

-- All writes & admin reads go through Next.js API routes using SUPABASE_SERVICE_ROLE_KEY
-- (which bypasses RLS safely on the server side after validating auth/session).

-- ============================================================================
-- Realtime publication (optional for live updates on Inventory / Orders / OTP)
-- ============================================================================
alter publication supabase_realtime add table public.inventory;
alter publication supabase_realtime add table public.orders;

-- ============================================================================
-- Seed Data
-- ============================================================================
insert into public.products (id, name, description, category, price, artisan_group, low_stock_threshold)
values
  ('SKU-01', 'Hand-Painted Terracotta Diya Set', 'Set of 6 intricately painted clay diyas made by local women artisans.', 'Home Decor', 180, 'Sattari Mahila SHG', 5),
  ('SKU-02', 'Woven Bamboo Gift Basket', 'Eco-friendly handwoven bamboo hamper lined with cotton fabric.', 'Baskets', 320, 'Canacona Bamboo Collective', 5),
  ('SKU-03', 'Embroidered Cotton Tote Bag', 'Durable unbleached cotton tote featuring traditional Goan motifs.', 'Accessories', 250, 'Mapusa Craft Circle', 5),
  ('SKU-04', 'Beeswax Lavender Candle Jar', 'Hand-poured natural beeswax candle scented with calming lavender.', 'Wellness', 220, 'Ponda Women Artisans', 5),
  ('SKU-05', 'Handcrafted Jute Coaster Set', 'Braided jute coasters (set of 4) finished with colorful thread borders.', 'Home Decor', 150, 'Bicholim Self-Help Group', 5),
  ('SKU-06', 'Macrame Keychain & Bookmark Duo', 'Boho cotton macrame keychain paired with a tasselled bookmark.', 'Gifts', 120, 'Vasco Weaver Guild', 5)
on conflict (id) do nothing;

insert into public.inventory (product_id, mess, total, reserved)
values
  ('SKU-01', 'A Mess', 0, 0), ('SKU-01', 'C Mess', 0, 0), ('SKU-01', 'D Mess', 0, 0),
  ('SKU-02', 'A Mess', 0, 0), ('SKU-02', 'C Mess', 0, 0), ('SKU-02', 'D Mess', 0, 0),
  ('SKU-03', 'A Mess', 0, 0), ('SKU-03', 'C Mess', 0, 0), ('SKU-03', 'D Mess', 0, 0),
  ('SKU-04', 'A Mess', 0, 0), ('SKU-04', 'C Mess', 0, 0), ('SKU-04', 'D Mess', 0, 0),
  ('SKU-05', 'A Mess', 0, 0), ('SKU-05', 'C Mess', 0, 0), ('SKU-05', 'D Mess', 0, 0),
  ('SKU-06', 'A Mess', 0, 0), ('SKU-06', 'C Mess', 0, 0), ('SKU-06', 'D Mess', 0, 0)
on conflict (product_id, mess) do nothing;

insert into public.settings (key, value)
values
  ('sales_open', 'true'::jsonb),
  ('email_template', '{"subject":"You have received a Craft of Joy!","body":"You have received a Craft of Joy from someone! Collect it tomorrow from [Stall name].\n\nOrder Reference: [Order code]\nItems: [Items]\n\nNote: This gift was sent anonymously with love through Crafts of Joy."}'::jsonb)
on conflict (key) do nothing;
