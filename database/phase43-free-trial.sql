-- Free 30-day trial (owner decision, 11 Dec 2026).
-- A subscription may now be plan 'trial'. Re-runnable.
alter table subscriptions drop constraint if exists subscriptions_plan_check;
alter table subscriptions add constraint subscriptions_plan_check
  check (plan in ('monthly', 'annual', 'trial'));
