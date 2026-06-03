-- Phase 4: Tests bank (catalog + attempts) for the Assessment / Оценивание module.
-- Closes the last mock-data leak in qualification-control.

-- =========================================================================
-- Tables
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'Теоретический тест',
  program_id uuid,                                  -- becomes FK in Phase 1 when training_programs lands
  aircraft_type text NOT NULL DEFAULT 'Все',
  language text NOT NULL DEFAULT 'Русский',
  pass_score integer NOT NULL DEFAULT 75,
  time_limit_minutes integer NOT NULL DEFAULT 45,
  max_attempts integer NOT NULL DEFAULT 3,
  shuffle_questions boolean NOT NULL DEFAULT true,
  shuffle_answers boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  self_study_available boolean NOT NULL DEFAULT true,
  requires_proctoring boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.test_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  question_type text NOT NULL DEFAULT 'single' CHECK (question_type IN ('single', 'multiple', 'true_false', 'short_answer')),
  category text,
  difficulty_level text NOT NULL DEFAULT 'medium' CHECK (difficulty_level IN ('easy', 'medium', 'hard')),
  score_weight integer NOT NULL DEFAULT 1,
  explanation text,
  active boolean NOT NULL DEFAULT true,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,       -- [{id, optionText, isCorrect, orderNo}]
  order_no integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.test_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  assigned_to_type text NOT NULL CHECK (assigned_to_type IN ('user', 'group', 'program')),
  assigned_to_id text NOT NULL,                     -- text because groups/programs still mock; promoted to FK in Phase 1/2
  assigned_to_name text,
  assigned_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  required boolean NOT NULL DEFAULT true,
  allowed_attempts integer NOT NULL DEFAULT 3,
  retake_allowed boolean NOT NULL DEFAULT true,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.test_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name text NOT NULL,                          -- snapshot at attempt time
  assignment_id uuid REFERENCES public.test_assignments(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  score numeric(5,2),
  percentage numeric(5,2),
  passed boolean,
  duration_minutes integer,
  attempt_no integer NOT NULL DEFAULT 1,
  reviewed_by text,
  review_comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_test_questions_test_id  ON public.test_questions(test_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_test_id ON public.test_assignments(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id   ON public.test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_user_id   ON public.test_attempts(user_id);

-- =========================================================================
-- RLS
-- =========================================================================

ALTER TABLE public.tests             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_questions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_assignments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts     ENABLE ROW LEVEL SECURITY;

-- tests: every authenticated user can read; admin/methodologist/instructor manage.
DROP POLICY IF EXISTS "tests_select"      ON public.tests;
DROP POLICY IF EXISTS "tests_insert"      ON public.tests;
DROP POLICY IF EXISTS "tests_update"      ON public.tests;
DROP POLICY IF EXISTS "tests_delete"      ON public.tests;

CREATE POLICY "tests_select" ON public.tests
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "tests_insert" ON public.tests
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "tests_update" ON public.tests
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "tests_delete" ON public.tests
  FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
  );

-- test_questions: same access model as tests.
DROP POLICY IF EXISTS "test_questions_select" ON public.test_questions;
DROP POLICY IF EXISTS "test_questions_insert" ON public.test_questions;
DROP POLICY IF EXISTS "test_questions_update" ON public.test_questions;
DROP POLICY IF EXISTS "test_questions_delete" ON public.test_questions;

CREATE POLICY "test_questions_select" ON public.test_questions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "test_questions_insert" ON public.test_questions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "test_questions_update" ON public.test_questions
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "test_questions_delete" ON public.test_questions
  FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
  );

-- test_assignments: admin/methodologist/instructor read all + manage. Cadets read assignments
-- targeted at them via user/group/program (group/program targeting resolves later in Phase 2).
DROP POLICY IF EXISTS "test_assignments_select" ON public.test_assignments;
DROP POLICY IF EXISTS "test_assignments_insert" ON public.test_assignments;
DROP POLICY IF EXISTS "test_assignments_update" ON public.test_assignments;
DROP POLICY IF EXISTS "test_assignments_delete" ON public.test_assignments;

CREATE POLICY "test_assignments_select" ON public.test_assignments
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
    OR (assigned_to_type = 'user' AND assigned_to_id = auth.uid()::text)
  );

