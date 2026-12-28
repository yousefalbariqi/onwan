-- Phase 53: a shop code belongs to the email that entered it (owner, 28 Dec 2026).
-- The buyer proves the email right after the code, so nobody else can use the code
-- and they can come back to their page from any device. Additive and re-runnable.
alter table activation_codes add column if not exists email text;
