CREATE TABLE public.learning_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('learner', 'facilitator')),
  assigned_by uuid NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_roles TO authenticated;
GRANT ALL ON public.learning_roles TO service_role;
ALTER TABLE public.learning_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_schools TO authenticated;
GRANT ALL ON public.learning_schools TO service_role;
ALTER TABLE public.learning_schools ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_facilitators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  display_name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_facilitators TO authenticated;
GRANT ALL ON public.learning_facilitators TO service_role;
ALTER TABLE public.learning_facilitators ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_learners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE,
  learner_code text NOT NULL UNIQUE,
  display_name text NOT NULL,
  school_id uuid NOT NULL REFERENCES public.learning_schools(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_learners TO authenticated;
GRANT ALL ON public.learning_learners TO service_role;
ALTER TABLE public.learning_learners ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.learning_schools(id),
  facilitator_id uuid NOT NULL REFERENCES public.learning_facilitators(id),
  program_slug text REFERENCES public.programs(slug) ON DELETE SET NULL,
  name text NOT NULL,
  term_label text NOT NULL,
  starts_on date,
  ends_on date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_classes TO authenticated;
GRANT ALL ON public.learning_classes TO service_role;
ALTER TABLE public.learning_classes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.learning_learners(id),
  class_id uuid NOT NULL REFERENCES public.learning_classes(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'completed')),
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, class_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_enrollments TO authenticated;
GRANT ALL ON public.learning_enrollments TO service_role;
ALTER TABLE public.learning_enrollments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.learning_classes(id),
  title text NOT NULL,
  content text,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_lessons TO authenticated;
GRANT ALL ON public.learning_lessons TO service_role;
ALTER TABLE public.learning_lessons ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id),
  title text NOT NULL,
  storage_key text NOT NULL UNIQUE,
  media_type text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_resources TO authenticated;
GRANT ALL ON public.learning_resources TO service_role;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.learning_learners(id),
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id),
  body_text text,
  storage_key text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'needs_revision', 'reviewed')),
  facilitator_feedback text,
  reviewed_by uuid REFERENCES public.learning_facilitators(id),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (body_text IS NOT NULL OR storage_key IS NOT NULL)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_submissions TO authenticated;
