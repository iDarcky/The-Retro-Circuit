-- The maker's current product page for a console, shown under "Links" on the console
-- page (owner, 2026-12-07). Optional, https only, same rule as archived_official_url.
alter table public.consoles
  add column if not exists official_url text
  check (official_url is null or official_url ~ '^https://\S+$');

comment on column public.consoles.official_url is
  'Maker''s own product page for this console (https). Shown under Links on the console page.';
