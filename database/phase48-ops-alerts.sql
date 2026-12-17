-- Failure alerts to the owner, at most one email an hour per kind (owner, 12 Dec 2026).
create table if not exists ops_alerts (
  kind text primary key,
  last_sent_at timestamptz not null default now(),
  count int not null default 0
);
