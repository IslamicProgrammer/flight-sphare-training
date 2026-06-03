
CREATE TABLE public.ground_training_uploads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  file_name TEXT NOT NULL,
  aircraft_group TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'executed',
  period_from DATE,
  period_to DATE,
  records_count INTEGER NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ground_training_uploads TO anon, authenticated;
GRANT ALL ON public.ground_training_uploads TO service_role;
ALTER TABLE public.ground_training_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public all ground_training_uploads" ON public.ground_training_uploads FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.ground_training_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  upload_id UUID REFERENCES public.ground_training_uploads(id) ON DELETE CASCADE,
  aircraft_group TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'executed',
  full_name TEXT NOT NULL,
  tab_number TEXT,
  position TEXT,
  event_name TEXT,
  event_date DATE,
  valid_from DATE,
  valid_to DATE,
  organization TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ground_training_records TO anon, authenticated;
GRANT ALL ON public.ground_training_records TO service_role;
ALTER TABLE public.ground_training_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public all ground_training_records" ON public.ground_training_records FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX ground_training_records_grp_kind_idx ON public.ground_training_records (aircraft_group, kind);
CREATE INDEX ground_training_records_date_idx ON public.ground_training_records (event_date);
