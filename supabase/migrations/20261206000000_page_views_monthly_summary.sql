-- Old page-view log cleared (owner, 2026-12-06). The raw rows (14 Oct to 1 Dec 2026,
-- 9,531 views, tracker removed in #334) are kept as a monthly summary first.
-- The TRUNCATE is run by the owner in the SQL editor (the MCP can't confirm deletes).
CREATE SCHEMA IF NOT EXISTS archive;
REVOKE ALL ON SCHEMA archive FROM anon, authenticated;
CREATE TABLE archive.page_views_monthly AS
SELECT date_trunc('month', created_at)::date AS month,
       split_part(split_part(path, '?', 1), '#', 1) AS path,
       coalesce(referrer_host, '') AS referrer_host,
       coalesce(utm_source, '') AS utm_source,
       coalesce(device, '') AS device,
       count(*)::int AS views
FROM public.page_views
GROUP BY 1,2,3,4,5;
-- TRUNCATE public.page_views;
