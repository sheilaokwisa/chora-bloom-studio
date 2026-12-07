DROP POLICY learning_schools_read_assigned ON public.learning_schools;
CREATE POLICY learning_schools_read_assigned ON public.learning_schools FOR SELECT TO authenticated
USING (
  (SELECT public.learning_is_admin())
  OR EXISTS (
    SELECT 1 FROM public.learning_learners l
    WHERE l.school_id = learning_schools.id
      AND l.auth_user_id = (SELECT auth.uid())
      AND l.status = 'active'
      AND (SELECT public.learning_has_role('learner'))
  )
  OR EXISTS (
    SELECT 1 FROM public.learning_classes c
    WHERE c.school_id = learning_schools.id
      AND public.learning_is_class_facilitator(c.id)
  )
);

DROP POLICY learning_facilitators_read_assigned ON public.learning_facilitators;
CREATE POLICY learning_facilitators_read_assigned ON public.learning_facilitators FOR SELECT TO authenticated
USING (
  (SELECT public.learning_is_admin())
  OR (user_id = (SELECT auth.uid()) AND (SELECT public.learning_has_role('facilitator')))
  OR EXISTS (
    SELECT 1 FROM public.learning_classes c
    WHERE c.facilitator_id = learning_facilitators.id
      AND public.learning_is_enrolled_in_class(c.id)
  )
);

