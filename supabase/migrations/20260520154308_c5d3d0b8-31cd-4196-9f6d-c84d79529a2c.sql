
CREATE TABLE public.overlay_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  pages jsonb NOT NULL DEFAULT '[]'::jsonb,
  fields jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.overlay_forms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public view overlay_forms" ON public.overlay_forms FOR SELECT USING (true);
CREATE POLICY "Public insert overlay_forms" ON public.overlay_forms FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update overlay_forms" ON public.overlay_forms FOR UPDATE USING (true);
CREATE POLICY "Public delete overlay_forms" ON public.overlay_forms FOR DELETE USING (true);

CREATE TRIGGER overlay_forms_updated_at
BEFORE UPDATE ON public.overlay_forms
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.overlay_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid NOT NULL REFERENCES public.overlay_forms(id) ON DELETE CASCADE,
  pilot_name text,
  pilot_tab_number text,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  values jsonb NOT NULL DEFAULT '{}'::jsonb,
  signatures jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.overlay_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public view overlay_submissions" ON public.overlay_submissions FOR SELECT USING (true);
CREATE POLICY "Public insert overlay_submissions" ON public.overlay_submissions FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update overlay_submissions" ON public.overlay_submissions FOR UPDATE USING (true);
CREATE POLICY "Public delete overlay_submissions" ON public.overlay_submissions FOR DELETE USING (true);

CREATE TRIGGER overlay_submissions_updated_at
BEFORE UPDATE ON public.overlay_submissions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_overlay_submissions_form_id ON public.overlay_submissions(form_id);
