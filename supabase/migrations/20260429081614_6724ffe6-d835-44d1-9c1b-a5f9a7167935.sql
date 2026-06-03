CREATE TABLE public.onboarding_candidates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  position TEXT NOT NULL,
  current_stage TEXT NOT NULL DEFAULT 'resume',
  -- Resume stage
  resume_status TEXT,
  resume_date TIMESTAMPTZ,
  resume_form_url TEXT,
  resume_cv_url TEXT,
  -- CRM stage
  crm_status TEXT,
  crm_date TIMESTAMPTZ,
  crm_test_result TEXT,
  crm_interview_result TEXT,
  crm_interview_at TIMESTAMPTZ,
  crm_interviewer TEXT,
  -- Psychologist stage
  psych_status TEXT,
  psych_date TIMESTAMPTZ,
  psych_record_id TEXT,
  -- Security (СБ) stage
  sb_status TEXT,
  sb_date TIMESTAMPTZ,
  sb_notes TEXT,
  -- Pilot Assessment stage
  pa_status TEXT,
  pa_date TIMESTAMPTZ,
  pa_theory_score TEXT,
  pa_practice_score TEXT,
  -- Permission (разрешение) stage
  permit_status TEXT,
  permit_date TIMESTAMPTZ,
  permit_notes TEXT,
  -- Employment stage
  employment_status TEXT,
  employment_date TIMESTAMPTZ,
  employment_contract_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.onboarding_candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view candidates"
  ON public.onboarding_candidates FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Anyone authenticated can insert candidates"
  ON public.onboarding_candidates FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Anyone authenticated can update candidates"
  ON public.onboarding_candidates FOR UPDATE
  TO authenticated USING (true);

CREATE POLICY "Anyone authenticated can delete candidates"
  ON public.onboarding_candidates FOR DELETE
  TO authenticated USING (true);

-- Storage bucket for onboarding files (resumes, contracts)
INSERT INTO storage.buckets (id, name, public)
VALUES ('onboarding', 'onboarding', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read onboarding files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'onboarding');

CREATE POLICY "Authenticated upload onboarding files"
  ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'onboarding');

CREATE POLICY "Authenticated update onboarding files"
  ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'onboarding');

CREATE POLICY "Authenticated delete onboarding files"
  ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'onboarding');

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_onboarding_candidates_updated_at
  BEFORE UPDATE ON public.onboarding_candidates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();