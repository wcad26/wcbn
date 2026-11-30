
CREATE TABLE public.wcbn_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  summary text,
  description text,
  cover_image_url text,
  level text NOT NULL DEFAULT 'All levels',
  audience text[] NOT NULL DEFAULT '{}',
  sequential boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.wcbn_course_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.wcbn_courses(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.wcbn_members(id) ON DELETE CASCADE,
  assigned_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, member_id)
);
CREATE INDEX wcbn_course_assignments_member_idx ON public.wcbn_course_assignments (member_id);

CREATE TABLE public.wcbn_course_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.wcbn_courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text,
  lesson_type text NOT NULL DEFAULT 'video' CHECK (lesson_type IN ('video','slides','document','quiz')),
  content_url text,
  allow_download boolean NOT NULL DEFAULT true,
  duration_minutes integer,
  pass_percent integer NOT NULL DEFAULT 70 CHECK (pass_percent BETWEEN 1 AND 100),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wcbn_course_lessons_course_idx ON public.wcbn_course_lessons (course_id, position);

CREATE TABLE public.wcbn_quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.wcbn_course_lessons(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer NOT NULL DEFAULT 0,
  explanation text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wcbn_quiz_questions_lesson_idx ON public.wcbn_quiz_questions (lesson_id, position);

CREATE TABLE public.wcbn_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.wcbn_members(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.wcbn_courses(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.wcbn_course_lessons(id) ON DELETE CASCADE,
  completed_at timestamptz,
  quiz_score integer,
  quiz_passed boolean,
  attempts integer NOT NULL DEFAULT 0,
  last_attempt_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, lesson_id)
);
CREATE INDEX wcbn_lesson_progress_course_idx ON public.wcbn_lesson_progress (course_id);
CREATE INDEX wcbn_lesson_progress_lesson_idx ON public.wcbn_lesson_progress (lesson_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wcbn_courses, public.wcbn_course_assignments, public.wcbn_course_lessons, public.wcbn_quiz_questions TO authenticated;
GRANT SELECT, DELETE ON public.wcbn_lesson_progress TO authenticated;
GRANT ALL ON public.wcbn_courses, public.wcbn_course_assignments, public.wcbn_course_lessons, public.wcbn_quiz_questions, public.wcbn_lesson_progress TO service_role;

ALTER TABLE public.wcbn_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wcbn_course_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wcbn_course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wcbn_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wcbn_lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER wcbn_courses_updated BEFORE UPDATE ON public.wcbn_courses FOR EACH ROW EXECUTE FUNCTION public.wcbn_set_updated_at();
CREATE TRIGGER wcbn_course_lessons_updated BEFORE UPDATE ON public.wcbn_course_lessons FOR EACH ROW EXECUTE FUNCTION public.wcbn_set_updated_at();
CREATE TRIGGER wcbn_lesson_progress_updated BEFORE UPDATE ON public.wcbn_lesson_progress FOR EACH ROW EXECUTE FUNCTION public.wcbn_set_updated_at();

-- Track of an active WCBN member, mirroring getCategoryTrack in the app.
CREATE OR REPLACE FUNCTION public.wcbn_member_track(_member_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN c.applicant_type = 'mentor' THEN 'mentor'
    WHEN c.applicant_type IN ('professional','investor_mentor') OR c.code = 'mentor' THEN 'investor'
    WHEN c.id IS NOT NULL THEN 'entrepreneur'
    WHEN m.member_type = 'mentor' THEN 'mentor'
    WHEN m.member_type IN ('professional','investor','investor_mentor') THEN 'investor'
    ELSE 'entrepreneur'
  END
  FROM public.wcbn_members m
  LEFT JOIN public.wcbn_membership_categories c ON c.id = m.category_id
  WHERE m.id = _member_id AND m.status = 'active'
$$;

CREATE OR REPLACE FUNCTION public.wcbn_my_member_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.wcbn_members WHERE profile_id = auth.uid() AND status = 'active' LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.wcbn_can_access_course(_course_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.wcbn_courses c
    JOIN public.wcbn_members m ON m.profile_id = auth.uid() AND m.status = 'active'
    WHERE c.id = _course_id AND c.status = 'published'
      AND (public.wcbn_member_track(m.id) = ANY (c.audience)
        OR EXISTS (SELECT 1 FROM public.wcbn_course_assignments a WHERE a.course_id = c.id AND a.member_id = m.id))
  )
$$;

CREATE POLICY "Leadership manage courses" ON public.wcbn_courses FOR ALL TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'content.manage')) WITH CHECK (public.wcbn_has_permission(auth.uid(), 'content.manage'));
CREATE POLICY "Members view courses made available to them" ON public.wcbn_courses FOR SELECT TO authenticated
  USING (public.wcbn_can_access_course(id));

CREATE POLICY "Leadership manage lessons" ON public.wcbn_course_lessons FOR ALL TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'content.manage')) WITH CHECK (public.wcbn_has_permission(auth.uid(), 'content.manage'));
CREATE POLICY "Members view lessons of their courses" ON public.wcbn_course_lessons FOR SELECT TO authenticated
  USING (public.wcbn_can_access_course(course_id));

