-- Functionality pass, 6 Dec 2026. Additive. Apply BEFORE deploying the matching code.
begin;
-- Note 62: a second paid order for an already active account is held for a refund.
alter table geidea_orders drop constraint if exists geidea_orders_status_check;
alter table geidea_orders add constraint geidea_orders_status_check
  check (status in ('open','paid','published','publication_failed','failed','needs_refund'));
-- Note 67: the owner's chosen Wallet card design, used for visitors' cards too,
-- and counted as «used» media so the hourly cleanup keeps its images.
alter table pages add column if not exists wallet_artwork_json jsonb;
commit;
