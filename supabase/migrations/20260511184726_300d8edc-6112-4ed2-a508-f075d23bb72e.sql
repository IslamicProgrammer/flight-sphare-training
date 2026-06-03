
CREATE TABLE public.kpi_three_by_three_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  year integer NOT NULL,
  records_count integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.kpi_three_by_three_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id uuid REFERENCES public.kpi_three_by_three_uploads(id) ON DELETE CASCADE,
  year integer NOT NULL,
  full_name text NOT NULL,
  position text,
  monthly jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_takeoffs numeric,
  total_landings numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_kpi_3x3_year ON public.kpi_three_by_three_records(year);
CREATE INDEX idx_kpi_3x3_upload ON public.kpi_three_by_three_records(upload_id);

ALTER TABLE public.kpi_three_by_three_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_three_by_three_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public all kpi_3x3_uploads" ON public.kpi_three_by_three_uploads FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public all kpi_3x3_records" ON public.kpi_three_by_three_records FOR ALL USING (true) WITH CHECK (true);
