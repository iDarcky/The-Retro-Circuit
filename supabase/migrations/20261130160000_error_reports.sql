-- "Suggest a fix": visitors report wrong or missing data on a console or brand page.
--
-- Additive only. A new table; nothing existing is touched.
--
-- Anyone may INSERT a report, but only as status 'new' with no admin fields set, and
-- the CHECKs cap what a hand-crafted request can stuff into a row. Nobody but an admin
-- (profiles.role = 'admin', the same test every admin policy uses) can read, update or
-- delete. Rate limiting and the honeypot live in the server action
-- (app/actions/error-reports.ts); this is the floor under them.

CREATE TABLE public.error_reports (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at     timestamptz NOT NULL DEFAULT now(),
  target_type    text NOT NULL CHECK (target_type IN ('console', 'brand')),
  target_id      uuid,
  target_slug    text NOT NULL CHECK (char_length(target_slug) BETWEEN 1 AND 200),
  target_name    text CHECK (char_length(target_name) <= 200),
  variant_name   text CHECK (char_length(variant_name) <= 200),
  field          text NOT NULL CHECK (char_length(field) BETWEEN 1 AND 80),
  problem        text NOT NULL CHECK (char_length(problem) BETWEEN 5 AND 2000),
  suggested_fix  text CHECK (char_length(suggested_fix) <= 500),
  source_url     text CHECK (char_length(source_url) <= 500),
  email          text CHECK (char_length(email) <= 200),
  status         text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'fixed', 'dismissed')),
  admin_note     text CHECK (char_length(admin_note) <= 1000),
  resolved_at    timestamptz
);

CREATE INDEX error_reports_status_created_idx ON public.error_reports (status, created_at DESC);
CREATE INDEX error_reports_target_idx ON public.error_reports (target_type, target_slug);

ALTER TABLE public.error_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY error_reports_insert_public
  ON public.error_reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new' AND admin_note IS NULL AND resolved_at IS NULL);

CREATE POLICY error_reports_admin_all
  ON public.error_reports
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) IN (SELECT profiles.id FROM profiles WHERE profiles.role = 'admin'))
  WITH CHECK ((SELECT auth.uid()) IN (SELECT profiles.id FROM profiles WHERE profiles.role = 'admin'));

REVOKE ALL ON public.error_reports FROM anon;
GRANT INSERT ON public.error_reports TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.error_reports TO authenticated;
