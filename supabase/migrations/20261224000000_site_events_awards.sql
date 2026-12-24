-- Awards tracking (2026-12-24): allow the `awards` event, written by lib/awards/track.ts and
-- components/awards/AwardsTracker.tsx. Props: { step: 'open' | 'slide' | 'leave' | 'reveal' |
-- 'why' | 'vote' | 'share', ... } (from, n, of, furthest, secs, award, liked).
alter table public.site_events drop constraint site_events_name_check;
alter table public.site_events add constraint site_events_name_check check (name = any (array[
  'search', 'search_none', 'finder_answer', 'finder_conflict', 'finder_results', 'finder_pick',
  'finder_restart', 'not_found', 'vs_pick', 'visit', 'awards'
]::text[]));
