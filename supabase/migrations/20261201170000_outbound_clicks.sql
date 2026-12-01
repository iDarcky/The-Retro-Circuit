-- First-party counter for clicks that leave the site (buy buttons above all).
--
-- Buy-button clicks were sent to Vercel Analytics as custom events, but the Hobby plan
-- does not record custom events, so there was no record of a single click. This table
-- answers "which pages and buttons send people to shops?" and can be queried directly.
--
-- Same model as page_views: cookieless and anonymous (no IP, no visitor id), the
-- browser inserts with the anon key, anon can never read. CHECKs cap row contents.
--
-- Additive only. Nothing existing is touched.

CREATE TABLE public.outbound_clicks (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  timestamptz NOT NULL DEFAULT now(),
  -- Page the click happened on, e.g. /consoles/retroid-pocket-6
  from_path   text NOT NULL CHECK (char_length(from_path) BETWEEN 1 AND 300 AND left(from_path, 1) = '/'),
  -- Shop the visitor went to, e.g. aliexpress.com. Path only, query string dropped,
  -- so affiliate parameters are never stored.
  to_host     text NOT NULL CHECK (char_length(to_host) BETWEEN 1 AND 200),
  to_path     text CHECK (char_length(to_path) <= 300),
  -- true when the link is a shop link (rel="sponsored" or a known shop host).
  is_shop     boolean NOT NULL DEFAULT false,
  -- Which button: console_detail, finder_winner, arena_a, console_links… (data-placement)
  placement   text CHECK (char_length(placement) <= 50),
  device      text CHECK (device IN ('mobile', 'tablet', 'desktop'))
);

CREATE INDEX outbound_clicks_created_at_idx ON public.outbound_clicks (created_at);

ALTER TABLE public.outbound_clicks ENABLE ROW LEVEL SECURITY;

CREATE POLICY outbound_clicks_insert_public
  ON public.outbound_clicks
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

GRANT INSERT ON public.outbound_clicks TO anon, authenticated;
REVOKE SELECT, UPDATE, DELETE ON public.outbound_clicks FROM anon, authenticated;
