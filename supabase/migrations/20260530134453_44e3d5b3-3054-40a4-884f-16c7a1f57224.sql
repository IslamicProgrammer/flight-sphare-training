CREATE TABLE public.hr_vacation_remains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id uuid,
  full_name text NOT NULL,
  tab_number text,
  remain numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_hr_vacation_remains_upload ON public.hr_vacation_remains(upload_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_vacation_remains TO authenticated;
GRANT SELECT ON public.hr_vacation_remains TO anon;
GRANT ALL ON public.hr_vacation_remains TO service_role;
ALTER TABLE public.hr_vacation_remains ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_remains_read" ON public.hr_vacation_remains FOR SELECT USING (true);
CREATE POLICY "hr_remains_write" ON public.hr_vacation_remains FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.hr_vacation_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  records_count integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_vacation_uploads TO authenticated;
GRANT SELECT ON public.hr_vacation_uploads TO anon;
GRANT ALL ON public.hr_vacation_uploads TO service_role;
ALTER TABLE public.hr_vacation_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hr_uploads_read" ON public.hr_vacation_uploads FOR SELECT USING (true);
CREATE POLICY "hr_uploads_write" ON public.hr_vacation_uploads FOR ALL USING (true) WITH CHECK (true);