GRANT ALL ON public.learning_submissions TO service_role;
ALTER TABLE public.learning_submissions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.learning_learners(id),
  submission_id uuid REFERENCES public.learning_submissions(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  storage_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_portfolio_items TO authenticated;
GRANT ALL ON public.learning_portfolio_items TO service_role;
ALTER TABLE public.learning_portfolio_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.learning_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.learning_learners(id),
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id),
  progress_state text NOT NULL DEFAULT 'not_started' CHECK (progress_state IN ('not_started', 'in_progress', 'completed')),
  facilitator_notes text,
  recorded_by uuid REFERENCES public.learning_facilitators(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, lesson_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_progress TO authenticated;
GRANT ALL ON public.learning_progress TO service_role;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;

CREATE INDEX learning_learners_school_idx ON public.learning_learners(school_id);
CREATE INDEX learning_classes_school_idx ON public.learning_classes(school_id);
CREATE INDEX learning_classes_facilitator_idx ON public.learning_classes(facilitator_id);
CREATE INDEX learning_classes_program_idx ON public.learning_classes(program_slug);
CREATE INDEX learning_enrollments_class_idx ON public.learning_enrollments(class_id, status);
CREATE INDEX learning_lessons_class_idx ON public.learning_lessons(class_id, status);
CREATE INDEX learning_resources_lesson_idx ON public.learning_resources(lesson_id);
CREATE INDEX learning_submissions_learner_idx ON public.learning_submissions(learner_id, status);
CREATE INDEX learning_submissions_lesson_idx ON public.learning_submissions(lesson_id);
CREATE INDEX learning_portfolio_items_learner_idx ON public.learning_portfolio_items(learner_id);
CREATE INDEX learning_progress_learner_idx ON public.learning_progress(learner_id);

CREATE OR REPLACE FUNCTION public.learning_has_role(_role text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_roles r
    WHERE r.user_id = auth.uid() AND r.role = _role
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false)
     AND NOT public.learning_has_role('learner');
$$;

CREATE OR REPLACE FUNCTION public.learning_current_learner_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT l.id FROM public.learning_learners l
  WHERE l.auth_user_id = auth.uid()
    AND l.status = 'active'
    AND public.learning_has_role('learner')
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.learning_is_class_facilitator(_class_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_has_role('facilitator') AND EXISTS (
    SELECT 1 FROM public.learning_classes c
    JOIN public.learning_facilitators f ON f.id = c.facilitator_id
    WHERE c.id = _class_id AND f.user_id = auth.uid() AND f.active
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_is_enrolled_in_class(_class_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_enrollments e
    JOIN public.learning_learners l ON l.id = e.learner_id
    JOIN public.learning_classes c ON c.id = e.class_id
    WHERE l.id = public.learning_current_learner_id()
      AND e.class_id = _class_id AND e.status = 'active'
      AND l.status = 'active' AND c.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_facilitator_can_access_learner(_learner_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_has_role('facilitator') AND EXISTS (
    SELECT 1 FROM public.learning_enrollments e
    JOIN public.learning_classes c ON c.id = e.class_id
    JOIN public.learning_facilitators f ON f.id = c.facilitator_id
    WHERE e.learner_id = _learner_id AND e.status = 'active'
      AND f.user_id = auth.uid() AND f.active
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_facilitator_can_access_lesson(_learner_id uuid, _lesson_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_has_role('facilitator') AND EXISTS (
    SELECT 1 FROM public.learning_enrollments e
    JOIN public.learning_classes c ON c.id = e.class_id
    JOIN public.learning_facilitators f ON f.id = c.facilitator_id
    JOIN public.learning_lessons le ON le.class_id = c.id
    WHERE e.learner_id = _learner_id AND e.status = 'active'
      AND le.id = _lesson_id AND f.user_id = auth.uid() AND f.active
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_can_read_lesson(_lesson_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.learning_lessons le
    WHERE le.id = _lesson_id AND le.status = 'published'
      AND public.learning_is_enrolled_in_class(le.class_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.learning_try_uuid(_value text)
RETURNS uuid
LANGUAGE plpgsql IMMUTABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN _value::uuid;
EXCEPTION WHEN invalid_text_representation THEN
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_can_read_object(_path text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.learning_is_admin()
    OR EXISTS (
      SELECT 1 FROM public.learning_resources r
      JOIN public.learning_lessons le ON le.id = r.lesson_id
      WHERE r.storage_key = _path
        AND (public.learning_is_class_facilitator(le.class_id)
          OR (le.status = 'published' AND public.learning_is_enrolled_in_class(le.class_id)))
    )
    OR EXISTS (
      SELECT 1 FROM public.learning_submissions s
      JOIN public.learning_lessons le ON le.id = s.lesson_id
      WHERE s.storage_key = _path
        AND (s.learner_id = public.learning_current_learner_id()
          OR public.learning_facilitator_can_access_lesson(s.learner_id, le.id))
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
    RETURN public.learning_is_class_facilitator(v_id);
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
    RETURN public.learning_is_class_facilitator(v_id);
  END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_validate_enrollment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_school_id uuid;
  v_learner_school_id uuid;
  v_class_status text;
  v_learner_status text;
BEGIN
  SELECT school_id, status INTO v_school_id, v_class_status
  FROM public.learning_classes WHERE id = NEW.class_id;
  SELECT school_id, status INTO v_learner_school_id, v_learner_status
  FROM public.learning_learners WHERE id = NEW.learner_id;
  IF v_school_id IS NULL OR v_learner_school_id IS NULL OR v_school_id <> v_learner_school_id THEN
    RAISE EXCEPTION 'Learner and class must belong to the same school';
  END IF;
  IF NEW.status = 'active' AND (v_class_status <> 'active' OR v_learner_status <> 'active') THEN
    RAISE EXCEPTION 'Only active learners can enroll in active classes';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_protect_learner_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.learning_is_admin() THEN RETURN NEW; END IF;
  IF public.learning_has_role('facilitator')
     AND public.learning_facilitator_can_access_learner(OLD.id) THEN
    IF NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id
       OR NEW.learner_code IS DISTINCT FROM OLD.learner_code
       OR NEW.school_id IS DISTINCT FROM OLD.school_id
       OR NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Facilitators may only update learner display details';
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Only an assigned facilitator or administrator can update this learner';
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_protect_class_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.learning_is_admin() THEN RETURN NEW; END IF;
  IF public.learning_has_role('facilitator')
     AND public.learning_is_class_facilitator(OLD.id) THEN
    IF NEW.school_id IS DISTINCT FROM OLD.school_id
       OR NEW.facilitator_id IS DISTINCT FROM OLD.facilitator_id
       OR NEW.program_slug IS DISTINCT FROM OLD.program_slug THEN
      RAISE EXCEPTION 'Facilitators cannot reassign a class to another school, facilitator, or programme';
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Only the assigned facilitator or an administrator can update this class';
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_protect_submission_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lesson_class uuid;
  v_facilitator_id uuid;
BEGIN
  IF public.learning_is_admin() THEN RETURN NEW; END IF;
  IF public.learning_has_role('learner') THEN
    IF OLD.status <> 'needs_revision' OR NEW.status <> 'submitted'
       OR NEW.learner_id IS DISTINCT FROM OLD.learner_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
       OR NEW.facilitator_feedback IS DISTINCT FROM OLD.facilitator_feedback
       OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
      RAISE EXCEPTION 'Learners may only resubmit their own work when revisions are requested';
    END IF;
    RETURN NEW;
  END IF;
  IF public.learning_has_role('facilitator') THEN
    SELECT class_id INTO v_lesson_class FROM public.learning_lessons WHERE id = NEW.lesson_id;
    IF NOT public.learning_facilitator_can_access_lesson(OLD.learner_id, NEW.lesson_id)
       OR NEW.learner_id IS DISTINCT FROM OLD.learner_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
       OR NEW.body_text IS DISTINCT FROM OLD.body_text
       OR NEW.storage_key IS DISTINCT FROM OLD.storage_key
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
       OR NEW.status NOT IN ('needs_revision', 'reviewed') THEN
      RAISE EXCEPTION 'Facilitators may only review work from their assigned classes';
    END IF;
    SELECT f.id INTO v_facilitator_id FROM public.learning_facilitators f WHERE f.user_id = auth.uid();
    NEW.reviewed_by := v_facilitator_id;
    NEW.reviewed_at := now();
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Only an assigned facilitator or administrator can review submissions';
END;
$$;

CREATE OR REPLACE FUNCTION public.learning_validate_private_file_key()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_owner_id uuid;
  v_class_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'learning_resources' THEN
    v_class_id := public.learning_try_uuid(split_part(NEW.storage_key, '/', 2));
    IF split_part(NEW.storage_key, '/', 1) <> 'resources' OR v_class_id IS NULL
       OR NOT EXISTS (
         SELECT 1 FROM public.learning_lessons le
         WHERE le.id = NEW.lesson_id AND le.class_id = v_class_id
       ) THEN
      RAISE EXCEPTION 'Resource files must be stored under their assigned class';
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

CREATE TRIGGER learning_enrollments_school_match
BEFORE INSERT OR UPDATE ON public.learning_enrollments
FOR EACH ROW EXECUTE FUNCTION public.learning_validate_enrollment();
CREATE TRIGGER learning_learners_protect_identity
BEFORE UPDATE ON public.learning_learners
FOR EACH ROW EXECUTE FUNCTION public.learning_protect_learner_update();
CREATE TRIGGER learning_classes_protect_assignment
BEFORE UPDATE ON public.learning_classes
FOR EACH ROW EXECUTE FUNCTION public.learning_protect_class_update();
CREATE TRIGGER learning_submissions_protect_review
BEFORE UPDATE ON public.learning_submissions
FOR EACH ROW EXECUTE FUNCTION public.learning_protect_submission_update();
CREATE TRIGGER learning_resources_file_key
BEFORE INSERT OR UPDATE OF storage_key, lesson_id ON public.learning_resources
FOR EACH ROW EXECUTE FUNCTION public.learning_validate_private_file_key();
CREATE TRIGGER learning_submissions_file_key
BEFORE INSERT OR UPDATE OF storage_key, learner_id ON public.learning_submissions
FOR EACH ROW EXECUTE FUNCTION public.learning_validate_private_file_key();
CREATE TRIGGER learning_portfolio_file_key
BEFORE INSERT OR UPDATE OF storage_key, learner_id ON public.learning_portfolio_items
FOR EACH ROW EXECUTE FUNCTION public.learning_validate_private_file_key();

CREATE TRIGGER learning_schools_updated_at BEFORE UPDATE ON public.learning_schools FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_facilitators_updated_at BEFORE UPDATE ON public.learning_facilitators FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_learners_updated_at BEFORE UPDATE ON public.learning_learners FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_classes_updated_at BEFORE UPDATE ON public.learning_classes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_lessons_updated_at BEFORE UPDATE ON public.learning_lessons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_resources_updated_at BEFORE UPDATE ON public.learning_resources FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_submissions_updated_at BEFORE UPDATE ON public.learning_submissions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_portfolio_items_updated_at BEFORE UPDATE ON public.learning_portfolio_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER learning_progress_updated_at BEFORE UPDATE ON public.learning_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

REVOKE ALL ON FUNCTION public.learning_has_role(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_current_learner_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_is_class_facilitator(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_is_enrolled_in_class(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_facilitator_can_access_learner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_facilitator_can_access_lesson(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_can_read_lesson(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_can_read_object(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_can_upload_object(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.learning_can_manage_object(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.learning_has_role(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_current_learner_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_is_class_facilitator(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_is_enrolled_in_class(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_facilitator_can_access_learner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_facilitator_can_access_lesson(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_can_read_lesson(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_can_read_object(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_can_upload_object(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.learning_can_manage_object(text) TO authenticated;

CREATE POLICY learning_roles_read_self_or_admin ON public.learning_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.learning_is_admin());
CREATE POLICY learning_roles_admin_manage ON public.learning_roles FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

CREATE POLICY learning_schools_read_assigned ON public.learning_schools FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR EXISTS (SELECT 1 FROM public.learning_learners l WHERE l.school_id = id AND l.auth_user_id = auth.uid() AND l.status = 'active' AND public.learning_has_role('learner'))
  OR EXISTS (SELECT 1 FROM public.learning_classes c WHERE c.school_id = id AND public.learning_is_class_facilitator(c.id))
);
CREATE POLICY learning_schools_admin_manage ON public.learning_schools FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

CREATE POLICY learning_facilitators_read_assigned ON public.learning_facilitators FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR (user_id = auth.uid() AND public.learning_has_role('facilitator'))
  OR EXISTS (SELECT 1 FROM public.learning_classes c WHERE c.facilitator_id = id AND public.learning_is_enrolled_in_class(c.id))
);
CREATE POLICY learning_facilitators_admin_manage ON public.learning_facilitators FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

CREATE POLICY learning_learners_read_scoped ON public.learning_learners FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR (auth_user_id = auth.uid() AND public.learning_has_role('learner'))
  OR public.learning_facilitator_can_access_learner(id)
);
CREATE POLICY learning_learners_admin_insert ON public.learning_learners FOR INSERT TO authenticated
WITH CHECK (public.learning_is_admin());
CREATE POLICY learning_learners_scoped_update ON public.learning_learners FOR UPDATE TO authenticated
USING (public.learning_is_admin() OR public.learning_facilitator_can_access_learner(id))
WITH CHECK (public.learning_is_admin() OR public.learning_facilitator_can_access_learner(id));
CREATE POLICY learning_learners_admin_delete ON public.learning_learners FOR DELETE TO authenticated
USING (public.learning_is_admin());

CREATE POLICY learning_classes_read_assigned ON public.learning_classes FOR SELECT TO authenticated
USING (public.learning_is_admin() OR public.learning_is_class_facilitator(id) OR public.learning_is_enrolled_in_class(id));
CREATE POLICY learning_classes_admin_insert ON public.learning_classes FOR INSERT TO authenticated
WITH CHECK (public.learning_is_admin());
CREATE POLICY learning_classes_scoped_update ON public.learning_classes FOR UPDATE TO authenticated
USING (public.learning_is_admin() OR public.learning_is_class_facilitator(id))
WITH CHECK (public.learning_is_admin() OR public.learning_is_class_facilitator(id));
CREATE POLICY learning_classes_admin_delete ON public.learning_classes FOR DELETE TO authenticated
USING (public.learning_is_admin());

CREATE POLICY learning_enrollments_read_scoped ON public.learning_enrollments FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR public.learning_is_class_facilitator(class_id)
  OR learner_id = public.learning_current_learner_id()
);
CREATE POLICY learning_enrollments_scoped_insert ON public.learning_enrollments FOR INSERT TO authenticated
WITH CHECK (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id));
CREATE POLICY learning_enrollments_scoped_update ON public.learning_enrollments FOR UPDATE TO authenticated
USING (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id))
WITH CHECK (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id));
CREATE POLICY learning_enrollments_scoped_delete ON public.learning_enrollments FOR DELETE TO authenticated
USING (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id));

CREATE POLICY learning_lessons_read_scoped ON public.learning_lessons FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR public.learning_is_class_facilitator(class_id)
  OR (status = 'published' AND public.learning_is_enrolled_in_class(class_id))
);
CREATE POLICY learning_lessons_staff_manage ON public.learning_lessons FOR ALL TO authenticated
USING (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id))
WITH CHECK (public.learning_is_admin() OR public.learning_is_class_facilitator(class_id));

CREATE POLICY learning_resources_read_scoped ON public.learning_resources FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR EXISTS (SELECT 1 FROM public.learning_lessons le WHERE le.id = lesson_id AND public.learning_is_class_facilitator(le.class_id))
  OR public.learning_can_read_lesson(lesson_id)
);
CREATE POLICY learning_resources_staff_manage ON public.learning_resources FOR ALL TO authenticated
USING (public.learning_is_admin() OR EXISTS (SELECT 1 FROM public.learning_lessons le WHERE le.id = lesson_id AND public.learning_is_class_facilitator(le.class_id)))
WITH CHECK (public.learning_is_admin() OR EXISTS (SELECT 1 FROM public.learning_lessons le WHERE le.id = lesson_id AND public.learning_is_class_facilitator(le.class_id)));

CREATE POLICY learning_submissions_read_scoped ON public.learning_submissions FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR learner_id = public.learning_current_learner_id()
  OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id)
);
CREATE POLICY learning_submissions_learner_insert ON public.learning_submissions FOR INSERT TO authenticated
WITH CHECK (
  learner_id = public.learning_current_learner_id()
  AND status = 'submitted'
  AND facilitator_feedback IS NULL
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND EXISTS (
    SELECT 1 FROM public.learning_lessons le
    WHERE le.id = lesson_id AND le.status = 'published'
      AND public.learning_is_enrolled_in_class(le.class_id)
  )
);
CREATE POLICY learning_submissions_learner_resubmit ON public.learning_submissions FOR UPDATE TO authenticated
USING (learner_id = public.learning_current_learner_id() AND status = 'needs_revision')
WITH CHECK (learner_id = public.learning_current_learner_id() AND status = 'submitted');
CREATE POLICY learning_submissions_staff_review ON public.learning_submissions FOR UPDATE TO authenticated
USING (public.learning_is_admin() OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id))
WITH CHECK (public.learning_is_admin() OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id));
CREATE POLICY learning_submissions_admin_delete ON public.learning_submissions FOR DELETE TO authenticated
USING (public.learning_is_admin());

CREATE POLICY learning_portfolio_read_scoped ON public.learning_portfolio_items FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR learner_id = public.learning_current_learner_id()
  OR public.learning_facilitator_can_access_learner(learner_id)
);
CREATE POLICY learning_portfolio_learner_insert ON public.learning_portfolio_items FOR INSERT TO authenticated
WITH CHECK (learner_id = public.learning_current_learner_id());
CREATE POLICY learning_portfolio_scoped_update ON public.learning_portfolio_items FOR UPDATE TO authenticated
USING (public.learning_is_admin() OR learner_id = public.learning_current_learner_id())
WITH CHECK (public.learning_is_admin() OR learner_id = public.learning_current_learner_id());
CREATE POLICY learning_portfolio_scoped_delete ON public.learning_portfolio_items FOR DELETE TO authenticated
USING (public.learning_is_admin() OR learner_id = public.learning_current_learner_id());

CREATE POLICY learning_progress_read_scoped ON public.learning_progress FOR SELECT TO authenticated
USING (
  public.learning_is_admin()
  OR learner_id = public.learning_current_learner_id()
  OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id)
);
CREATE POLICY learning_progress_staff_insert ON public.learning_progress FOR INSERT TO authenticated
WITH CHECK (public.learning_is_admin() OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id));
CREATE POLICY learning_progress_staff_update ON public.learning_progress FOR UPDATE TO authenticated
USING (public.learning_is_admin() OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id))
WITH CHECK (public.learning_is_admin() OR public.learning_facilitator_can_access_lesson(learner_id, lesson_id));
CREATE POLICY learning_progress_admin_delete ON public.learning_progress FOR DELETE TO authenticated
USING (public.learning_is_admin());

CREATE POLICY learning_hub_storage_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'learning-hub' AND public.learning_can_read_object(name));
CREATE POLICY learning_hub_storage_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'learning-hub' AND public.learning_can_upload_object(name));
CREATE POLICY learning_hub_storage_update ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'learning-hub' AND public.learning_can_manage_object(name))
WITH CHECK (bucket_id = 'learning-hub' AND public.learning_can_manage_object(name));
CREATE POLICY learning_hub_storage_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'learning-hub' AND public.learning_can_manage_object(name));

CREATE POLICY marketplace_no_learner_sessions ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated
USING (bucket_id <> 'marketplace' OR NOT public.learning_has_role('learner'))
WITH CHECK (bucket_id <> 'marketplace' OR NOT public.learning_has_role('learner'));

DROP POLICY IF EXISTS "Categories: public read active" ON public.marketplace_categories;
CREATE POLICY "Categories: public read active" ON public.marketplace_categories FOR SELECT TO anon USING (active);
CREATE POLICY "Categories: authenticated non-learners read active" ON public.marketplace_categories FOR SELECT TO authenticated
USING (active AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Categories: admin all" ON public.marketplace_categories;
CREATE POLICY "Categories: admin all" ON public.marketplace_categories FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS "Creators: public read approved" ON public.creator_profiles;
CREATE POLICY "Creators: public read approved" ON public.creator_profiles FOR SELECT TO anon USING (status = 'approved');
CREATE POLICY "Creators: authenticated non-learners read approved" ON public.creator_profiles FOR SELECT TO authenticated
USING (status = 'approved' AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Creators: guardian read own" ON public.creator_profiles;
CREATE POLICY "Creators: guardian read own" ON public.creator_profiles FOR SELECT TO authenticated
USING (guardian_id = auth.uid() AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Creators: guardian insert own" ON public.creator_profiles;
CREATE POLICY "Creators: guardian insert own" ON public.creator_profiles FOR INSERT TO authenticated
WITH CHECK (guardian_id = auth.uid() AND status = 'pending' AND moderation_note IS NULL AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Creators: guardian update own" ON public.creator_profiles;
CREATE POLICY "Creators: guardian update own" ON public.creator_profiles FOR UPDATE TO authenticated
USING (guardian_id = auth.uid() AND NOT public.learning_has_role('learner'))
WITH CHECK (guardian_id = auth.uid() AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Creators: admin all" ON public.creator_profiles;
CREATE POLICY "Creators: admin all" ON public.creator_profiles FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS "Products: public read approved" ON public.marketplace_products;
CREATE POLICY "Products: public read approved" ON public.marketplace_products FOR SELECT TO anon
USING (
  status = 'approved'
  AND ((category_id IS NULL) OR EXISTS (
    SELECT 1 FROM public.marketplace_categories c
    WHERE c.id = marketplace_products.category_id AND c.active AND c.status = 'available'
  ))
);
CREATE POLICY "Products: authenticated non-learners read approved" ON public.marketplace_products FOR SELECT TO authenticated
USING (
  status = 'approved' AND NOT public.learning_has_role('learner')
  AND ((category_id IS NULL) OR EXISTS (
    SELECT 1 FROM public.marketplace_categories c
    WHERE c.id = marketplace_products.category_id AND c.active AND c.status = 'available'
  ))
);
DROP POLICY IF EXISTS "Products: guardian read own" ON public.marketplace_products;
CREATE POLICY "Products: guardian read own" ON public.marketplace_products FOR SELECT TO authenticated
USING (
  NOT public.learning_has_role('learner')
  AND EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid())
);
DROP POLICY IF EXISTS "Products: guardian insert own" ON public.marketplace_products;
CREATE POLICY "Products: guardian insert own" ON public.marketplace_products FOR INSERT TO authenticated
WITH CHECK (
  NOT public.learning_has_role('learner')
  AND status IN ('draft', 'pending') AND approved_at IS NULL AND rejection_reason IS NULL
  AND EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid())
);
DROP POLICY IF EXISTS "Products: guardian update own" ON public.marketplace_products;
CREATE POLICY "Products: guardian update own" ON public.marketplace_products FOR UPDATE TO authenticated
USING (NOT public.learning_has_role('learner') AND EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()))
WITH CHECK (NOT public.learning_has_role('learner') AND EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));
DROP POLICY IF EXISTS "Products: admin all" ON public.marketplace_products;
CREATE POLICY "Products: admin all" ON public.marketplace_products FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS "Orders: public insert" ON public.marketplace_orders;
CREATE POLICY "Orders: public insert" ON public.marketplace_orders FOR INSERT TO anon
WITH CHECK (buyer_name IS NOT NULL AND length(trim(both from buyer_name)) > 1 AND buyer_contact IS NOT NULL AND length(trim(both from buyer_contact)) >= 5);
CREATE POLICY "Orders: authenticated non-learners public insert" ON public.marketplace_orders FOR INSERT TO authenticated
WITH CHECK (NOT public.learning_has_role('learner') AND buyer_name IS NOT NULL AND length(trim(both from buyer_name)) > 1 AND buyer_contact IS NOT NULL AND length(trim(both from buyer_contact)) >= 5);
DROP POLICY IF EXISTS "Orders: guardian read own" ON public.marketplace_orders;
CREATE POLICY "Orders: guardian read own" ON public.marketplace_orders FOR SELECT TO authenticated
USING (NOT public.learning_has_role('learner') AND EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));
DROP POLICY IF EXISTS "Orders: admin all" ON public.marketplace_orders;
CREATE POLICY "Orders: admin all" ON public.marketplace_orders FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS "Consent: guardian read own" ON public.consent_records;
CREATE POLICY "Consent: guardian read own" ON public.consent_records FOR SELECT TO authenticated
USING (guardian_id = auth.uid() AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Consent: guardian insert own" ON public.consent_records;
CREATE POLICY "Consent: guardian insert own" ON public.consent_records FOR INSERT TO authenticated
WITH CHECK (guardian_id = auth.uid() AND NOT public.learning_has_role('learner'));
DROP POLICY IF EXISTS "Consent: admin all" ON public.consent_records;
CREATE POLICY "Consent: admin all" ON public.consent_records FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());

DROP POLICY IF EXISTS "Settings: admin write" ON public.marketplace_settings;
CREATE POLICY "Settings: admin write" ON public.marketplace_settings FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());
DROP POLICY IF EXISTS "History: guardian read own" ON public.order_status_history;
CREATE POLICY "History: guardian read own" ON public.order_status_history FOR SELECT TO authenticated
USING (
  NOT public.learning_has_role('learner')
  AND EXISTS (
    SELECT 1 FROM public.marketplace_orders o
    JOIN public.creator_profiles c ON c.id = o.creator_id
    WHERE o.id = order_id AND c.guardian_id = auth.uid()
  )
);
DROP POLICY IF EXISTS "History: admin all" ON public.order_status_history;
CREATE POLICY "History: admin all" ON public.order_status_history FOR ALL TO authenticated
USING (public.learning_is_admin()) WITH CHECK (public.learning_is_admin());
