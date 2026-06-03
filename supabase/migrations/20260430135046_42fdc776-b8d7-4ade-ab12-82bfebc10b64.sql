CREATE TABLE public.custom_forms (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  section_ids text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_forms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view custom_forms" ON public.custom_forms FOR SELECT USING (true);
CREATE POLICY "Public can insert custom_forms" ON public.custom_forms FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update custom_forms" ON public.custom_forms FOR UPDATE USING (true);
CREATE POLICY "Public can delete custom_forms" ON public.custom_forms FOR DELETE USING (true);

CREATE TRIGGER update_custom_forms_updated_at
BEFORE UPDATE ON public.custom_forms
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();