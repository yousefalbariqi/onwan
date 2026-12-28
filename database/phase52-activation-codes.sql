-- Phase 52: activation codes sold in the Salla shop (owner, 28 Dec 2026). Re-runnable.
-- A buyer enters the code on code.onwan.link, builds the page in the chat, and
-- the page goes live for a year with no payment step. Each code works once.
-- The dates below are the code's history; later states get their own column.
create table if not exists activation_codes (
  id uuid primary key default gen_random_uuid(),
  code varchar(20) not null unique,
  batch text not null,
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  -- First time the buyer entered it on the welcome screen.
  entered_at timestamptz,
  -- The page went live with it.
  used_at timestamptz,
  user_id uuid references users(id) on delete set null,
  revoked_at timestamptz
);
create index if not exists activation_codes_created_at on activation_codes (created_at desc);
alter table activation_codes enable row level security;

-- code.onwan.link belongs to the site from now on. Stops here if a customer
-- already holds the name, so their page is never taken over silently.
do $$
begin
  if exists (select 1 from usernames where username = 'code')
     or exists (select 1 from username_reservations where username = 'code' and (expires_at is null or expires_at > now())) then
    raise exception 'The name "code" is held by a customer. Move them first.';
  end if;
end $$;
insert into reserved_usernames (username) values ('code') on conflict do nothing;
