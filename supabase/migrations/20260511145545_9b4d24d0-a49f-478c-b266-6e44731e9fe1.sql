
ALTER TABLE public.cabin_documents
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS kpk_brigadir_number text,
  ADD COLUMN IF NOT EXISTS kpk_brigadir_issue_date date,
  ADD COLUMN IF NOT EXISTS kpk_brigadir_expiry_date date,
  ADD COLUMN IF NOT EXISTS gos_lang_number text,
  ADD COLUMN IF NOT EXISTS gos_lang_issue_date date,
  ADD COLUMN IF NOT EXISTS gos_lang_expiry_date date;
