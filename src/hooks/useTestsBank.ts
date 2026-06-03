import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface TestRow {
  id: string;
  code: string;
  title: string;
  description: string | null;
  category: string;
  programId: string | null;
  aircraftType: string;
  language: string;
  passScore: number;
  timeLimitMinutes: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  active: boolean;
  selfStudyAvailable: boolean;
  requiresProctoring: boolean;
  status: 'draft' | 'published' | 'archived';
  questionsCount: number;
}

export interface TestAttemptRow {
  id: string;
  testId: string;
  testTitle: string;
  userId: string | null;
  userName: string;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  durationMinutes: number | null;
  attemptNo: number;
  reviewedBy: string | null;
  reviewComment: string | null;
}

export function useTestsBank() {
  const [tests, setTests] = useState<TestRow[]>([]);
  const [attempts, setAttempts] = useState<TestAttemptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [testsRes, qCountRes, attemptsRes] = await Promise.all([
      supabase.from('tests').select('*').order('code'),
      supabase.from('test_questions').select('test_id'),
      supabase.from('test_attempts').select('*').order('started_at', { ascending: false }),
    ]);

    if (testsRes.error)    { setError(testsRes.error.message);    setLoading(false); return; }
    if (qCountRes.error)   { setError(qCountRes.error.message);   setLoading(false); return; }
    if (attemptsRes.error) { setError(attemptsRes.error.message); setLoading(false); return; }

    const counts = new Map<string, number>();
    (qCountRes.data || []).forEach((q) => {
      counts.set(q.test_id, (counts.get(q.test_id) || 0) + 1);
    });

    const testTitleById = new Map<string, string>();
    const mappedTests: TestRow[] = (testsRes.data || []).map((t) => {
      testTitleById.set(t.id, t.title);
      return {
        id: t.id,
        code: t.code,
        title: t.title,
        description: t.description,
        category: t.category,
        programId: t.program_id,
        aircraftType: t.aircraft_type,
        language: t.language,
        passScore: t.pass_score,
        timeLimitMinutes: t.time_limit_minutes,
        maxAttempts: t.max_attempts,
        shuffleQuestions: t.shuffle_questions,
        shuffleAnswers: t.shuffle_answers,
        active: t.active,
        selfStudyAvailable: t.self_study_available,
        requiresProctoring: t.requires_proctoring,
        status: t.status as TestRow['status'],
        questionsCount: counts.get(t.id) || 0,
      };
    });

    const mappedAttempts: TestAttemptRow[] = (attemptsRes.data || []).map((a) => ({
      id: a.id,
      testId: a.test_id,
      testTitle: testTitleById.get(a.test_id) || '',
      userId: a.user_id,
      userName: a.user_name,
      startedAt: a.started_at,
      submittedAt: a.submitted_at,
      score: a.score === null ? null : Number(a.score),
      percentage: a.percentage === null ? null : Number(a.percentage),
      passed: a.passed,
      durationMinutes: a.duration_minutes,
      attemptNo: a.attempt_no,
      reviewedBy: a.reviewed_by,
      reviewComment: a.review_comment,
    }));

    setTests(mappedTests);
    setAttempts(mappedAttempts);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { tests, attempts, loading, error, refetch: load };
}
