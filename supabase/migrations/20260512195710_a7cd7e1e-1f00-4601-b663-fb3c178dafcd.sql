
CREATE TABLE public.ffs_future_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  aircraft_group text NOT NULL,
  records_count integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ffs_future_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public view ffs_future_uploads" ON public.ffs_future_uploads FOR SELECT USING (true);
CREATE POLICY "Public insert ffs_future_uploads" ON public.ffs_future_uploads FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update ffs_future_uploads" ON public.ffs_future_uploads FOR UPDATE USING (true);
CREATE POLICY "Public delete ffs_future_uploads" ON public.ffs_future_uploads FOR DELETE USING (true);

CREATE TABLE public.ffs_future_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id uuid REFERENCES public.ffs_future_uploads(id) ON DELETE CASCADE,
  aircraft_group text NOT NULL,
  full_name text NOT NULL,
  tab_number text,
  position text,
  qualification text,
  klass text,
  doc_type text,
  doc_name text,
  vs_type text,
  par text,
  p text,
  valid_from date,
  valid_to date,
  series_number text,
  note text,
  organization text,
  pass_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ffs_future_group_to ON public.ffs_future_records(aircraft_group, valid_to);
ALTER TABLE public.ffs_future_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public view ffs_future_records" ON public.ffs_future_records FOR SELECT USING (true);
CREATE POLICY "Public insert ffs_future_records" ON public.ffs_future_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update ffs_future_records" ON public.ffs_future_records FOR UPDATE USING (true);
CREATE POLICY "Public delete ffs_future_records" ON public.ffs_future_records FOR DELETE USING (true);
