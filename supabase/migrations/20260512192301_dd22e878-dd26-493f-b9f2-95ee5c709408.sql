
CREATE TABLE public.ffs_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  aircraft_group text NOT NULL,
  records_count integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ffs_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id uuid REFERENCES public.ffs_uploads(id) ON DELETE CASCADE,
  aircraft_group text NOT NULL,
  full_name text NOT NULL,
  position text,
  subtype text NOT NULL,
  valid_from date,
  valid_to date,
  grade text,
  examiner text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ffs_records_upload ON public.ffs_records(upload_id);
CREATE INDEX idx_ffs_records_group ON public.ffs_records(aircraft_group);
CREATE INDEX idx_ffs_records_examiner ON public.ffs_records(examiner);
CREATE INDEX idx_ffs_records_valid_from ON public.ffs_records(valid_from);

ALTER TABLE public.ffs_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ffs_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public view ffs_uploads" ON public.ffs_uploads FOR SELECT USING (true);
CREATE POLICY "Public insert ffs_uploads" ON public.ffs_uploads FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update ffs_uploads" ON public.ffs_uploads FOR UPDATE USING (true);
CREATE POLICY "Public delete ffs_uploads" ON public.ffs_uploads FOR DELETE USING (true);

CREATE POLICY "Public view ffs_records" ON public.ffs_records FOR SELECT USING (true);
CREATE POLICY "Public insert ffs_records" ON public.ffs_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update ffs_records" ON public.ffs_records FOR UPDATE USING (true);
CREATE POLICY "Public delete ffs_records" ON public.ffs_records FOR DELETE USING (true);
