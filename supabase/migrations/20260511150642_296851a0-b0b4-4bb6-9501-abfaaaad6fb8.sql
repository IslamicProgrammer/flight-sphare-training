
CREATE TABLE public.kpi_time_uploads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  file_name TEXT NOT NULL,
  category TEXT NOT NULL,
  year INTEGER NOT NULL,
  records_count INTEGER NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.kpi_time_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  upload_id UUID REFERENCES public.kpi_time_uploads(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  year INTEGER NOT NULL,
  full_name TEXT NOT NULL,
  tab_number TEXT,
  position TEXT,
  monthly JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_flight NUMERIC,
  total_night NUMERIC,
  total_work NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_kpi_time_records_cat_year ON public.kpi_time_records(category, year);
CREATE INDEX idx_kpi_time_records_name ON public.kpi_time_records(full_name);

ALTER TABLE public.kpi_time_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_time_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "kpi_time_uploads all" ON public.kpi_time_uploads FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "kpi_time_records all" ON public.kpi_time_records FOR ALL USING (true) WITH CHECK (true);
