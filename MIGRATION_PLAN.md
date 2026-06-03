# Supabase Migration Plan — Mock → Real Backend

Last updated: 2026-06-03

This is the roadmap for migrating everything still on `src/data/mockData.ts` to real Supabase tables. We follow it phase-by-phase, one branch/PR per phase, with verification between phases.

---

## Current state (post-AuthContext/UserManagement migration)

### ✅ Already on Supabase
- Auth (`signInWithPassword` only — no mock fallback)
- Staff users + roles: `profiles`, `user_roles`, `custom_roles`
- Pilot/Cabin documents: `pilot_documents_airbus`, `pilot_documents_boeing`, `cabin_documents`
- KPI / flight / time: `kpi_flights`, `kpi_time_records`, `kpi_three_by_three_records` + uploads
- FFS: `ffs_records`, `ffs_uploads`, `ffs_future_records`, `ffs_future_uploads`
- Ground training: `ground_training_records`, `ground_training_uploads`
- Vacations: `vacation_records`, `vacation_uploads`, `vacation_requests`, `hr_vacation_remains`
- E-Market: `flight_offers`, `emarket_settings`
- Forms / Overlays: `custom_forms`, `overlay_forms`, `overlay_submissions`, `custom_sections`, `form_signature_requests`, `signature_audit_log`
- Onboarding: `onboarding_candidates`
- Personal file uploads: `personal_file_documents`, `documents_uploads`

### ❌ Still mock (in `src/data/mockData.ts`, imported by ~30 files)
| Entity | Mock variable | Consumers |
|---|---|---|
| Training programs | `trainingPrograms` | Reports, CreateProgram, ProgramDetail, dashboards |
| Program modules | `programModules` | ProgramDetail, ProfileTopicsTab |
| Program topics | `programTopics` | Competencies, profile tabs, reports |
| Training groups | `trainingGroups` | GroupsTab, ScheduleTab, dashboards |
| Scheduled lessons | `scheduledLessons` | GroupsTab, ScheduleTab, dashboards |
| User assignments | `userAssignments` (in `DataContext`, localStorage!) | PilotDashboard, profile tabs |
| Training sessions | `trainingSessions` | ProfileReportDrawer, PilotProfile |
| Qualification checks | `qualificationChecks` | PilotDashboard, PilotProfile |
| Tests + questions + attempts + assignments | `tests`, `testQuestions`, `testAttempts`, `testAssignments` | Assessment.tsx, CreateTest, ExamReport, ExamAnalytics |
| Competency framework | `competencyData.ts` | Competencies, PilotCompetenceForm, InstructorCompetenceForm |
| Reference items | `referenceItems` | References.tsx |
| Discussion threads | (mock arrays) | Discussion.tsx |
| Automation rules / workflow tasks / notifications | `automationRules`, `workflowTasks`, `notifications` | Automation.tsx, dashboards |
| Audit logs | `auditLogs` | PilotProfile, dashboards |

### Per-module health check
- `qualification-control` — **95% real**. Only `Assessment.tsx` (Оценивание tab) still uses mock. Closing this requires Phase 4.
- `users` — 100% real (after recent work).
- `e-market`, `documents`, `personal-file`, `vacations`, `kpi`, `ffs`, `ground-training`, `onboarding`, `custom-forms` — 100% real.
- `training`, `competencies`, `assessment`, `reports`, `references`, `discussion`, `automation`, all `dashboard/*` — still mock.

---

## Rules of engagement

1. **One phase = one branch + one PR.** No mixing phases.
2. **≤ 5 files touched per phase** outside of the migration SQL itself.
3. **Each phase ships:**
   - SQL migration (`supabase/migrations/...`) with RLS + policies.
   - Updated `src/integrations/supabase/types.ts` (regen via `supabase gen types`).
   - Hook(s) under `src/hooks/` for the new tables.
   - Pages refactored off `mockData.ts` (stop importing — leave the export in place until Phase 8).
   - `tsc --noEmit` + `eslint --quiet` must be clean for files touched.
   - Verification: log in as each role, exercise the changed page.
