-- Learning Hub portals (migration 0013): access approval, tutor permissions, reviewer reasons.
-- Run on a disposable database after the stubs and migrations 0007-0013.
-- Requires the superuser role to switch identities.
INSERT INTO auth.users (id,email) VALUES
 ('00000000-0000-0000-0000-00000000a001','admin'),
 ('00000000-0000-0000-0000-00000000b001','student'),
 ('00000000-0000-0000-0000-00000000b002','tutorA'),
 ('00000000-0000-0000-0000-00000000b003','tutorB'),
 ('00000000-0000-0000-0000-00000000b004','rejectMe');
INSERT INTO public.user_roles VALUES ('00000000-0000-0000-0000-00000000a001','admin');
INSERT INTO public.learning_schools (id,name) VALUES ('50000000-0000-0000-0000-00000000000a','S');
INSERT INTO public.learning_facilitators (id,user_id,display_name) VALUES ('60000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000b003','FB');
INSERT INTO public.learning_roles (user_id,role,assigned_by) VALUES ('00000000-0000-0000-0000-00000000b003','facilitator','00000000-0000-0000-0000-00000000a001');
INSERT INTO public.learning_terms (id,name,starts_on,ends_on) VALUES ('80000000-0000-0000-0000-000000000001','T1','2027-01-01','2027-03-31');
INSERT INTO public.learning_classes (id,school_id,facilitator_id,program_slug,name,term_label) VALUES
 ('90000000-0000-0000-0000-00000000000a','50000000-0000-0000-0000-00000000000a','60000000-0000-0000-0000-00000000000a','ai-for-teens','AI','T1');
INSERT INTO public.learning_modules (id,title,program_slug,status) VALUES
 ('a0000000-0000-0000-0000-00000000000a','M-A','ai-for-teens','published'),
 ('a0000000-0000-0000-0000-00000000000b','M-B','ai-for-teens','published');
INSERT INTO public.learning_module_tutor_assignments (module_id,tutor_user_id,role,assigned_by) VALUES
 ('a0000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000b002','tutor','00000000-0000-0000-0000-00000000a001'),
 ('a0000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000b003','tutor','00000000-0000-0000-0000-00000000a001');
INSERT INTO public.learning_lessons (id,module_id,title,status,created_by) VALUES
 ('25000000-0000-0000-0000-00000000000a','a0000000-0000-0000-0000-00000000000a','LA','draft','00000000-0000-0000-0000-00000000b002'),
 ('25000000-0000-0000-0000-00000000000b','a0000000-0000-0000-0000-00000000000b','LB','draft','00000000-0000-0000-0000-00000000b003');
INSERT INTO public.learning_access_requests (id,user_id,requested_role,display_name,date_of_birth,guardian_name,guardian_phone) VALUES
 ('31000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000b001','student','Stu','2011-05-01','Mum','0700000000'),
 ('31000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000b004','student','Reject','2011-05-01','Dad','0711111111');

