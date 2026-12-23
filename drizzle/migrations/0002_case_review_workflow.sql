ALTER TABLE public.field_cases
  ADD COLUMN dong text,
  ADD COLUMN symptom text,
  ADD COLUMN cause text,
  ADD COLUMN method text,
  ADD COLUMN materials text,
  ADD COLUMN status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','reviewed','published')),
  ADD COLUMN source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','rss')),
  ADD COLUMN slug text,
  ADD COLUMN source_text text,
  ADD COLUMN ai_status text NOT NULL DEFAULT 'none' CHECK (ai_status IN ('none','pending','done','failed')),
  ADD COLUMN ai_error text,
  ADD COLUMN naver_post_id text GENERATED ALWAYS AS (substring(naver_url from '/(\d{6,})(?:[/?#]|$)')) STORED;

CREATE UNIQUE INDEX field_cases_naver_post_id_key ON public.field_cases (naver_post_id);
CREATE INDEX field_cases_status_idx ON public.field_cases (status, work_date DESC);

DROP POLICY "Anyone can read field cases" ON public.field_cases;
CREATE POLICY "Visitors read published field cases" ON public.field_cases
  FOR SELECT TO anon USING (status = 'published');
CREATE POLICY "Published for members, everything for admins" ON public.field_cases
  FOR SELECT TO authenticated
  USING (status = 'published' OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  trigger text NOT NULL DEFAULT 'manual' CHECK (trigger IN ('manual','cron')),
  ok boolean NOT NULL,
  found integer NOT NULL DEFAULT 0,
  added integer NOT NULL DEFAULT 0,
  duplicates integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  converted integer NOT NULL DEFAULT 0,
  error text
);
CREATE INDEX sync_runs_started_at_idx ON public.sync_runs (started_at DESC);
GRANT SELECT ON public.sync_runs TO authenticated;
GRANT ALL ON public.sync_runs TO service_role;
ALTER TABLE public.sync_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read sync runs" ON public.sync_runs
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  cases_only boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT UPDATE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins change site settings" ON public.site_settings
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
INSERT INTO public.site_settings (id) VALUES (true);