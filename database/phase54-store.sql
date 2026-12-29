-- Phase 54: Onwan's own shop, store.onwan.link (owner, 29 Dec 2026). Additive and re-runnable.
-- Needs phase52 and phase53: every paid item gives the buyer one activation code.
-- Opening prices (owner, 29 Dec 2026): each card 39, delivery 27 an order, renewal 39 a year.
-- The NFC card opens as «غير متوفرة»: the manager puts it on sale when it is ready.
-- The manager changes them in the panel; running this file again never overwrites that.
create table if not exists store_products (
  id text primary key check (id in ('nfc-card','wallet-card')),
  price_sar numeric(10,2) check (price_sar > 0),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into store_products (id, price_sar, is_active) values ('nfc-card', 39, false), ('wallet-card', 39, true) on conflict do nothing;
insert into settings (key, value) values ('store_shipping_price', '27'), ('store_renewal_price', '39') on conflict do nothing;

-- One row per order. The settings key 'store_shipping_price' holds the delivery fee,
-- and 'store_renewal_price' what a shop buyer pays for each year after the first.
create table if not exists store_orders (
  id uuid primary key default gen_random_uuid(),            -- sent to Geidea as merchantReferenceId
  order_number bigint generated always as identity (start with 1001) unique,
  -- Only the buyer's browser and their email hold this key; codes are shown for it alone.
  access_key text not null,
  environment text not null check (environment in ('test','live')),
  status text not null default 'open' check (status in ('open','paid','failed')),
  customer_name text not null,
  phone text not null,
  email text not null,
  city text, district text, address text, note text,
  items jsonb not null,                                      -- [{id,name,quantity,unitPrice}] as sold
  subtotal numeric(10,2) not null check (subtotal > 0),
  shipping numeric(10,2) not null default 0 check (shipping >= 0),
  amount numeric(10,2) not null check (amount > 0),
  currency text not null default 'SAR',
  needs_shipping boolean not null default false,
  shipping_status text not null default 'none' check (shipping_status in ('none','preparing','shipped','delivered')),
  tracking text,
  session_id text,
  geidea_order_id text unique,
  is_test boolean,
  visitor text,                                              -- keyed hash, for the order limit only
  paid_at timestamptz,
  fulfilled_at timestamptz,
  emailed_at timestamptz,
  email_attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists store_orders_created on store_orders (created_at desc);
create index if not exists store_orders_visitor on store_orders (visitor, created_at desc);

alter table activation_codes add column if not exists store_order_id uuid references store_orders(id);
create index if not exists activation_codes_store_order on activation_codes (store_order_id) where store_order_id is not null;

alter table store_products enable row level security;
alter table store_orders enable row level security;

-- store.onwan.link belongs to the site from now on. Stops here if a customer
-- already holds the name, so their page is never taken over silently.
do $$
begin
  if exists (select 1 from usernames where username = 'store')
     or exists (select 1 from username_reservations where username = 'store' and (expires_at is null or expires_at > now())) then
    raise exception 'The name "store" is held by a customer. Move them first.';
  end if;
end $$;
insert into reserved_usernames (username) values ('store') on conflict do nothing;

-- Shop sales appear in the revenue report under their own kind.
alter table payments drop constraint if exists payments_kind_check;
alter table payments add constraint payments_kind_check
  check (kind in ('subscription', 'partner_subscription', 'design', 'nfc', 'domain', 'store'));
