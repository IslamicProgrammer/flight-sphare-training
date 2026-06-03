
-- Storage bucket for personal-file PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('personal-files', 'personal-files', true)
ON CONFLICT (id) DO NOTHING;

-- Public storage policies for personal-files bucket
CREATE POLICY "Public can view personal-files"
ON storage.objects FOR SELECT
USING (bucket_id = 'personal-files');

CREATE POLICY "Public can upload personal-files"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'personal-files');

CREATE POLICY "Public can update personal-files"
ON storage.objects FOR UPDATE
USING (bucket_id = 'personal-files');

CREATE POLICY "Public can delete personal-files"
ON storage.objects FOR DELETE
USING (bucket_id = 'personal-files');

-- Personal file documents table
CREATE TABLE public.personal_file_documents (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source text NOT NULL,
  pilot_id uuid NOT NULL,
  pilot_name text,
  title text NOT NULL,
  file_path text NOT NULL,
  mime_type text,
  size_bytes bigint,
  uploaded_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_pfd_pilot ON public.personal_file_documents(source, pilot_id);

ALTER TABLE public.personal_file_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public view personal_file_documents"
ON public.personal_file_documents FOR SELECT USING (true);

CREATE POLICY "Public insert personal_file_documents"
ON public.personal_file_documents FOR INSERT WITH CHECK (true);

CREATE POLICY "Public update personal_file_documents"
ON public.personal_file_documents FOR UPDATE USING (true);

CREATE POLICY "Public delete personal_file_documents"
ON public.personal_file_documents FOR DELETE USING (true);
