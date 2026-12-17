-- Learning Hub portals: self-service access requests with admin approval, tutor
-- workspace permissions, reviewer rejection reasons, and the learner sign-in switch.
-- Additive and idempotent. Builds on 0007, 0011 and 0012.

-- ---------------------------------------------------------------------------
-- 1. Access requests (students, tutors, reviewers) decided by an administrator
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_role text NOT NULL CHECK (requested_role IN ('student', 'tutor', 'reviewer')),
  display_name text NOT NULL CHECK (length(trim(display_name)) >= 2),
  email text,
  phone text,
  date_of_birth date,
  school_name text,
  guardian_name text,
  guardian_phone text,
  guardian_email text,
  bio text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decision_reason text,
  decided_by uuid REFERENCES auth.users(id),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS learning_access_requests_one_pending
  ON public.learning_access_requests(user_id) WHERE status = 'pending';

GRANT SELECT, INSERT, UPDATE ON public.learning_access_requests TO authenticated;
GRANT ALL ON public.learning_access_requests TO service_role;
ALTER TABLE public.learning_access_requests ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS learning_access_requests_updated_at ON public.learning_access_requests;
CREATE TRIGGER learning_access_requests_updated_at BEFORE UPDATE ON public.learning_access_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS learning_access_requests_read ON public.learning_access_requests;
CREATE POLICY learning_access_requests_read ON public.learning_access_requests FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.learning_is_admin());

DROP POLICY IF EXISTS learning_access_requests_insert_own ON public.learning_access_requests;
CREATE POLICY learning_access_requests_insert_own ON public.learning_access_requests FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND status = 'pending' AND decided_by IS NULL AND decided_at IS NULL AND decision_reason IS NULL);

DROP POLICY IF EXISTS learning_access_requests_admin_update ON public.learning_access_requests;
CREATE POLICY learning_access_requests_admin_update ON public.learning_access_requests FOR UPDATE TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

