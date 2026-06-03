
CREATE TABLE public.form_signature_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pilot_name text NOT NULL,
  pilot_tab_number text,
  form_type text NOT NULL,
  form_title text NOT NULL,
  instructor_name text,
  session_date date,
  form_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  pilot_signature text,
  pilot_signed_at timestamptz,
  pilot_disagree boolean NOT NULL DEFAULT false,
  pilot_comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.form_signature_requests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.form_signature_requests TO authenticated;
GRANT ALL ON public.form_signature_requests TO service_role;

ALTER TABLE public.form_signature_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public view form_signature_requests" ON public.form_signature_requests FOR SELECT USING (true);
CREATE POLICY "Public insert form_signature_requests" ON public.form_signature_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update form_signature_requests" ON public.form_signature_requests FOR UPDATE USING (true);
CREATE POLICY "Public delete form_signature_requests" ON public.form_signature_requests FOR DELETE USING (true);

CREATE INDEX idx_fsr_pilot_name ON public.form_signature_requests (pilot_name);
CREATE INDEX idx_fsr_status ON public.form_signature_requests (status);

CREATE TRIGGER trg_fsr_updated_at
  BEFORE UPDATE ON public.form_signature_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
