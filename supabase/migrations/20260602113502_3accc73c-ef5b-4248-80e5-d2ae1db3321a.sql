ALTER TABLE public.personal_file_documents
  ADD COLUMN IF NOT EXISTS folder text,
  ADD COLUMN IF NOT EXISTS doc_date date;