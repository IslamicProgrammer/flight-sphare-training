
CREATE TABLE IF NOT EXISTS public.emarket_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  monthly_offer_limit integer NOT NULL DEFAULT 3,
  monthly_take_limit integer NOT NULL DEFAULT 3,
  vacation_total_days integer NOT NULL DEFAULT 42,
  main_part_days integer NOT NULL DEFAULT 22,
  main_part_deadline date,
  additional_part_days integer NOT NULL DEFAULT 20,
  additional_part_deadline date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.emarket_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view emarket_settings" ON public.emarket_settings FOR SELECT USING (true);
CREATE POLICY "Public can insert emarket_settings" ON public.emarket_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update emarket_settings" ON public.emarket_settings FOR UPDATE USING (true);
CREATE POLICY "Public can delete emarket_settings" ON public.emarket_settings FOR DELETE USING (true);

CREATE TRIGGER update_emarket_settings_updated_at
BEFORE UPDATE ON public.emarket_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.emarket_settings (singleton, monthly_offer_limit, monthly_take_limit, vacation_total_days, main_part_days, main_part_deadline, additional_part_days, additional_part_deadline)
VALUES (true, 3, 3, 42, 22, (date_trunc('year', now()) + interval '8 months')::date, 20, (date_trunc('year', now()) + interval '12 months' - interval '1 day')::date)
ON CONFLICT (singleton) DO NOTHING;
