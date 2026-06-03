ALTER TABLE public.pilot_documents_airbus ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.pilot_documents_boeing ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.cabin_documents ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_pilot_documents_airbus_sort ON public.pilot_documents_airbus(sort_order);
CREATE INDEX IF NOT EXISTS idx_pilot_documents_boeing_sort ON public.pilot_documents_boeing(sort_order);
CREATE INDEX IF NOT EXISTS idx_cabin_documents_sort ON public.cabin_documents(sort_order);