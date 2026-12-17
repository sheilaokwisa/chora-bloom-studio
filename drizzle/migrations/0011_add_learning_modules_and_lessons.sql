-- Module-based reconciliation step 1: modules, lesson approval workflow,
-- tutor/reviewer assignments and launch controls.
-- Uses IF NOT EXISTS / DROP IF EXISTS so it is safe to re-run against a
-- partially migrated Lovable Cloud database.

-- ---------------------------------------------------------------------------
-- Launch controls
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_launch_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  learner_signin_enabled boolean NOT NULL DEFAULT false,
  approval_reference text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_launch_settings TO authenticated;
GRANT ALL ON public.learning_launch_settings TO service_role;
ALTER TABLE public.learning_launch_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS learning_launch_settings_admin_manage ON public.learning_launch_settings;
CREATE POLICY learning_launch_settings_admin_manage ON public.learning_launch_settings FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP TRIGGER IF EXISTS learning_launch_settings_updated_at ON public.learning_launch_settings;
CREATE TRIGGER learning_launch_settings_updated_at
BEFORE UPDATE ON public.learning_launch_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.learning_launch_settings (id, learner_signin_enabled)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Modules
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  program_slug text REFERENCES public.programs(slug) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  price_kes integer,
  currency text NOT NULL DEFAULT 'KES',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_modules TO authenticated;
