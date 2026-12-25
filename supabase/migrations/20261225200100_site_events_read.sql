-- Article reading (2026-12-25): allow the `read` event, written by components/analytics/ReadingTracker.tsx
-- on /news/[slug] and /best/[slug]. Props: { step: 'open' | 'leave', v, depth, secs, next }.
-- Apply before the code that sends it goes live.
alter table public.site_events drop constraint site_events_name_check;
alter table public.site_events add constraint site_events_name_check check (name = any (array[
  'search', 'search_none', 'finder_answer', 'finder_conflict', 'finder_results', 'finder_pick',
  'finder_restart', 'not_found', 'vs_pick', 'visit', 'awards', 'read'
]::text[]));
