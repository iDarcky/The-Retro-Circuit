-- Which device the buy button was for, so the admin hub can count clicks per console
-- even when the link is an Amazon search (whose query string is never stored).
-- Additive. Backup of the table taken first in backup.outbound_clicks_20261202.
CREATE TABLE backup.outbound_clicks_20261202 AS SELECT * FROM public.outbound_clicks;
ALTER TABLE public.outbound_clicks
  ADD COLUMN product text CHECK (char_length(product) <= 120);
