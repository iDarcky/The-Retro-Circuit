-- Applied live 2026-12-15 (backup: backup.consoles_20261215_notsold).
-- Owner's marks for consoles a shop doesn't sell, so /admin/report stops listing them as missing.
alter table public.consoles
  add column if not exists not_on_amazon boolean not null default false,
  add column if not exists not_on_aliexpress boolean not null default false;
