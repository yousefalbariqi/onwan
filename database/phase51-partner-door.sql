-- The shop's front door (owner, 23 Dec 2026): the administration fills it
-- once from the panel (organisation name, display name, logo, colour,
-- welcome line) and test11.onwan.link reads it from here.
-- One JSON column so later fields need no new migration.
-- Re-runnable; changes no existing data. Safe before or after deploying the
-- code: until it runs, the door simply shows the shop name as today.

alter table partners add column if not exists door_json jsonb;
