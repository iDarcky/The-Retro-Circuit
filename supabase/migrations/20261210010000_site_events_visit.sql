-- Fixes batch 1 (2026-12-10): allow the `visit` event (new vs returning, no id).
-- Written by components/analytics/ReturnVisitCounter.tsx. Props: { returning: boolean, days: number | null }.
alter table public.site_events drop constraint site_events_name_check;
alter table public.site_events add constraint site_events_name_check check (name = any (array[
  'search', 'search_none', 'finder_answer', 'finder_conflict', 'finder_results', 'finder_pick',
  'finder_restart', 'not_found', 'vs_pick', 'visit'
]::text[]));
