ALTER TABLE public.pilot_documents_airbus ADD COLUMN IF NOT EXISTS email text, ADD COLUMN IF NOT EXISTS auth_user_id uuid;
ALTER TABLE public.pilot_documents_boeing ADD COLUMN IF NOT EXISTS email text, ADD COLUMN IF NOT EXISTS auth_user_id uuid;
ALTER TABLE public.cabin_documents ADD COLUMN IF NOT EXISTS email text, ADD COLUMN IF NOT EXISTS auth_user_id uuid;