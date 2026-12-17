-- Learning Hub Stage 2: Super Admin Dashboard.
-- Additive and idempotent. Builds on 0007 (foundation) and 0011 (modules/lessons).
--
-- Adds:
--   * terms, attendance, assignments/projects
--   * guardian consent gating for learner activation
--   * a lesson publish gate: module lessons can only be published through the
--     review workflow, and review fields can only be set by that workflow
--   * module lessons reach learners and facilitators through classes whose
--     programme matches the module's programme (previously class_id only)
--   * resource files are stored under their lesson: resources/<lesson_id>/...

-- ---------------------------------------------------------------------------
-- 1. Status vocabularies used by the application
-- ---------------------------------------------------------------------------
ALTER TABLE public.learning_lessons DROP CONSTRAINT IF EXISTS learning_lessons_status_check;
ALTER TABLE public.learning_lessons
  ADD CONSTRAINT learning_lessons_status_check
  CHECK (status IN ('draft', 'submitted', 'published', 'archived'));

ALTER TABLE public.learning_learners DROP CONSTRAINT IF EXISTS learning_learners_status_check;
ALTER TABLE public.learning_learners
  ADD CONSTRAINT learning_learners_status_check
  CHECK (status IN ('pending_consent', 'active', 'inactive', 'suspended'));

ALTER TABLE public.learning_learners
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS guardian_name text,
  ADD COLUMN IF NOT EXISTS guardian_phone text,
  ADD COLUMN IF NOT EXISTS guardian_email text,
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS consent_recorded_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_withdrawn_at timestamptz;

CREATE OR REPLACE FUNCTION public.learning_enforce_learner_consent()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'active' AND (NEW.consent_recorded_at IS NULL OR NEW.consent_withdrawn_at IS NOT NULL) THEN
    RAISE EXCEPTION 'A learner needs recorded guardian consent before activation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS learning_learners_consent_gate ON public.learning_learners;
CREATE TRIGGER learning_learners_consent_gate
BEFORE INSERT OR UPDATE ON public.learning_learners
FOR EACH ROW EXECUTE FUNCTION public.learning_enforce_learner_consent();

-- ---------------------------------------------------------------------------
-- 2. Terms
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'open', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_on <= ends_on)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_terms TO authenticated;
GRANT ALL ON public.learning_terms TO service_role;
ALTER TABLE public.learning_terms ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.learning_classes
  ADD COLUMN IF NOT EXISTS term_id uuid REFERENCES public.learning_terms(id) ON DELETE SET NULL;

DROP TRIGGER IF EXISTS learning_terms_updated_at ON public.learning_terms;
CREATE TRIGGER learning_terms_updated_at BEFORE UPDATE ON public.learning_terms
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS learning_terms_admin_manage ON public.learning_terms;
CREATE POLICY learning_terms_admin_manage ON public.learning_terms FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());
DROP POLICY IF EXISTS learning_terms_read_members ON public.learning_terms;
CREATE POLICY learning_terms_read_members ON public.learning_terms FOR SELECT TO authenticated
USING (public.learning_has_role('facilitator') OR public.learning_has_role('learner'));

