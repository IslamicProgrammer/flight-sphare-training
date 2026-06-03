ALTER TABLE public.custom_forms ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.overlay_forms ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;