GRANT ALL ON public.learning_modules TO service_role;
ALTER TABLE public.learning_modules ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS learning_modules_updated_at ON public.learning_modules;
CREATE TRIGGER learning_modules_updated_at
BEFORE UPDATE ON public.learning_modules
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- Tutor / reviewer assignments
-- A staff member may be a tutor, a reviewer, or both for a module.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_module_tutor_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.learning_modules(id) ON DELETE CASCADE,
  tutor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'tutor' CHECK (role IN ('tutor', 'reviewer', 'both')),
  assigned_by uuid NOT NULL REFERENCES auth.users(id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (module_id, tutor_user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_module_tutor_assignments TO authenticated;
GRANT ALL ON public.learning_module_tutor_assignments TO service_role;
ALTER TABLE public.learning_module_tutor_assignments ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Lesson approval audit trail
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_lesson_approval_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('submitted', 'approved', 'rejected', 'revised')),
  notes text,
  acted_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.learning_lesson_approval_history TO authenticated;
GRANT ALL ON public.learning_lesson_approval_history TO service_role;
ALTER TABLE public.learning_lesson_approval_history ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Extend learning_lessons for module-based approval workflow
-- ---------------------------------------------------------------------------
ALTER TABLE public.learning_lessons
  ADD COLUMN IF NOT EXISTS module_id uuid REFERENCES public.learning_modules(id),
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'draft'
    CHECK (approval_status IN ('draft', 'pending_review', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.learning_facilitators(id),
  ADD COLUMN IF NOT EXISTS review_notes text;

ALTER TABLE public.learning_lessons ALTER COLUMN class_id DROP NOT NULL;

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learning_is_module_tutor(_module_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_module_tutor_assignments a
    WHERE a.module_id = _module_id AND a.tutor_user_id = auth.uid()
      AND a.role IN ('tutor', 'both')
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_is_module_reviewer(_module_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_module_tutor_assignments a
    WHERE a.module_id = _module_id AND a.tutor_user_id = auth.uid()
      AND a.role IN ('reviewer', 'both')
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_can_read_module(_module_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_is_admin()
    OR public.learning_is_module_tutor(_module_id)
    OR public.learning_is_module_reviewer(_module_id)
    OR EXISTS (
      SELECT 1 FROM public.learning_lessons le
      WHERE le.module_id = _module_id AND le.status = 'published'
        AND public.learning_is_enrolled_in_class(le.class_id)
    );
$$;

CREATE OR REPLACE FUNCTION public.submit_learning_lesson_for_review(_lesson_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_module_id uuid;
  v_created_by uuid;
BEGIN
  SELECT module_id, created_by INTO v_module_id, v_created_by
  FROM public.learning_lessons WHERE id = _lesson_id;

  IF v_module_id IS NULL THEN
    RAISE EXCEPTION 'Lesson is not part of a module';
  END IF;

  IF v_created_by IS DISTINCT FROM auth.uid() AND NOT public.learning_is_admin() THEN
    RAISE EXCEPTION 'Only the lesson author or an admin can submit for review';
  END IF;

  UPDATE public.learning_lessons
    SET approval_status = 'pending_review',
        submitted_at = now(),
        status = 'submitted'
    WHERE id = _lesson_id;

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
  v_reviewer_facilitator_id uuid;
BEGIN
  IF _decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  SELECT module_id, created_by INTO v_module_id, v_created_by
  FROM public.learning_lessons WHERE id = _lesson_id;

  IF v_module_id IS NULL THEN
    RAISE EXCEPTION 'Lesson is not part of a module';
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

  UPDATE public.learning_lessons
    SET approval_status = _decision,
        reviewed_at = now(),
        reviewed_by = v_reviewer_facilitator_id,
        review_notes = _notes,
        status = CASE WHEN _decision = 'approved' THEN 'published' ELSE status END
    WHERE id = _lesson_id;

  INSERT INTO public.learning_lesson_approval_history (lesson_id, action, acted_by, notes)
    VALUES (_lesson_id, _decision, auth.uid(), _notes);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.learning_is_module_tutor(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_is_module_reviewer(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_can_read_module(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_learning_lesson_for_review(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.review_learning_lesson(uuid, text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.learning_is_module_tutor(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.learning_is_module_reviewer(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.learning_can_read_module(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_learning_lesson_for_review(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.review_learning_lesson(uuid, text, text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RLS policies
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS learning_modules_admin_manage ON public.learning_modules;
CREATE POLICY learning_modules_admin_manage ON public.learning_modules FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS learning_modules_staff_read_assigned ON public.learning_modules;
CREATE POLICY learning_modules_staff_read_assigned ON public.learning_modules FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR public.learning_is_module_tutor(id)
  OR public.learning_is_module_reviewer(id)
);

DROP POLICY IF EXISTS learning_modules_learner_read_granted ON public.learning_modules;
CREATE POLICY learning_modules_learner_read_granted ON public.learning_modules FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR EXISTS (
    SELECT 1 FROM public.learning_lessons le
    WHERE le.module_id = id AND le.status = 'published'
      AND public.learning_is_enrolled_in_class(le.class_id)
  )
);

DROP POLICY IF EXISTS learning_tutor_assignments_admin_manage ON public.learning_module_tutor_assignments;
CREATE POLICY learning_tutor_assignments_admin_manage ON public.learning_module_tutor_assignments FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS learning_tutor_assignments_read_own ON public.learning_module_tutor_assignments;
CREATE POLICY learning_tutor_assignments_read_own ON public.learning_module_tutor_assignments FOR SELECT TO authenticated
USING (public.learning_is_admin() OR tutor_user_id = auth.uid());

DROP POLICY IF EXISTS learning_approval_history_read_scoped ON public.learning_lesson_approval_history;
CREATE POLICY learning_approval_history_read_scoped ON public.learning_lesson_approval_history FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR EXISTS (
    SELECT 1 FROM public.learning_lessons le
    WHERE le.id = learning_lesson_approval_history.lesson_id
      AND (public.learning_is_module_tutor(le.module_id) OR public.learning_is_module_reviewer(le.module_id))
  )
);

DROP POLICY IF EXISTS learning_approval_history_admin_insert ON public.learning_lesson_approval_history;
CREATE POLICY learning_approval_history_admin_insert ON public.learning_lesson_approval_history FOR INSERT TO authenticated
WITH CHECK (public.learning_is_admin());

-- Update learning_lessons policies to include module-based access.
DROP POLICY IF EXISTS learning_lessons_read_scoped ON public.learning_lessons;
CREATE POLICY learning_lessons_read_scoped ON public.learning_lessons FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR public.learning_is_class_facilitator(class_id)
  OR (status = 'published' AND public.learning_is_enrolled_in_class(class_id))
  OR public.learning_is_module_tutor(module_id)
  OR public.learning_is_module_reviewer(module_id)
);

DROP POLICY IF EXISTS learning_lessons_staff_manage ON public.learning_lessons;
CREATE POLICY learning_lessons_staff_manage ON public.learning_lessons FOR ALL TO authenticated
USING (
  public.learning_is_admin()
  OR public.learning_is_class_facilitator(class_id)
  OR public.learning_is_module_tutor(module_id)
)
WITH CHECK (
  public.learning_is_admin()
  OR public.learning_is_class_facilitator(class_id)
  OR public.learning_is_module_tutor(module_id)
);
