-- Optional link to a saved copy (Wayback Machine) of the maker's own page for a console,
-- so the official page survives after the brand takes it down. Filled by hand in the admin;
-- the console page shows a small "Official page, archived" link only when it is set.
alter table public.consoles
  add column if not exists archived_official_url text
  check (archived_official_url is null or archived_official_url ~ '^https://\S+$');

comment on column public.consoles.archived_official_url is
  'Saved copy (e.g. web.archive.org) of the official product page. Optional, filled by hand.';
