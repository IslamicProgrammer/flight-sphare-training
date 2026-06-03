CREATE TABLE public.custom_sections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'tech',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view custom_sections" ON public.custom_sections FOR SELECT USING (true);
CREATE POLICY "Public can insert custom_sections" ON public.custom_sections FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update custom_sections" ON public.custom_sections FOR UPDATE USING (true);
CREATE POLICY "Public can delete custom_sections" ON public.custom_sections FOR DELETE USING (true);

CREATE TRIGGER update_custom_sections_updated_at
BEFORE UPDATE ON public.custom_sections
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();