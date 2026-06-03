-- Таблиця для відстеження завантажених файлів KPI
CREATE TABLE public.kpi_uploads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  file_name TEXT NOT NULL,
  crew_category TEXT NOT NULL DEFAULT 'pilot',
  records_count INTEGER NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.kpi_uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view kpi_uploads" ON public.kpi_uploads FOR SELECT USING (true);
CREATE POLICY "Public can insert kpi_uploads" ON public.kpi_uploads FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update kpi_uploads" ON public.kpi_uploads FOR UPDATE USING (true);
CREATE POLICY "Public can delete kpi_uploads" ON public.kpi_uploads FOR DELETE USING (true);

-- Прив'язка рейсів до файлу-джерела
ALTER TABLE public.kpi_flights ADD COLUMN upload_id UUID;
CREATE INDEX idx_kpi_flights_upload_id ON public.kpi_flights(upload_id);
CREATE INDEX idx_kpi_flights_crew_category ON public.kpi_flights(crew_category);