4. **Never delete from `mockData.ts` mid-migration.** Other still-mock pages depend on it. The file is wiped in Phase 8.
5. **RLS policies follow the Supabase skill rules:**
   - Enable RLS on every table in `public`.
   - Always pair `TO authenticated` with an ownership predicate.
   - UPDATE policies need both `USING` and `WITH CHECK`.
   - Don't put authorization data in `user_metadata` — use `user_roles` table (already in place).

---

## Phases

### Phase 1 — Training catalog (programs / modules / topics)
**Foundation.** Everything else references these IDs.

Tables:
- `training_programs` (id, code, name, description, training_type, personnel_category, aircraft_type, total_hours, theory_hours, simulator_hours, practice_hours, is_mandatory, version, approval_date, active, owner_id, status, start_date, end_date, notes)
- `program_modules` (id, program_id FK, code, title, order_no, total_hours)
- `program_topics` (id, module_id FK, program_id FK, code, title, description, category, lesson_type, planned_hours, control_type, is_required, order_no, pass_score)

Pages migrated:
- `CreateProgram.tsx`
- `ProgramDetail.tsx`
- `components/training/ProgramsTab.tsx` (if exists)

Effort: ~1 session.

---

### Phase 2 — Training groups + lessons
Depends on Phase 1.

Tables:
- `training_groups` (id, name, program_id FK, aircraft_type, start_date, end_date, curator_id FK→profiles.user_id, status, students_count)
- `group_members` (group_id, user_id, PK(group_id, user_id))
- `scheduled_lessons` (id, group_id FK, topic_id FK, lesson_date, start_time, end_time, location, simulator_code, instructor_id FK, status, completion_comment)

Pages migrated:
- `components/training/GroupsTab.tsx`
- `components/training/ScheduleTab.tsx`
- Group filter in `PilotDashboard.tsx`

Effort: ~1 session.

---

### Phase 3 — Cadet progress & sessions
Depends on Phases 1 + 2.

Tables:
- `user_topic_assignments` (id, user_id FK, topic_id FK, program_id FK, assigned_date, due_date, status, planned_hours, actual_hours, completion_date, instructor_id FK, validator_id FK, score, result, attempt_no, location, simulator_code, evidence_type, evidence_number, instructor_comment, internal_note, validated, validation_date)
- `training_sessions` (id, user_id FK, topic_id FK, session_type, session_name, scenario_name, session_date, start_time, end_time, duration_hours, instructor_id FK, simulator_code, result, comment, validated)
- `qualification_checks` (id, user_id FK, check_type, check_date, instructor_id FK, aircraft_type, result, expiry_date, notes)

Pages migrated:
- `contexts/DataContext.tsx` — replace localStorage with Supabase calls
- `PilotProfile.tsx`, `ProfileTopicsTab.tsx`, `ProfileTrainingTab.tsx`, `ProfileReportDrawer.tsx`
- `PilotDashboard.tsx` progress section

Effort: 1–2 sessions. Highest behaviour risk (replacing localStorage state).

---

### Phase 4 — Tests bank (catalog + attempts) ← **START HERE**
Closes the last mock leak in `qualification-control` (Assessment.tsx Тесты tab).

Tables:
- `tests` (id, code, title, description, category, program_id FK?, aircraft_type, language, pass_score, time_limit_minutes, max_attempts, shuffle_questions, shuffle_answers, active, self_study_available, requires_proctoring, status, created_by, created_at)
- `test_questions` (id, test_id FK, question_text, question_type, category, difficulty_level, score_weight, explanation, active, options jsonb, order_no)
- `test_assignments` (id, test_id FK, assigned_to_type, assigned_to_id, assigned_to_name, assigned_date, due_date, required, allowed_attempts, retake_allowed, comment)
- `test_attempts` (id, test_id FK, user_id FK→profiles.user_id, assignment_id FK?, started_at, submitted_at, score, percentage, passed, duration_minutes, attempt_no, reviewed_by, review_comment)

Pages migrated **in this phase**:
- `Assessment.tsx` — Тесты tab only. The Практ. оценки and Компетенции tabs read `practicalAssessments`/`competencyAssessments` from `assessmentData.ts` and stay on mock until Phase 5.

