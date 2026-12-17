-- Phase 46: gift pages (owner, 12 Dec 2026). Re-runnable.
-- An employee prepares a page for someone the marketing targets and sends them
-- a link (/c/<token>). On the link they pick the page's address and give an
-- email (verified by a code); that creates their account and starts the free
-- 30-day trial with the prepared page already published.
create table if not exists gift_pages (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  -- Internal note: who the page is for (never shown to the recipient).
  label text not null,
  page_json jsonb not null,
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  open_count integer not null default 0,
  claimed_at timestamptz,
  user_id uuid references users(id) on delete set null,
  revoked_at timestamptz
);
create index if not exists gift_pages_created_at on gift_pages (created_at desc);
