create table if not exists public.listings (
  id text primary key,
  name text not null,
  category text not null,
  category_label text not null,
  badge text not null default '',
  rating numeric(2,1) not null default 5.0,
  reviews integer not null default 0,
  description text not null default '',
  price numeric(10,2) not null default 0,
  price_label text not null,
  action text not null,
  image text not null default 'assets/juniper-table.svg',
  image_alt text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  customer_email text,
  items jsonb not null,
  subtotal numeric(10,2) not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id bigint generated always as identity primary key,
  listing_id text not null references public.listings(id),
  booking_date date not null,
  booking_time text not null,
  customer_email text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.listings enable row level security;
alter table public.orders enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "Public listings are readable" on public.listings;
create policy "Public listings are readable"
on public.listings for select
to anon, authenticated
using (is_active);

drop policy if exists "Signed-in users can manage listings" on public.listings;
create policy "Signed-in users can manage listings"
on public.listings for all
to authenticated
using (true)
with check (true);

drop policy if exists "Anyone can create orders" on public.orders;
create policy "Anyone can create orders"
on public.orders for insert
to anon, authenticated
with check (true);

drop policy if exists "Anyone can create bookings" on public.bookings;
create policy "Anyone can create bookings"
on public.bookings for insert
to anon, authenticated
with check (true);

drop policy if exists "Signed-in users can read operations" on public.orders;
create policy "Signed-in users can read operations"
on public.orders for select
to authenticated
using (true);

drop policy if exists "Signed-in users can read bookings" on public.bookings;
create policy "Signed-in users can read bookings"
on public.bookings for select
to authenticated
using (true);