**Deferred to later phases** (originally planned here, re-scoped after audit):
- `CreateTest.tsx` — depends on `programModules` (mock). Move to a Phase 4b once Phase 1 (training catalog) lands.
- `CreateExamDocument.tsx` / `ExamReport.tsx` / `ExamAnalytics.tsx` — these are about exam-result *documents* (signed PDFs, practical-eval analytics), not the test bank. They get their own phase after Phase 5 (competencies) because their data model is competency-shaped.

Effort: 1 session.

### Phase 4b — Test editor (later, after Phase 1)
Migrate `CreateTest.tsx` once `program_modules`/`program_topics` are real Supabase tables. Wire up the question editor against `test_questions`.

### Phase 4c — Exam documents (later, after Phase 5)
Migrate `CreateExamDocument.tsx`, `ExamReport.tsx`, `ExamAnalytics.tsx`. Likely needs a new `exam_documents` table with a signature trail tied to `signature_audit_log` (already exists).

---

### Phase 5 — Competencies framework
Tables:
- `competency_areas` (id, code, name, type)
- `competency_indicators` (id, area_id FK, code, name, description, rubric jsonb)
- `competency_submissions` (id, user_id FK, evaluator_id FK, area_id FK, submitted_at, scores jsonb, comments, status)

Pages migrated:
- `Competencies.tsx`
- `PilotCompetenceForm.tsx`, `PilotCompetenceFormNonTech.tsx`
- `InstructorCompetenceForm.tsx`
- `CompetenceReport.tsx`
- Replace `src/data/competencyData.ts`

Effort: 1–2 sessions.

---

### Phase 6 — References, Discussion, Notifications
Small, independent.

Tables:
- `reference_items` (id, code, title, category, body, attachments jsonb, version)
- `discussion_threads` (id, title, body, author_id FK, created_at, pinned)
- `discussion_replies` (id, thread_id FK, author_id FK, body, created_at)
- `notifications` (id, user_id FK, title, body, link, read, created_at)

Pages migrated: `References.tsx`, `Discussion.tsx`, header notification badge.

Effort: 1 session.

---

### Phase 7 — Automation / Workflow / Audit
Tables:
- `automation_rules` (id, name, trigger jsonb, action jsonb, active, created_by)
- `workflow_tasks` (id, assignee_id FK, title, payload jsonb, due_at, status)
- `audit_logs` (id, actor_id FK, entity_type, entity_id, action, diff jsonb, created_at)

Pages migrated: `Automation.tsx`, audit feed.

Note: this phase only persists rules/tasks. Actual rule *execution* (cron / triggers / webhooks) is a follow-up project.

Effort: 1 session.

---

### Phase 8 — Dashboards, Reports, final cleanup
By now every entity is on Supabase. Final pass:
1. Replace all remaining `import { ... } from '@/data/mockData'` with hooks/queries.
2. Build Postgres views or `security definer` RPCs for heavy dashboard aggregates.
3. **Delete `src/data/mockData.ts` entirely** — this is the "done" signal.
4. Remove `localStorage` snapshot in `AuthContext.tsx` (`competence_user`); rely on Supabase session.

Pages migrated: `AdminDashboard`, `CadetDashboard`, `InstructorDashboard`, `CentrumHero`, `CentrumDeepDive`, `Reports.tsx`, `FormAnalytics.tsx`, `FormRemarks.tsx`.

Effort: 2–3 sessions.

---

## Per-phase checklist (copy this into every PR)

```
- [ ] Migration SQL written, RLS enabled, policies cover (admin / role / owner) cases
- [ ] `supabase db push` succeeds locally against a scratch project
- [ ] `supabase gen types` updates `src/integrations/supabase/types.ts`
- [ ] Hooks under `src/hooks/use<Entity>.ts` (React Query patterns)
- [ ] Page no longer imports the mock array for this entity
- [ ] `tsc --noEmit` clean for touched files
- [ ] `eslint --quiet` introduces no new errors
- [ ] Verified manually as admin and as the most-restricted role for this page
```

---

## Starting order (decided)

1. **Phase 4** — Tests/Assessment (kills the last qualification-control mock).
2. **Phase 1** — Training catalog (foundation).
3. Phases 2 → 3 → 5 → 6 → 7 → 8 in dependency order.

