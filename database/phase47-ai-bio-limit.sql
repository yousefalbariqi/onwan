-- «مساعدك الذكي»: 10 requests a day per device (owner, 12 Dec 2026).
-- The chat works before signup, so the device is identified by its network address.
create table if not exists ai_bio_uses (
  ip text not null,
  day date not null default current_date,
  count int not null default 0,
  primary key (ip, day)
);
