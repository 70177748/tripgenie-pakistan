-- TripGenie Pakistan — Production Supabase PostgreSQL Schema & RLS Policies
-- Run this in your Supabase Project -> SQL Editor

create extension if not exists "uuid-ossp";

-- 1. User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  city text default 'Islamabad',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Admins can read all profiles"
  on public.profiles for select
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- 2. Destinations
create table if not exists public.destinations (
  id text primary key,
  name text not null,
  region text not null,
  tagline text not null,
  description text not null,
  hero_image text not null,
  region_bg_image text not null,
  elevation text,
  best_months text,
  avg_daily_pkr integer not null default 20000,
  rating numeric(3,2) default 4.90,
  highlights text[] default '{}',
  lat numeric(9,6),
  lng numeric(9,6),
  created_at timestamptz not null default now()
);

alter table public.destinations enable row level security;
create policy "Public can read destinations" on public.destinations for select using (true);
create policy "Admins can manage destinations" on public.destinations for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 3. Booking Providers (10 categories)
create table if not exists public.booking_providers (
  id text primary key,
  category text not null check (category in (
    'hotel','resort','guest_house','tour_package','tourist_guide',
    'car_rental','transport','adventure','camping','restaurant'
  )),
  destination_id text references public.destinations(id) on delete set null,
  destination_name text not null,
  title text not null,
  provider_name text not null,
  price_pkr integer not null,
  price_unit text not null,
  rating numeric(3,2) default 4.85,
  image text not null,
  highlights text[] default '{}',
  cancellation_policy text not null,
  refund_policy text not null,
  availability_mode text not null default 'reservation_request',
  max_guests integer not null default 4,
  created_at timestamptz not null default now()
);

alter table public.booking_providers enable row level security;
create policy "Public can read providers" on public.booking_providers for select using (true);
create policy "Admins can manage providers" on public.booking_providers for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 4. Reservations
create table if not exists public.reservations (
  id uuid primary key default uuid_generate_v4(),
  booking_ref text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  category text not null,
  provider_id text not null,
  provider_title text not null,
  provider_name text not null,
  destination_name text not null,
  check_in_date date not null,
  check_out_date date,
  guests integer not null default 1,
  nights_or_units integer not null default 1,
  subtotal_pkr integer not null,
  service_fee_pkr integer not null,
  tax_pkr integer not null,
  total_pkr integer not null,
  special_requests text,
  status text not null default 'pending_request' check (
    status in ('pending_request','awaiting_payment','confirmed','cancelled','refunded')
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid','pending_gateway','paid','refunded')
  ),
  payment_gateway text,
  transaction_ref text,
  cancellation_policy text,
  refund_policy text,
  created_at timestamptz not null default now()
);

alter table public.reservations enable row level security;
create policy "Users can view own reservations" on public.reservations for select
  using (auth.uid() = user_id);
create policy "Users can create reservations" on public.reservations for insert
  with check (auth.uid() = user_id or user_id is null);
create policy "Users can cancel own reservations" on public.reservations for update
  using (auth.uid() = user_id);
create policy "Admins can manage all reservations" on public.reservations for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 5. Payments Ledger
create table if not exists public.payments (
  id uuid primary key default uuid_generate_v4(),
  reservation_id uuid references public.reservations(id) on delete cascade,
  booking_ref text not null,
  gateway text not null check (gateway in ('easypaisa','jazzcash','bank_card','pay_at_property')),
  transaction_ref text unique not null,
  amount_pkr integer not null,
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  gateway_metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.payments enable row level security;
create policy "Users can view own payments" on public.payments for select
  using (
    exists (
      select 1 from public.reservations r
      where r.id = payments.reservation_id and r.user_id = auth.uid()
    )
  );
create policy "Admins can view all payments" on public.payments for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 6. Travel Articles & Reviews
create table if not exists public.articles (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  region text not null,
  excerpt text not null,
  image text not null,
  author text not null,
  status text not null default 'published',
  published_at timestamptz not null default now()
);

alter table public.articles enable row level security;
create policy "Public can read published articles" on public.articles for select
  using (status = 'published');
create policy "Admins can manage articles" on public.articles for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  author_name text not null,
  destination_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  status text not null default 'pending' check (status in ('approved','pending')),
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;
create policy "Public can read approved reviews" on public.reviews for select
  using (status = 'approved');
create policy "Admins can manage reviews" on public.reviews for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 7. Email Notifications Log
create table if not exists public.email_notifications (
  id uuid primary key default uuid_generate_v4(),
  recipient_email text not null,
  event_type text not null check (event_type in (
    'account_registration','booking_request','booking_confirmation',
    'payment_confirmation','cancellation_update','trip_reminder'
  )),
  subject text not null,
  status text not null,
  provider_message_id text,
  created_at timestamptz not null default now()
);

alter table public.email_notifications enable row level security;
create policy "Admins can view email logs" on public.email_notifications for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
