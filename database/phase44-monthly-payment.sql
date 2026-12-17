-- Monthly plan paid online (owner decision, 11 Dec 2026). Re-runnable.
alter table geidea_orders add column if not exists plan text not null default 'annual';
alter table geidea_orders drop constraint if exists geidea_orders_plan_check;
alter table geidea_orders add constraint geidea_orders_plan_check check (plan in ('monthly','annual'));