CREATE POLICY "Leadership manage quiz questions" ON public.wcbn_quiz_questions FOR ALL TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'content.manage')) WITH CHECK (public.wcbn_has_permission(auth.uid(), 'content.manage'));

CREATE POLICY "Leadership manage course assignments" ON public.wcbn_course_assignments FOR ALL TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'content.manage')) WITH CHECK (public.wcbn_has_permission(auth.uid(), 'content.manage'));
CREATE POLICY "Members view own course assignments" ON public.wcbn_course_assignments FOR SELECT TO authenticated
  USING (member_id = public.wcbn_my_member_id());

CREATE POLICY "Members view own lesson progress" ON public.wcbn_lesson_progress FOR SELECT TO authenticated
  USING (member_id = public.wcbn_my_member_id() OR public.wcbn_has_permission(auth.uid(), 'content.manage'));
CREATE POLICY "Leadership reset lesson progress" ON public.wcbn_lesson_progress FOR DELETE TO authenticated
  USING (public.wcbn_has_permission(auth.uid(), 'content.manage'));

-- Raises when a course must be taken in order and an earlier lesson is still open.
CREATE OR REPLACE FUNCTION public.wcbn_assert_lesson_unlocked(_member_id uuid, _lesson_id uuid)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _l public.wcbn_course_lessons; _sequential boolean;
BEGIN
  SELECT * INTO _l FROM public.wcbn_course_lessons WHERE id = _lesson_id;
  IF _l.id IS NULL OR NOT public.wcbn_can_access_course(_l.course_id) THEN
    RAISE EXCEPTION 'This lesson is not available to you';
  END IF;
  SELECT sequential INTO _sequential FROM public.wcbn_courses WHERE id = _l.course_id;
  IF _sequential AND EXISTS (
    SELECT 1 FROM public.wcbn_course_lessons e
    WHERE e.course_id = _l.course_id AND e.position < _l.position
      AND NOT EXISTS (SELECT 1 FROM public.wcbn_lesson_progress p WHERE p.lesson_id = e.id AND p.member_id = _member_id AND p.completed_at IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'Complete the earlier lessons first';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.wcbn_complete_lesson(_lesson_id uuid)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _member uuid := public.wcbn_my_member_id(); _l public.wcbn_course_lessons; _done timestamptz;
BEGIN
  IF _member IS NULL THEN RAISE EXCEPTION 'Only active members can take courses'; END IF;
  PERFORM public.wcbn_assert_lesson_unlocked(_member, _lesson_id);
  SELECT * INTO _l FROM public.wcbn_course_lessons WHERE id = _lesson_id;
  IF _l.lesson_type = 'quiz' THEN RAISE EXCEPTION 'A quiz is completed by passing it'; END IF;
  INSERT INTO public.wcbn_lesson_progress (member_id, course_id, lesson_id, completed_at)
  VALUES (_member, _l.course_id, _lesson_id, now())
  ON CONFLICT (member_id, lesson_id) DO UPDATE SET completed_at = COALESCE(public.wcbn_lesson_progress.completed_at, now())
  RETURNING completed_at INTO _done;
  RETURN _done;
END $$;

-- Quiz questions without the correct answers.
CREATE OR REPLACE FUNCTION public.wcbn_get_quiz(_lesson_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _course uuid;
BEGIN
  SELECT course_id INTO _course FROM public.wcbn_course_lessons WHERE id = _lesson_id AND lesson_type = 'quiz';
  IF _course IS NULL OR NOT (public.wcbn_can_access_course(_course) OR public.wcbn_has_permission(auth.uid(), 'content.manage')) THEN
    RAISE EXCEPTION 'This quiz is not available to you';
  END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id', q.id, 'prompt', q.prompt, 'options', q.options) ORDER BY q.position, q.created_at)
    FROM public.wcbn_quiz_questions q WHERE q.lesson_id = _lesson_id
  ), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.wcbn_submit_quiz(_lesson_id uuid, _answers jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _member uuid := public.wcbn_my_member_id();
  _l public.wcbn_course_lessons;
  _total integer; _correct integer; _score integer; _passed boolean; _results jsonb;
BEGIN
  IF _member IS NULL THEN RAISE EXCEPTION 'Only active members can take courses'; END IF;
  PERFORM public.wcbn_assert_lesson_unlocked(_member, _lesson_id);
  SELECT * INTO _l FROM public.wcbn_course_lessons WHERE id = _lesson_id;
  IF _l.lesson_type <> 'quiz' THEN RAISE EXCEPTION 'This lesson is not a quiz'; END IF;

  SELECT count(*),
         count(*) FILTER (WHERE (_answers ->> q.id::text) ~ '^[0-9]+$' AND (_answers ->> q.id::text)::integer = q.correct_index),
         jsonb_agg(jsonb_build_object(
           'id', q.id,
           'correct', COALESCE((_answers ->> q.id::text) ~ '^[0-9]+$' AND (_answers ->> q.id::text)::integer = q.correct_index, false),
           'explanation', q.explanation) ORDER BY q.position, q.created_at)
    INTO _total, _correct, _results
  FROM public.wcbn_quiz_questions q WHERE q.lesson_id = _lesson_id;

  IF _total = 0 THEN RAISE EXCEPTION 'This quiz has no questions yet'; END IF;
  _score := round(100.0 * _correct / _total);
  _passed := _score >= _l.pass_percent;

  INSERT INTO public.wcbn_lesson_progress (member_id, course_id, lesson_id, completed_at, quiz_score, quiz_passed, attempts, last_attempt_at)
  VALUES (_member, _l.course_id, _lesson_id, CASE WHEN _passed THEN now() END, _score, _passed, 1, now())
  ON CONFLICT (member_id, lesson_id) DO UPDATE SET
    completed_at = COALESCE(public.wcbn_lesson_progress.completed_at, EXCLUDED.completed_at),
    quiz_score = GREATEST(COALESCE(public.wcbn_lesson_progress.quiz_score, 0), EXCLUDED.quiz_score),
    quiz_passed = COALESCE(public.wcbn_lesson_progress.quiz_passed, false) OR EXCLUDED.quiz_passed,
    attempts = public.wcbn_lesson_progress.attempts + 1,
    last_attempt_at = now();

  RETURN jsonb_build_object('score', _score, 'passed', _passed, 'correct', _correct, 'total', _total, 'pass_percent', _l.pass_percent, 'results', _results);
END $$;

REVOKE ALL ON FUNCTION public.wcbn_member_track(uuid), public.wcbn_my_member_id(), public.wcbn_can_access_course(uuid), public.wcbn_assert_lesson_unlocked(uuid, uuid), public.wcbn_complete_lesson(uuid), public.wcbn_get_quiz(uuid), public.wcbn_submit_quiz(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wcbn_member_track(uuid), public.wcbn_my_member_id(), public.wcbn_can_access_course(uuid), public.wcbn_assert_lesson_unlocked(uuid, uuid), public.wcbn_complete_lesson(uuid), public.wcbn_get_quiz(uuid), public.wcbn_submit_quiz(uuid, jsonb) TO authenticated, service_role;