CREATE OR REPLACE FUNCTION pg_temp.as_user(u uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN PERFORM set_config('request.jwt.claim.sub', u::text, false); RESET ROLE; EXECUTE 'SET ROLE authenticated'; END $$;
CREATE OR REPLACE FUNCTION pg_temp.as_superuser() RETURNS void LANGUAGE plpgsql AS $$
BEGIN PERFORM set_config('request.jwt.claim.sub', '', false); RESET ROLE; END $$;
CREATE OR REPLACE FUNCTION pg_temp.check(name text, ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok THEN RAISE NOTICE 'PASS: %', name; ELSE RAISE NOTICE 'FAIL: %', name; END IF; END $$;
CREATE OR REPLACE FUNCTION pg_temp.raises(stmt text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE stmt; RETURN false; EXCEPTION WHEN others THEN RETURN true; END $$;
CREATE OR REPLACE FUNCTION pg_temp.count_rows(q text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint; BEGIN EXECUTE 'SELECT count(*) FROM (' || q || ') x' INTO n; RETURN n; END $$;

DO $t$
DECLARE
  ADMIN uuid := '00000000-0000-0000-0000-00000000a001';
  STU uuid := '00000000-0000-0000-0000-00000000b001';
  TA uuid := '00000000-0000-0000-0000-00000000b002';
  TB uuid := '00000000-0000-0000-0000-00000000b003';
  LEARNER_ID uuid;
BEGIN
  -- Student cannot decide their own request
  PERFORM pg_temp.as_user(STU);
  PERFORM pg_temp.check('student cannot approve own request',
    pg_temp.raises($$SELECT public.approve_learning_access_request('31000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-00000000000a')$$));
  PERFORM pg_temp.check('student sees only own request',
    pg_temp.count_rows($$SELECT id FROM public.learning_access_requests$$) = 1);

  -- Admin decisions
  PERFORM pg_temp.as_user(ADMIN);
  PERFORM pg_temp.check('approval requires a school for a student',
    pg_temp.raises($$SELECT public.approve_learning_access_request('31000000-0000-0000-0000-000000000001', NULL)$$));
  PERFORM pg_temp.check('rejection requires a reason',
    pg_temp.raises($$SELECT public.reject_learning_access_request('31000000-0000-0000-0000-000000000002','  ')$$));
  PERFORM pg_temp.check('admin rejects with a reason',
    NOT pg_temp.raises($$SELECT public.reject_learning_access_request('31000000-0000-0000-0000-000000000002','Please send guardian consent first')$$));
  PERFORM pg_temp.check('admin approves student with school',
    NOT pg_temp.raises($$SELECT public.approve_learning_access_request('31000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-00000000000a')$$));
  PERFORM pg_temp.check('approved student is pending consent, not active',
    pg_temp.count_rows($$SELECT id FROM public.learning_learners WHERE auth_user_id='00000000-0000-0000-0000-00000000b001' AND status='pending_consent'$$) = 1);
  PERFORM pg_temp.check('approval cannot be repeated',
    pg_temp.raises($$SELECT public.approve_learning_access_request('31000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-00000000000a')$$));

  -- Reviewer reason on lessons
  PERFORM pg_temp.as_user(TA);
  PERFORM pg_temp.check('tutor submits own lesson',
    NOT pg_temp.raises($$SELECT public.submit_learning_lesson_for_review('25000000-0000-0000-0000-00000000000a')$$));
  PERFORM pg_temp.as_user(TB);
  PERFORM pg_temp.check('reviewer cannot reject without a reason',
    pg_temp.raises($$SELECT public.review_learning_lesson('25000000-0000-0000-0000-00000000000a','rejected','')$$));
  PERFORM pg_temp.as_user(ADMIN);
  PERFORM pg_temp.check('admin rejects with reason',
    NOT pg_temp.raises($$SELECT public.review_learning_lesson('25000000-0000-0000-0000-00000000000a','rejected','Add a worked example')$$));

  -- Tutor permissions
  PERFORM pg_temp.as_user(TA);
  PERFORM pg_temp.check('tutor sees the programme class',
    pg_temp.count_rows($$SELECT id FROM public.learning_classes$$) = 1);
  PERFORM pg_temp.check('tutor schedules assignment on own module lesson',
    NOT pg_temp.raises($$INSERT INTO public.learning_assignments (id,class_id,lesson_id,title,status) VALUES (gen_random_uuid(),'90000000-0000-0000-0000-00000000000a','25000000-0000-0000-0000-00000000000a','Draft','draft')$$));
  PERFORM pg_temp.check('tutor cannot schedule assignment on another tutor module',
    pg_temp.raises($$INSERT INTO public.learning_assignments (id,class_id,lesson_id,title,status) VALUES (gen_random_uuid(),'90000000-0000-0000-0000-00000000000a','25000000-0000-0000-0000-00000000000b','Nope','draft')$$));
  PERFORM pg_temp.check('tutor cannot publish a lesson directly',
    pg_temp.raises($$UPDATE public.learning_lessons SET status='published' WHERE id='25000000-0000-0000-0000-00000000000a'$$));
  PERFORM pg_temp.as_superuser();
END $t$;