-- ---------------------------------------------------------------------------
-- 3. Programme delivery and learner access helpers
-- A class delivers a lesson when the lesson belongs to that class, or the lesson
-- belongs to a module whose programme matches the class programme.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learning_class_delivers_lesson(_class_id uuid, _lesson_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.learning_lessons le
    JOIN public.learning_classes c ON c.id = _class_id
    LEFT JOIN public.learning_modules m ON m.id = le.module_id
    WHERE le.id = _lesson_id
      AND (
        le.class_id = c.id
        OR (le.module_id IS NOT NULL AND c.program_slug IS NOT NULL AND m.program_slug = c.program_slug)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_can_read_lesson(_lesson_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.learning_lessons le
    JOIN public.learning_enrollments e ON e.status = 'active'
    JOIN public.learning_classes c ON c.id = e.class_id AND c.status = 'active'
    JOIN public.learning_learners l ON l.id = e.learner_id AND l.status = 'active'
    WHERE le.id = _lesson_id
      AND le.status = 'published'
      AND (le.module_id IS NULL OR EXISTS (
        SELECT 1 FROM public.learning_modules m WHERE m.id = le.module_id AND m.status = 'published'
      ))
      AND l.id = public.learning_current_learner_id()
      AND public.learning_class_delivers_lesson(c.id, le.id)
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_staff_can_manage_lesson(_lesson_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_is_admin() OR EXISTS (
    SELECT 1
    FROM public.learning_lessons le
    WHERE le.id = _lesson_id
      AND (
        public.learning_is_module_tutor(le.module_id)
        OR EXISTS (
          SELECT 1 FROM public.learning_classes c
          WHERE public.learning_is_class_facilitator(c.id)
            AND public.learning_class_delivers_lesson(c.id, le.id)
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_facilitator_can_access_lesson(_learner_id uuid, _lesson_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_has_role('facilitator') AND EXISTS (
    SELECT 1
    FROM public.learning_enrollments e
    JOIN public.learning_classes c ON c.id = e.class_id
    JOIN public.learning_facilitators f ON f.id = c.facilitator_id
    WHERE e.learner_id = _learner_id AND e.status = 'active'
      AND f.user_id = auth.uid() AND f.active
      AND public.learning_class_delivers_lesson(c.id, _lesson_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. Lesson publish gate and approval workflow
-- The review and submit RPCs set learning.lesson_workflow for the transaction.
-- Module lessons cannot be published, nor their review fields changed, outside it.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learning_gate_lesson_workflow()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_workflow text := coalesce(current_setting('learning.lesson_workflow', true), '');
BEGIN
  IF NEW.module_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published')
     AND v_workflow <> 'approved' THEN
    RAISE EXCEPTION 'A module lesson can only be published after review approval';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'submitted' OR NEW.approval_status <> 'draft' THEN
      IF v_workflow NOT IN ('submitted', 'approved', 'rejected') THEN
        RAISE EXCEPTION 'Review status is set by the approval workflow';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF (NEW.status = 'submitted' AND OLD.status IS DISTINCT FROM 'submitted')
     OR NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     OR NEW.review_notes IS DISTINCT FROM OLD.review_notes
     OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
    IF v_workflow NOT IN ('submitted', 'approved', 'rejected') THEN
      RAISE EXCEPTION 'Review status is set by the approval workflow';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS learning_lessons_workflow_gate ON public.learning_lessons;
CREATE TRIGGER learning_lessons_workflow_gate
BEFORE INSERT OR UPDATE ON public.learning_lessons
FOR EACH ROW EXECUTE FUNCTION public.learning_gate_lesson_workflow();

CREATE OR REPLACE FUNCTION public.submit_learning_lesson_for_review(_lesson_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_module_id uuid;
  v_created_by uuid;
  v_status text;
  v_approval text;
BEGIN
  SELECT module_id, created_by, status, approval_status
    INTO v_module_id, v_created_by, v_status, v_approval
  FROM public.learning_lessons WHERE id = _lesson_id FOR UPDATE;

  IF v_module_id IS NULL THEN
    RAISE EXCEPTION 'Lesson is not part of a module';
  END IF;
  IF v_created_by IS DISTINCT FROM auth.uid() AND NOT public.learning_is_admin() THEN
    RAISE EXCEPTION 'Only the lesson author or an admin can submit for review';
  END IF;
  IF v_status NOT IN ('draft', 'archived') AND v_approval NOT IN ('rejected') THEN
    RAISE EXCEPTION 'Only draft or rejected lessons can be submitted for review';
  END IF;

  PERFORM set_config('learning.lesson_workflow', 'submitted', true);
  UPDATE public.learning_lessons
    SET approval_status = 'pending_review',
        submitted_at = now(),
        status = 'submitted',
        review_notes = NULL
    WHERE id = _lesson_id;
  PERFORM set_config('learning.lesson_workflow', '', true);

  INSERT INTO public.learning_lesson_approval_history (lesson_id, action, acted_by, notes)
    VALUES (_lesson_id, 'submitted', auth.uid(), NULL);
END;
$$;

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
        review_notes = _notes,
        status = CASE WHEN _decision = 'approved' THEN 'published' ELSE 'draft' END
    WHERE id = _lesson_id;
  PERFORM set_config('learning.lesson_workflow', '', true);

  INSERT INTO public.learning_lesson_approval_history (lesson_id, action, acted_by, notes)
    VALUES (_lesson_id, _decision, auth.uid(), _notes);
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Lesson policies: module lessons reach learners via programme-matched classes
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS learning_lessons_staff_manage ON public.learning_lessons;
DROP POLICY IF EXISTS learning_lessons_read_scoped ON public.learning_lessons;
DROP POLICY IF EXISTS learning_lessons_insert_staff ON public.learning_lessons;
DROP POLICY IF EXISTS learning_lessons_update_staff ON public.learning_lessons;
DROP POLICY IF EXISTS learning_lessons_delete_staff ON public.learning_lessons;

CREATE POLICY learning_lessons_read_scoped ON public.learning_lessons FOR SELECT TO authenticated
USING (
  public.learning_staff_can_manage_lesson(id)
  OR public.learning_is_module_reviewer(module_id)
  OR public.learning_can_read_lesson(id)
);
CREATE POLICY learning_lessons_insert_staff ON public.learning_lessons FOR INSERT TO authenticated
WITH CHECK (
  public.learning_is_admin()
  OR (class_id IS NOT NULL AND public.learning_is_class_facilitator(class_id))
  OR public.learning_is_module_tutor(module_id)
);
CREATE POLICY learning_lessons_update_staff ON public.learning_lessons FOR UPDATE TO authenticated
USING (public.learning_staff_can_manage_lesson(id))
WITH CHECK (
  public.learning_is_admin()
  OR (class_id IS NOT NULL AND public.learning_is_class_facilitator(class_id))
  OR public.learning_is_module_tutor(module_id)
);
CREATE POLICY learning_lessons_delete_staff ON public.learning_lessons FOR DELETE TO authenticated
USING (public.learning_staff_can_manage_lesson(id));

DROP POLICY IF EXISTS learning_modules_learner_read_granted ON public.learning_modules;
CREATE POLICY learning_modules_learner_read_granted ON public.learning_modules FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR EXISTS (
    SELECT 1 FROM public.learning_lessons le
    WHERE le.module_id = learning_modules.id AND public.learning_can_read_lesson(le.id)
  )
);

-- ---------------------------------------------------------------------------
-- 5b. Resource metadata follows the same lesson rules as the lesson itself
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS learning_resources_read_scoped ON public.learning_resources;
CREATE POLICY learning_resources_read_scoped ON public.learning_resources FOR SELECT TO authenticated
USING (
  public.learning_staff_can_manage_lesson(lesson_id)
  OR public.learning_is_module_reviewer((SELECT le.module_id FROM public.learning_lessons le WHERE le.id = lesson_id))
  OR public.learning_can_read_lesson(lesson_id)
);
DROP POLICY IF EXISTS learning_resources_staff_manage ON public.learning_resources;
CREATE POLICY learning_resources_staff_manage ON public.learning_resources FOR ALL TO authenticated
USING (public.learning_staff_can_manage_lesson(lesson_id))
WITH CHECK (public.learning_staff_can_manage_lesson(lesson_id));

-- ---------------------------------------------------------------------------
-- 7. Attendance
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.learning_classes(id) ON DELETE CASCADE,
  learner_id uuid NOT NULL REFERENCES public.learning_learners(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
  notes text,
  recorded_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, learner_id, session_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_attendance TO authenticated;
GRANT ALL ON public.learning_attendance TO service_role;
ALTER TABLE public.learning_attendance ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS learning_attendance_class_date_idx ON public.learning_attendance(class_id, session_date);
CREATE INDEX IF NOT EXISTS learning_attendance_learner_idx ON public.learning_attendance(learner_id);

CREATE OR REPLACE FUNCTION public.learning_validate_attendance()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.learning_enrollments e
    WHERE e.class_id = NEW.class_id AND e.learner_id = NEW.learner_id AND e.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Attendance can only be recorded for learners enrolled in this class';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS learning_attendance_enrolled ON public.learning_attendance;
CREATE TRIGGER learning_attendance_enrolled BEFORE INSERT OR UPDATE ON public.learning_attendance
FOR EACH ROW EXECUTE FUNCTION public.learning_validate_attendance();
DROP TRIGGER IF EXISTS learning_attendance_updated_at ON public.learning_attendance;
CREATE TRIGGER learning_attendance_updated_at BEFORE UPDATE ON public.learning_attendance
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS learning_attendance_admin_manage ON public.learning_attendance;
CREATE POLICY learning_attendance_admin_manage ON public.learning_attendance FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());
DROP POLICY IF EXISTS learning_attendance_facilitator_manage ON public.learning_attendance;
CREATE POLICY learning_attendance_facilitator_manage ON public.learning_attendance FOR ALL TO authenticated
USING (public.learning_is_class_facilitator(class_id))
WITH CHECK (public.learning_is_class_facilitator(class_id));
DROP POLICY IF EXISTS learning_attendance_learner_read_own ON public.learning_attendance;
CREATE POLICY learning_attendance_learner_read_own ON public.learning_attendance FOR SELECT TO authenticated
USING (learner_id = public.learning_current_learner_id());

-- ---------------------------------------------------------------------------
-- 8. Assignments and projects
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.learning_classes(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id) ON DELETE RESTRICT,
  title text NOT NULL,
  instructions text,
  kind text NOT NULL DEFAULT 'assignment' CHECK (kind IN ('assignment', 'project')),
  due_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_assignments TO authenticated;
GRANT ALL ON public.learning_assignments TO service_role;
ALTER TABLE public.learning_assignments ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS learning_assignments_class_idx ON public.learning_assignments(class_id, status);

CREATE OR REPLACE FUNCTION public.learning_validate_assignment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lesson_status text;
BEGIN
  SELECT status INTO v_lesson_status FROM public.learning_lessons WHERE id = NEW.lesson_id;
  IF NOT public.learning_class_delivers_lesson(NEW.class_id, NEW.lesson_id) THEN
    RAISE EXCEPTION 'An assignment must use a lesson delivered by its class';
  END IF;
  IF NEW.status = 'published' AND v_lesson_status <> 'published' THEN
    RAISE EXCEPTION 'Only published lessons can be used for a published assignment';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS learning_assignments_validate ON public.learning_assignments;
CREATE TRIGGER learning_assignments_validate BEFORE INSERT OR UPDATE ON public.learning_assignments
FOR EACH ROW EXECUTE FUNCTION public.learning_validate_assignment();
DROP TRIGGER IF EXISTS learning_assignments_updated_at ON public.learning_assignments;
CREATE TRIGGER learning_assignments_updated_at BEFORE UPDATE ON public.learning_assignments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS learning_assignments_staff_manage ON public.learning_assignments;
CREATE POLICY learning_assignments_staff_manage ON public.learning_assignments FOR ALL TO authenticated
USING (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id))
WITH CHECK (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id));
DROP POLICY IF EXISTS learning_assignments_read_enrolled ON public.learning_assignments;
CREATE POLICY learning_assignments_read_enrolled ON public.learning_assignments FOR SELECT TO authenticated
USING (status = 'published' AND public.learning_is_enrolled_in_class(class_id));

ALTER TABLE public.learning_submissions
  ADD COLUMN IF NOT EXISTS assignment_id uuid REFERENCES public.learning_assignments(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS learning_submissions_assignment_idx ON public.learning_submissions(assignment_id);

CREATE OR REPLACE FUNCTION public.learning_validate_submission_assignment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lesson uuid;
  v_status text;
BEGIN
  IF NEW.assignment_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT lesson_id, status INTO v_lesson, v_status
  FROM public.learning_assignments WHERE id = NEW.assignment_id;
  IF v_lesson IS DISTINCT FROM NEW.lesson_id OR v_status <> 'published' THEN
    RAISE EXCEPTION 'Submissions must target a published assignment lesson';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS learning_submissions_assignment_check ON public.learning_submissions;
CREATE TRIGGER learning_submissions_assignment_check BEFORE INSERT OR UPDATE OF assignment_id, lesson_id
ON public.learning_submissions FOR EACH ROW EXECUTE FUNCTION public.learning_validate_submission_assignment();

DROP POLICY IF EXISTS learning_submissions_learner_insert ON public.learning_submissions;
CREATE POLICY learning_submissions_learner_insert ON public.learning_submissions FOR INSERT TO authenticated
WITH CHECK (
  learner_id = public.learning_current_learner_id()
  AND status = 'submitted'
  AND facilitator_feedback IS NULL
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND public.learning_can_read_lesson(lesson_id)
);

-- ---------------------------------------------------------------------------
-- 9. Resource files live under their lesson: resources/<lesson_id>/<file>
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learning_can_read_object(_path text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_is_admin()
    OR EXISTS (
      SELECT 1 FROM public.learning_resources r
      WHERE r.storage_key = _path
        AND (public.learning_staff_can_manage_lesson(r.lesson_id) OR public.learning_can_read_lesson(r.lesson_id))
    )
    OR EXISTS (
      SELECT 1 FROM public.learning_submissions s
      WHERE s.storage_key = _path
        AND (s.learner_id = public.learning_current_learner_id()
          OR public.learning_facilitator_can_access_lesson(s.learner_id, s.lesson_id))
    )
    OR EXISTS (
      SELECT 1 FROM public.learning_portfolio_items p
      WHERE p.storage_key = _path
        AND (p.learner_id = public.learning_current_learner_id()
          OR public.learning_facilitator_can_access_learner(p.learner_id))
    );
$$;

CREATE OR REPLACE FUNCTION public.learning_can_upload_object(_path text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_area text := split_part(_path, '/', 1);
  v_id uuid := public.learning_try_uuid(split_part(_path, '/', 2));
BEGIN
  IF public.learning_is_admin() THEN RETURN true; END IF;
  IF v_id IS NULL THEN RETURN false; END IF;
  IF v_area = 'resources' THEN
    RETURN public.learning_staff_can_manage_lesson(v_id);
  ELSIF v_area = 'submissions' OR v_area = 'portfolios' THEN
    RETURN public.learning_current_learner_id() = v_id;
  END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_can_manage_object(_path text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_area text := split_part(_path, '/', 1);
  v_id uuid := public.learning_try_uuid(split_part(_path, '/', 2));
BEGIN
  IF public.learning_is_admin() THEN RETURN true; END IF;
  IF v_area = 'resources' AND v_id IS NOT NULL THEN
    RETURN public.learning_staff_can_manage_lesson(v_id);
  END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_validate_private_file_key()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_owner_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'learning_resources' THEN
    IF split_part(NEW.storage_key, '/', 1) <> 'resources'
       OR public.learning_try_uuid(split_part(NEW.storage_key, '/', 2)) IS DISTINCT FROM NEW.lesson_id THEN
      RAISE EXCEPTION 'Resource files must be stored under their lesson';
    END IF;
  ELSIF TG_TABLE_NAME = 'learning_submissions' AND NEW.storage_key IS NOT NULL THEN
    v_owner_id := public.learning_try_uuid(split_part(NEW.storage_key, '/', 2));
    IF split_part(NEW.storage_key, '/', 1) <> 'submissions' OR v_owner_id IS DISTINCT FROM NEW.learner_id THEN
      RAISE EXCEPTION 'Submission files must be stored in the learner’s private folder';
    END IF;
  ELSIF TG_TABLE_NAME = 'learning_portfolio_items' AND NEW.storage_key IS NOT NULL THEN
    v_owner_id := public.learning_try_uuid(split_part(NEW.storage_key, '/', 2));
    IF split_part(NEW.storage_key, '/', 1) <> 'portfolios' OR v_owner_id IS DISTINCT FROM NEW.learner_id THEN
      RAISE EXCEPTION 'Portfolio files must be stored in the learner’s private folder';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 10. Grants for new helper functions
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.learning_class_delivers_lesson(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_staff_can_manage_lesson(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.learning_class_delivers_lesson(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.learning_staff_can_manage_lesson(uuid) TO authenticated, service_role;