CREATE POLICY "test_assignments_insert" ON public.test_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "test_assignments_update" ON public.test_assignments
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "test_assignments_delete" ON public.test_assignments
  FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
  );

-- test_attempts: users see their own; admin/methodologist/instructor see all.
-- Users insert their own; only staff can update (e.g., review_comment, passed).
DROP POLICY IF EXISTS "test_attempts_select" ON public.test_attempts;
DROP POLICY IF EXISTS "test_attempts_insert" ON public.test_attempts;
DROP POLICY IF EXISTS "test_attempts_update" ON public.test_attempts;
DROP POLICY IF EXISTS "test_attempts_delete" ON public.test_attempts;

CREATE POLICY "test_attempts_select" ON public.test_attempts
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
    OR public.has_role(auth.uid(), 'auditor')
  );

CREATE POLICY "test_attempts_insert" ON public.test_attempts
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "test_attempts_update" ON public.test_attempts
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'methodologist')
    OR public.has_role(auth.uid(), 'instructor')
  );

CREATE POLICY "test_attempts_delete" ON public.test_attempts
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger on tests
DROP TRIGGER IF EXISTS tests_updated_at ON public.tests;
CREATE TRIGGER tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================================================
-- Seed: the 12 demo tests from the old mockData so the Assessment page is not
-- empty on day one. Idempotent via ON CONFLICT.
-- =========================================================================

INSERT INTO public.tests (code, title, description, category, aircraft_type, language, pass_score, time_limit_minutes, max_attempts, shuffle_questions, shuffle_answers, requires_proctoring, self_study_available, status, active)
VALUES
  ('TST-GEN-001', 'Авиационное законодательство',       'Тест по основам авиационного права',                       'Теоретический тест',    'Все',  'Русский', 75, 45, 3, true,  true,  false, true,  'published', true),
  ('TST-MET-001', 'Метеорология в авиации',              'Тест по авиационной метеорологии',                         'Теоретический тест',    'Все',  'Русский', 75, 60, 3, true,  true,  false, true,  'published', true),
  ('TST-NAV-001', 'Навигация и FMS',                     'Экзамен по навигации и работе с FMS',                      'Экзамен',               'A320', 'Русский', 80, 90, 2, true,  true,  true,  false, 'published', true),
  ('TST-SOP-001', 'SOP A320 Normal Procedures',          'Тест по стандартным процедурам A320',                      'Тест по SOP',           'A320', 'Русский', 80, 60, 3, true,  true,  false, true,  'published', true),
  ('TST-CRM-001', 'CRM Fundamentals',                    'Тест по управлению ресурсами экипажа',                     'Тест по CRM',           'Все',  'Русский', 70, 30, 3, true,  true,  false, true,  'published', true),
  ('TST-EMG-001', 'Аварийные процедуры',                 'Тест по аварийным процедурам',                             'Тест по безопасности',  'A320', 'Русский', 85, 45, 2, false, true,  true,  false, 'published', true),
  ('TST-SYS-001', 'Системы A320',                        'Комплексный экзамен по системам A320',                     'Экзамен',               'A320', 'Русский', 80, 120, 2, true, true,  true,  false, 'published', true),
  ('TST-DGR-001', 'Опасные грузы (DGR)',                 'Тест по правилам перевозки опасных грузов',                'Тест по безопасности',  'Все',  'Русский', 75, 30, 3, true,  true,  false, true,  'published', true),
  ('TST-SEC-001', 'Авиационная безопасность (AVSEC)',    'Тест по авиационной безопасности',                         'Тест по безопасности',  'Все',  'Русский', 75, 30, 3, true,  true,  false, true,  'published', true),
  ('TST-B737-SOP','SOP B737 Normal Procedures',          'Тест по стандартным процедурам B737',                      'Тест по SOP',           'B737', 'Русский', 80, 60, 3, true,  true,  false, true,  'published', true),
  ('TST-HF-001',  'Human Factors',                        'Тест по человеческому фактору',                            'Теоретический тест',    'Все',  'Русский', 70, 30, 3, true,  true,  false, true,  'published', true),
  ('TST-COM-001', 'Радиообмен ICAO',                      'Экзамен по фразеологии радиообмена',                       'Экзамен',               'Все',  'English', 80, 45, 2, false, false, true,  false, 'published', true)
ON CONFLICT (code) DO NOTHING;