-- Approve a request atomically: creates the learner or staff record and the role together.
CREATE OR REPLACE FUNCTION public.approve_learning_access_request(
  _request_id uuid,
  _school_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r public.learning_access_requests%ROWTYPE;
  v_learner_id uuid;
  v_code text;
  v_seq integer;
BEGIN
  IF NOT public.learning_is_admin() THEN
    RAISE EXCEPTION 'Only an administrator can decide access requests';
  END IF;

  SELECT * INTO r FROM public.learning_access_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been decided'; END IF;

  IF r.requested_role = 'student' THEN
    IF _school_id IS NULL THEN RAISE EXCEPTION 'Choose the school for this learner'; END IF;
    IF EXISTS (SELECT 1 FROM public.learning_roles WHERE user_id = r.user_id AND role <> 'learner') THEN
      RAISE EXCEPTION 'This account already holds a staff role';
    END IF;

    v_seq := (SELECT count(*) FROM public.learning_learners)::integer + 1;
    LOOP
      v_code := 'CHR-' || to_char(now(), 'YY') || '-' || lpad(v_seq::text, 4, '0');
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.learning_learners WHERE learner_code = v_code);
      v_seq := v_seq + 1;
    END LOOP;

    INSERT INTO public.learning_learners (
      auth_user_id, learner_code, display_name, school_id, status,
      date_of_birth, guardian_name, guardian_phone, guardian_email, notes
    ) VALUES (
      r.user_id, v_code, r.display_name, _school_id, 'pending_consent',
      r.date_of_birth, coalesce(r.guardian_name, 'Not recorded'), coalesce(r.guardian_phone, 'Not recorded'),
      r.guardian_email, coalesce(r.bio, '')
    ) RETURNING id INTO v_learner_id;

    INSERT INTO public.learning_roles (user_id, role, assigned_by)
    VALUES (r.user_id, 'learner', auth.uid())
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    IF EXISTS (SELECT 1 FROM public.learning_roles WHERE user_id = r.user_id AND role <> 'facilitator') THEN
      RAISE EXCEPTION 'This account already holds a learner role';
    END IF;

    INSERT INTO public.learning_roles (user_id, role, assigned_by)
    VALUES (r.user_id, 'facilitator', auth.uid())
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.learning_facilitators (user_id, display_name, active)
    VALUES (r.user_id, r.display_name, true)
    ON CONFLICT (user_id) DO UPDATE SET active = true, display_name = EXCLUDED.display_name;
  END IF;

  UPDATE public.learning_access_requests
    SET status = 'approved', decided_by = auth.uid(), decided_at = now()
    WHERE id = _request_id;

  RETURN v_learner_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_learning_access_request(_request_id uuid, _reason text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.learning_is_admin() THEN
    RAISE EXCEPTION 'Only an administrator can decide access requests';
  END IF;
  IF length(trim(coalesce(_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Give a reason for rejecting this request';
  END IF;
  UPDATE public.learning_access_requests
    SET status = 'rejected', decision_reason = trim(_reason), decided_by = auth.uid(), decided_at = now()
    WHERE id = _request_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found or already decided'; END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_learning_access_request(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reject_learning_access_request(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_learning_access_request(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_learning_access_request(uuid, text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Reviewers must give a reason when rejecting a lesson
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.review_learning_lesson(
  _lesson_id uuid,
  _decision text,
  _notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_module_id uuid;
  v_created_by uuid;
  v_status text;
  v_reviewer_facilitator_id uuid;
BEGIN
  IF _decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;
  IF _decision = 'rejected' AND length(trim(coalesce(_notes, ''))) < 3 THEN
    RAISE EXCEPTION 'Give a reason for rejecting this lesson';
  END IF;

  SELECT module_id, created_by, status INTO v_module_id, v_created_by, v_status
  FROM public.learning_lessons WHERE id = _lesson_id FOR UPDATE;

  IF v_module_id IS NULL THEN
    RAISE EXCEPTION 'Lesson is not part of a module';
  END IF;
  IF v_status <> 'submitted' THEN
    RAISE EXCEPTION 'Only lessons awaiting review can be reviewed';
  END IF;
  IF NOT public.learning_is_module_reviewer(v_module_id) AND NOT public.learning_is_admin() THEN
    RAISE EXCEPTION 'Only an assigned reviewer or admin can review this lesson';
  END IF;
  IF v_created_by = auth.uid() THEN
    RAISE EXCEPTION 'Reviewers cannot approve their own lessons';
  END IF;

  SELECT id INTO v_reviewer_facilitator_id
  FROM public.learning_facilitators
  WHERE user_id = auth.uid() AND active
  LIMIT 1;

  PERFORM set_config('learning.lesson_workflow', _decision, true);
  UPDATE public.learning_lessons
    SET approval_status = _decision,
        reviewed_at = now(),
        reviewed_by = v_reviewer_facilitator_id,
        review_notes = trim(coalesce(_notes, '')),
        status = CASE WHEN _decision = 'approved' THEN 'published' ELSE 'draft' END
    WHERE id = _lesson_id;
  PERFORM set_config('learning.lesson_workflow', '', true);

  INSERT INTO public.learning_lesson_approval_history (lesson_id, action, acted_by, notes)
    VALUES (_lesson_id, _decision, auth.uid(), trim(coalesce(_notes, '')));
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Tutor permissions: see the programme's classes and schedule assignments
--    for lessons in their modules
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS learning_classes_read_tutor_programme ON public.learning_classes;
CREATE POLICY learning_classes_read_tutor_programme ON public.learning_classes FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.learning_module_tutor_assignments a
    JOIN public.learning_modules m ON m.id = a.module_id
    WHERE a.tutor_user_id = auth.uid()
      AND a.role IN ('tutor', 'both')
      AND m.program_slug IS NOT NULL
      AND m.program_slug = learning_classes.program_slug
  )
);

DROP POLICY IF EXISTS learning_assignments_tutor_manage ON public.learning_assignments;
CREATE POLICY learning_assignments_tutor_manage ON public.learning_assignments FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.learning_lessons le
    WHERE le.id = learning_assignments.lesson_id AND public.learning_is_module_tutor(le.module_id))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.learning_lessons le
    WHERE le.id = learning_assignments.lesson_id AND public.learning_is_module_tutor(le.module_id))
);

-- ---------------------------------------------------------------------------
-- 4. Learner sign-in switch (read by the portal; set by administrators)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learning_signin_open()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce((SELECT learner_signin_enabled FROM public.learning_launch_settings WHERE id = 1), false);
$$;
REVOKE ALL ON FUNCTION public.learning_signin_open() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.learning_signin_open() TO authenticated, service_role;
