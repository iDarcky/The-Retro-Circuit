-- Site events: what visitors type, pick and can't find (owner, 2026-12-06).
-- One small insert-only table instead of one table per feature.
-- Privacy-light: no cookies, no IP, no account. `tab` is a random id that lives only
-- in the browser tab (sessionStorage) so one Finder run or one search can be tied together.

CREATE TABLE backup.outbound_clicks_20261206 AS SELECT * FROM public.outbound_clicks;

CREATE TABLE public.site_events (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  timestamptz NOT NULL DEFAULT now(),
  name        text NOT NULL CHECK (name IN (
                'search', 'search_none',
                'finder_answer', 'finder_conflict', 'finder_results', 'finder_pick', 'finder_restart',
                'not_found', 'vs_pick')),
  path        text NOT NULL CHECK (char_length(path) BETWEEN 1 AND 300 AND left(path, 1) = '/'),
  props       jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(props) <= 1000),
  tab         text CHECK (char_length(tab) <= 16),
  device      text CHECK (device IN ('mobile', 'tablet', 'desktop'))
);

CREATE INDEX site_events_created_at_idx ON public.site_events (created_at);
CREATE INDEX site_events_name_created_idx ON public.site_events (name, created_at);

ALTER TABLE public.site_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_events_insert_public ON public.site_events
  FOR INSERT TO anon, authenticated WITH CHECK (true);
GRANT INSERT ON public.site_events TO anon, authenticated;
REVOKE SELECT, UPDATE, DELETE ON public.site_events FROM anon, authenticated;

-- Buy clicks: the launch price shown on the button's page and the last site tool used
-- in this tab before the click (finder / search / vs), so we can see which tool sells.
ALTER TABLE public.outbound_clicks
  ADD COLUMN price_usd numeric CHECK (price_usd >= 0 AND price_usd < 100000),
  ADD COLUMN via text CHECK (via IN ('finder', 'search', 'vs'));