REVOKE EXECUTE ON FUNCTION public.learning_can_manage_object(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_can_read_lesson(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_can_read_object(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_can_upload_object(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_current_learner_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_facilitator_can_access_learner(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_facilitator_can_access_lesson(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_has_role(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_is_class_facilitator(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.learning_is_enrolled_in_class(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.learning_can_manage_object(text),
  public.learning_can_read_lesson(uuid),
  public.learning_can_read_object(text),
  public.learning_can_upload_object(text),
  public.learning_current_learner_id(),
  public.learning_facilitator_can_access_learner(uuid),
  public.learning_facilitator_can_access_lesson(uuid, uuid),
  public.learning_has_role(text),
  public.learning_is_admin(),
  public.learning_is_class_facilitator(uuid),
  public.learning_is_enrolled_in_class(uuid)
TO authenticated, service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.learning_schools WHERE id IN ('21000000-0000-4000-8000-000000000001'::uuid, '21000000-0000-4000-8000-000000000002'::uuid))
     OR EXISTS (SELECT 1 FROM public.learning_facilitators WHERE id IN ('22000000-0000-4000-8000-000000000001'::uuid, '22000000-0000-4000-8000-000000000002'::uuid))
     OR EXISTS (SELECT 1 FROM public.learning_learners WHERE id IN ('23000000-0000-4000-8000-000000000001'::uuid, '23000000-0000-4000-8000-000000000002'::uuid)) THEN
    RAISE EXCEPTION 'Temporary Learning Hub security test IDs already exist';
  END IF;
END $$;

INSERT INTO public.learning_schools (id, name) VALUES
  ('21000000-0000-4000-8000-000000000001', 'Temporary security test school A'),
  ('21000000-0000-4000-8000-000000000002', 'Temporary security test school B');
INSERT INTO public.learning_roles (user_id, role, assigned_by) VALUES
  ('11000000-0000-4000-8000-000000000001', 'facilitator', '46e4261b-2740-4c0b-bb2b-dbe79de12082'),
  ('11000000-0000-4000-8000-000000000002', 'facilitator', '46e4261b-2740-4c0b-bb2b-dbe79de12082'),
  ('12000000-0000-4000-8000-000000000001', 'learner', '46e4261b-2740-4c0b-bb2b-dbe79de12082'),
  ('12000000-0000-4000-8000-000000000002', 'learner', '46e4261b-2740-4c0b-bb2b-dbe79de12082');
INSERT INTO public.learning_facilitators (id, user_id, display_name) VALUES
  ('22000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', 'Temporary facilitator A'),
  ('22000000-0000-4000-8000-000000000002', '11000000-0000-4000-8000-000000000002', 'Temporary facilitator B');
INSERT INTO public.learning_learners (id, auth_user_id, learner_code, display_name, school_id) VALUES
  ('23000000-0000-4000-8000-000000000001', '12000000-0000-4000-8000-000000000001', 'SECURITY-TEST-A', 'Temporary learner A', '21000000-0000-4000-8000-000000000001'),
  ('23000000-0000-4000-8000-000000000002', '12000000-0000-4000-8000-000000000002', 'SECURITY-TEST-B', 'Temporary learner B', '21000000-0000-4000-8000-000000000002');
INSERT INTO public.learning_classes (id, school_id, facilitator_id, name, term_label) VALUES
  ('24000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001', '22000000-0000-4000-8000-000000000001', 'Temporary class A', 'Temporary term'),
  ('24000000-0000-4000-8000-000000000002', '21000000-0000-4000-8000-000000000002', '22000000-0000-4000-8000-000000000002', 'Temporary class B', 'Temporary term');
INSERT INTO public.learning_enrollments (id, learner_id, class_id) VALUES
  ('24500000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000001', '24000000-0000-4000-8000-000000000001'),
  ('24500000-0000-4000-8000-000000000002', '23000000-0000-4000-8000-000000000002', '24000000-0000-4000-8000-000000000002');
INSERT INTO public.learning_lessons (id, class_id, title, content, status) VALUES
  ('25000000-0000-4000-8000-000000000001', '24000000-0000-4000-8000-000000000001', 'Temporary lesson A', 'Temporary test content', 'published'),
  ('25000000-0000-4000-8000-000000000002', '24000000-0000-4000-8000-000000000002', 'Temporary lesson B', 'Temporary test content', 'published');
INSERT INTO public.learning_resources (id, lesson_id, title, storage_key, media_type) VALUES
  ('26000000-0000-4000-8000-000000000001', '25000000-0000-4000-8000-000000000001', 'Temporary resource A', 'resources/24000000-0000-4000-8000-000000000001/security-test.txt', 'text/plain'),
  ('26000000-0000-4000-8000-000000000002', '25000000-0000-4000-8000-000000000002', 'Temporary resource B', 'resources/24000000-0000-4000-8000-000000000002/security-test.txt', 'text/plain');
INSERT INTO public.learning_submissions (id, learner_id, lesson_id, body_text, storage_key) VALUES
  ('27000000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000001', '25000000-0000-4000-8000-000000000001', 'Temporary test submission', 'submissions/23000000-0000-4000-8000-000000000001/security-test.txt'),
  ('27000000-0000-4000-8000-000000000002', '23000000-0000-4000-8000-000000000002', '25000000-0000-4000-8000-000000000002', 'Temporary test submission', 'submissions/23000000-0000-4000-8000-000000000002/security-test.txt');
INSERT INTO public.learning_portfolio_items (id, learner_id, title, storage_key) VALUES
  ('28000000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000001', 'Temporary portfolio A', 'portfolios/23000000-0000-4000-8000-000000000001/security-test.txt'),
  ('28000000-0000-4000-8000-000000000002', '23000000-0000-4000-8000-000000000002', 'Temporary portfolio B', 'portfolios/23000000-0000-4000-8000-000000000002/security-test.txt');
INSERT INTO public.learning_progress (id, learner_id, lesson_id, progress_state) VALUES
  ('29000000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000001', '25000000-0000-4000-8000-000000000001', 'in_progress'),
  ('29000000-0000-4000-8000-000000000002', '23000000-0000-4000-8000-000000000002', '25000000-0000-4000-8000-000000000002', 'in_progress');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '46e4261b-2740-4c0b-bb2b-dbe79de12082', true);
SELECT set_config('request.jwt.claims', '{"sub":"46e4261b-2740-4c0b-bb2b-dbe79de12082","role":"authenticated"}', true);
DO $$
DECLARE n integer;
BEGIN
  IF NOT public.learning_is_admin() THEN RAISE EXCEPTION 'Admin security test failed'; END IF;
  SELECT (SELECT count(*) FROM public.learning_roles WHERE user_id IN ('11000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000002', '12000000-0000-4000-8000-000000000001', '12000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_schools WHERE id IN ('21000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_facilitators WHERE id IN ('22000000-0000-4000-8000-000000000001', '22000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_learners WHERE id IN ('23000000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_classes WHERE id IN ('24000000-0000-4000-8000-000000000001', '24000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_enrollments WHERE id IN ('24500000-0000-4000-8000-000000000001', '24500000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_lessons WHERE id IN ('25000000-0000-4000-8000-000000000001', '25000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_resources WHERE id IN ('26000000-0000-4000-8000-000000000001', '26000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_submissions WHERE id IN ('27000000-0000-4000-8000-000000000001', '27000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_portfolio_items WHERE id IN ('28000000-0000-4000-8000-000000000001', '28000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_progress WHERE id IN ('29000000-0000-4000-8000-000000000001', '29000000-0000-4000-8000-000000000002')) INTO n;
  IF n <> 24 THEN RAISE EXCEPTION 'Admin security test failed: expected 24 visible temporary rows, saw %', n; END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '11000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
DO $$
DECLARE n integer; affected integer;
BEGIN
  IF public.learning_is_admin() OR NOT public.learning_has_role('facilitator') THEN RAISE EXCEPTION 'Facilitator role test failed'; END IF;
  SELECT (SELECT count(*) FROM public.learning_roles WHERE user_id = '11000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_schools WHERE id = '21000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_facilitators WHERE id = '22000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_learners WHERE id = '23000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_classes WHERE id = '24000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_enrollments WHERE id = '24500000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_lessons WHERE id = '25000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_resources WHERE id = '26000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_submissions WHERE id = '27000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_portfolio_items WHERE id = '28000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_progress WHERE id = '29000000-0000-4000-8000-000000000001') INTO n;
  IF n <> 11 THEN RAISE EXCEPTION 'Facilitator test failed: expected only assigned rows across all 11 tables, saw %', n; END IF;
  IF EXISTS (SELECT 1 FROM public.learning_learners WHERE id = '23000000-0000-4000-8000-000000000002')
     OR EXISTS (SELECT 1 FROM public.learning_classes WHERE id = '24000000-0000-4000-8000-000000000002') THEN RAISE EXCEPTION 'Facilitator saw an unassigned learner or class'; END IF;
  IF NOT public.learning_can_read_object('resources/24000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_read_object('resources/24000000-0000-4000-8000-000000000002/security-test.txt')
     OR NOT public.learning_can_read_object('submissions/23000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_read_object('submissions/23000000-0000-4000-8000-000000000002/security-test.txt') THEN RAISE EXCEPTION 'Facilitator private-file test failed'; END IF;
  IF NOT public.learning_can_manage_object('resources/24000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_manage_object('resources/24000000-0000-4000-8000-000000000002/security-test.txt') THEN RAISE EXCEPTION 'Facilitator file-management test failed'; END IF;
  UPDATE public.learning_learners SET display_name = 'Unauthorized change' WHERE id = '23000000-0000-4000-8000-000000000002';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'Facilitator changed an unassigned learner'; END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '12000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"12000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
DO $$
DECLARE n integer;
BEGIN
  IF public.learning_is_admin() OR NOT public.learning_has_role('learner') THEN RAISE EXCEPTION 'Learner role test failed'; END IF;
  SELECT (SELECT count(*) FROM public.learning_roles WHERE user_id = '12000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_schools WHERE id = '21000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_facilitators WHERE id = '22000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_learners WHERE id = '23000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_classes WHERE id = '24000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_enrollments WHERE id = '24500000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_lessons WHERE id = '25000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_resources WHERE id = '26000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_submissions WHERE id = '27000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_portfolio_items WHERE id = '28000000-0000-4000-8000-000000000001')
    + (SELECT count(*) FROM public.learning_progress WHERE id = '29000000-0000-4000-8000-000000000001') INTO n;
  IF n <> 11 THEN RAISE EXCEPTION 'Learner test failed: expected own rows across all 11 tables, saw %', n; END IF;
  IF EXISTS (SELECT 1 FROM public.learning_learners WHERE id = '23000000-0000-4000-8000-000000000002')
     OR EXISTS (SELECT 1 FROM public.learning_classes WHERE id = '24000000-0000-4000-8000-000000000002') THEN RAISE EXCEPTION 'Learner saw another learner or class'; END IF;
  IF NOT public.learning_can_read_object('resources/24000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_read_object('resources/24000000-0000-4000-8000-000000000002/security-test.txt')
     OR NOT public.learning_can_read_object('submissions/23000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_read_object('submissions/23000000-0000-4000-8000-000000000002/security-test.txt')
     OR NOT public.learning_can_read_object('portfolios/23000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_read_object('portfolios/23000000-0000-4000-8000-000000000002/security-test.txt') THEN RAISE EXCEPTION 'Learner private-file test failed'; END IF;
  IF NOT public.learning_can_upload_object('submissions/23000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_upload_object('submissions/23000000-0000-4000-8000-000000000002/security-test.txt')
     OR public.learning_can_manage_object('resources/24000000-0000-4000-8000-000000000001/security-test.txt') THEN RAISE EXCEPTION 'Learner file-permission test failed'; END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '13000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"13000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
DO $$
DECLARE n integer;
BEGIN
  SELECT (SELECT count(*) FROM public.learning_roles WHERE user_id IN ('11000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000002', '12000000-0000-4000-8000-000000000001', '12000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_schools WHERE id IN ('21000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_facilitators WHERE id IN ('22000000-0000-4000-8000-000000000001', '22000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_learners WHERE id IN ('23000000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_classes WHERE id IN ('24000000-0000-4000-8000-000000000001', '24000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_enrollments WHERE id IN ('24500000-0000-4000-8000-000000000001', '24500000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_lessons WHERE id IN ('25000000-0000-4000-8000-000000000001', '25000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_resources WHERE id IN ('26000000-0000-4000-8000-000000000001', '26000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_submissions WHERE id IN ('27000000-0000-4000-8000-000000000001', '27000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_portfolio_items WHERE id IN ('28000000-0000-4000-8000-000000000001', '28000000-0000-4000-8000-000000000002'))
    + (SELECT count(*) FROM public.learning_progress WHERE id IN ('29000000-0000-4000-8000-000000000001', '29000000-0000-4000-8000-000000000002')) INTO n;
  IF n <> 0 THEN RAISE EXCEPTION 'Unauthorised user saw % protected rows', n; END IF;
  IF public.learning_can_read_object('submissions/23000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_upload_object('submissions/23000000-0000-4000-8000-000000000001/security-test.txt')
     OR public.learning_can_manage_object('resources/24000000-0000-4000-8000-000000000001/security-test.txt') THEN RAISE EXCEPTION 'Unauthorised private-file test failed'; END IF;
END $$;
RESET ROLE;

DELETE FROM public.learning_progress WHERE id IN ('29000000-0000-4000-8000-000000000001', '29000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_portfolio_items WHERE id IN ('28000000-0000-4000-8000-000000000001', '28000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_submissions WHERE id IN ('27000000-0000-4000-8000-000000000001', '27000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_resources WHERE id IN ('26000000-0000-4000-8000-000000000001', '26000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_lessons WHERE id IN ('25000000-0000-4000-8000-000000000001', '25000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_enrollments WHERE id IN ('24500000-0000-4000-8000-000000000001', '24500000-0000-4000-8000-000000000002');
DELETE FROM public.learning_classes WHERE id IN ('24000000-0000-4000-8000-000000000001', '24000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_learners WHERE id IN ('23000000-0000-4000-8000-000000000001', '23000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_facilitators WHERE id IN ('22000000-0000-4000-8000-000000000001', '22000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_schools WHERE id IN ('21000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000002');
DELETE FROM public.learning_roles WHERE user_id IN ('11000000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000002', '12000000-0000-4000-8000-000000000001', '12000000-0000-4000-8000-000000000002');