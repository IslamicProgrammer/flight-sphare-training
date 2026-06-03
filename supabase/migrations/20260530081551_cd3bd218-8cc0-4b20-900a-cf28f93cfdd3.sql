
ALTER TABLE public.pilot_documents_airbus ADD COLUMN IF NOT EXISTS access_password text;
ALTER TABLE public.pilot_documents_boeing ADD COLUMN IF NOT EXISTS access_password text;
ALTER TABLE public.cabin_documents       ADD COLUMN IF NOT EXISTS access_password text;
