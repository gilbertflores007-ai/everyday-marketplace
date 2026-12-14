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
drop policy if exists "Anyone can create bookings" on public.bookings;

create index if not exists bookings_slot_lookup
on public.bookings (listing_id, booking_date, booking_time)
where status <> 'cancelled';

drop policy if exists "Signed-in users can read operations" on public.orders;
create policy "Signed-in users can read operations"
on public.orders for select
to authenticated
using (true);

create or replace function public.create_order(p_items jsonb, p_customer_email text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_listing public.listings%rowtype;
  v_quantity integer;
  v_items jsonb := '[]'::jsonb;
  v_subtotal numeric(10,2) := 0;
  v_order_id bigint;
begin
  if p_customer_email is null or pg_catalog.btrim(p_customer_email) = '' then
    raise exception 'An email address is required';
  end if;
  if pg_catalog.jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'The basket must be a list of items';
  end if;
  if pg_catalog.jsonb_array_length(p_items) = 0 then
    raise exception 'The basket is empty';
  end if;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
  loop
    if pg_catalog.jsonb_typeof(v_item -> 'quantity') is distinct from 'number'
      or (v_item ->> 'quantity') !~ '^[1-9][0-9]*$' then
      raise exception 'Each item must have a positive whole-number quantity';
    end if;
    v_quantity := (v_item ->> 'quantity')::integer;
    select * into v_listing
    from public.listings
    where id = v_item ->> 'id'
      and category = 'food'
      and is_active;
    if not found then
      raise exception 'A basket item is no longer available';
    end if;

    v_items := v_items || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'id', v_listing.id,
      'name', v_listing.name,
      'price', v_listing.price,
      'price_label', v_listing.price_label,
      'quantity', v_quantity
    ));
    v_subtotal := v_subtotal + (v_listing.price * v_quantity);
  end loop;

  insert into public.orders (customer_email, items, subtotal)
  values (pg_catalog.lower(pg_catalog.btrim(p_customer_email)), v_items, v_subtotal)
  returning id into v_order_id;
  return v_order_id;
end;
$$;

create or replace function public.create_booking(
  p_listing_id text,
  p_booking_date date,
  p_booking_time text,
  p_customer_email text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking_id bigint;
  v_slot_key text;
  v_manila_now timestamp without time zone;
  v_slot_time time;
begin
  v_manila_now := pg_catalog.timezone('Asia/Manila', pg_catalog.now());
  if p_customer_email is null or pg_catalog.btrim(p_customer_email) = '' then
    raise exception 'An email address is required';
  end if;
  if p_booking_date is null or p_booking_date < v_manila_now::date then
    raise exception 'Choose a future date';
  end if;
  case p_booking_time
    when '10:00 AM' then v_slot_time := time '10:00';
    when '11:30 AM' then v_slot_time := time '11:30';
    when '1:00 PM' then v_slot_time := time '13:00';
    when '2:30 PM' then v_slot_time := time '14:30';
    when '4:00 PM' then v_slot_time := time '16:00';
    when '5:30 PM' then v_slot_time := time '17:30';
    else raise exception 'Choose a valid available time';
  end case;
  if p_booking_date = v_manila_now::date and v_slot_time <= v_manila_now::time then
    raise exception 'Choose a future time';
  end if;
  if not exists (
    select 1 from public.listings
    where id = p_listing_id and is_active
  ) then
    raise exception 'This listing is no longer available';
  end if;

  v_slot_key := p_listing_id || ':' || p_booking_date::text || ':' || p_booking_time;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_slot_key, 0));
  if exists (
    select 1 from public.bookings
    where listing_id = p_listing_id
      and booking_date = p_booking_date
      and booking_time = p_booking_time
      and status <> 'cancelled'
  ) then
    raise exception 'That time slot is no longer available';
  end if;

  insert into public.bookings (listing_id, booking_date, booking_time, customer_email)
  values (
    p_listing_id,
    p_booking_date,
    p_booking_time,
    pg_catalog.lower(pg_catalog.btrim(p_customer_email))
  )
  returning id into v_booking_id;
  return v_booking_id;
end;
$$;

revoke all on function public.create_order(jsonb, text) from public;
revoke all on function public.create_booking(text, date, text, text) from public;
grant execute on function public.create_order(jsonb, text) to anon, authenticated;
grant execute on function public.create_booking(text, date, text, text) to anon, authenticated;

drop policy if exists "Signed-in users can read bookings" on public.bookings;
create policy "Signed-in users can read bookings"
on public.bookings for select
to authenticated
using (true);
