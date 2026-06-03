-- Allow public (anon) access for MVP demo
DROP POLICY IF EXISTS "Anyone authenticated can view candidates" ON public.onboarding_candidates;
DROP POLICY IF EXISTS "Anyone authenticated can insert candidates" ON public.onboarding_candidates;
DROP POLICY IF EXISTS "Anyone authenticated can update candidates" ON public.onboarding_candidates;
DROP POLICY IF EXISTS "Anyone authenticated can delete candidates" ON public.onboarding_candidates;

CREATE POLICY "Public can view candidates"
  ON public.onboarding_candidates FOR SELECT
  USING (true);

CREATE POLICY "Public can insert candidates"
  ON public.onboarding_candidates FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update candidates"
  ON public.onboarding_candidates FOR UPDATE
  USING (true);

CREATE POLICY "Public can delete candidates"
  ON public.onboarding_candidates FOR DELETE
  USING (true);

-- Storage policies for onboarding bucket (public read/write for demo)
DROP POLICY IF EXISTS "Public can view onboarding files" ON storage.objects;
DROP POLICY IF EXISTS "Public can upload onboarding files" ON storage.objects;
DROP POLICY IF EXISTS "Public can update onboarding files" ON storage.objects;
DROP POLICY IF EXISTS "Public can delete onboarding files" ON storage.objects;

CREATE POLICY "Public can view onboarding files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'onboarding');

CREATE POLICY "Public can upload onboarding files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'onboarding');

CREATE POLICY "Public can update onboarding files"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'onboarding');

CREATE POLICY "Public can delete onboarding files"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'onboarding');