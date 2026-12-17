-- Phase 42: signup from the chat asks for no phone or password (owner, 11 Dec 2026).
-- The phone and password are set on the first sign-in, after an email code.
-- password_hash is already nullable; only phone changes. The unique key stays
-- (Postgres allows many NULLs under a unique constraint).
alter table users alter column phone drop not null;
