-- «خادمك الذكي» في المحرر (owner, 13 Dec 2026).
-- 1) How many tokens each customer used this month; the cap lives in the
--    AI_EDITOR_MONTHLY_TOKENS setting so the owner can raise or lower it.
create table if not exists ai_editor_usage (
  user_id uuid not null references users(id) on delete cascade,
  month date not null default date_trunc('month', now())::date,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  primary key (user_id, month)
);

-- 2) What the assistant learned about the customer (their kind of work, taste,
--    what they turned down) so it suggests the right thing next time.
create table if not exists ai_editor_memory (
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  note text not null check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists ai_editor_memory_user on ai_editor_memory (user_id, created_at desc);
