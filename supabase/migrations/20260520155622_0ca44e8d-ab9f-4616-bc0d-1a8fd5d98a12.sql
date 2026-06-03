
CREATE TABLE public.vacation_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  category text NOT NULL,
  vacation_type text NOT NULL,
  year integer NOT NULL,
  records_count integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vacation_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public all vacation_uploads" ON public.vacation_uploads FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.vacation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id uuid REFERENCES public.vacation_uploads(id) ON DELETE CASCADE,
  category text NOT NULL,
  vacation_type text NOT NULL,
  year integer NOT NULL,
  full_name text NOT NULL,
  tab_number text,
  position text,
  start_date date,
  end_date date,
  days integer,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vacation_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public all vacation_records" ON public.vacation_records FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX idx_vacation_records_filters ON public.vacation_records(category, year, vacation_type);
