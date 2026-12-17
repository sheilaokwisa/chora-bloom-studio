\set ON_ERROR_STOP 0
-- fixtures (as superuser)
INSERT INTO auth.users (id, email) VALUES
 ('00000000-0000-0000-0000-00000000a001','admin'),
 ('00000000-0000-0000-0000-00000000f001','facA'),
 ('00000000-0000-0000-0000-00000000f002','facB'),
 ('00000000-0000-0000-0000-000000007001','tutorReviewer'),
 ('00000000-0000-0000-0000-00000000001a','learnerA'),
 ('00000000-0000-0000-0000-00000000001b','learnerB');
INSERT INTO public.user_roles VALUES ('00000000-0000-0000-0000-00000000a001','admin');
INSERT INTO public.learning_roles (user_id, role, assigned_by) VALUES
 ('00000000-0000-0000-0000-00000000f001','facilitator','00000000-0000-0000-0000-00000000a001'),
 ('00000000-0000-0000-0000-00000000f002','facilitator','00000000-0000-0000-0000-00000000a001'),
 ('00000000-0000-0000-0000-00000000001a','learner','00000000-0000-0000-0000-00000000a001'),
 ('00000000-0000-0000-0000-00000000001b','learner','00000000-0000-0000-0000-00000000a001');
INSERT INTO public.learning_schools (id,name) VALUES ('50000000-0000-0000-0000-00000000000a','A'),('50000000-0000-0000-0000-00000000000b','B');
INSERT INTO public.learning_facilitators (id,user_id,display_name) VALUES
 ('60000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000f001','FA'),
 ('60000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000f002','FB');
INSERT INTO public.learning_learners (id,auth_user_id,learner_code,display_name,school_id,status,consent_recorded_at) VALUES
 ('70000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000001a','C1','LA','50000000-0000-0000-0000-00000000000a','active',now()),
 ('70000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000001b','C2','LB','50000000-0000-0000-0000-00000000000b','active',now());
INSERT INTO public.learning_terms (id,name,starts_on,ends_on,status) VALUES ('80000000-0000-0000-0000-000000000001','T1','2027-01-01','2027-03-31','open');
INSERT INTO public.learning_classes (id,school_id,facilitator_id,program_slug,name,term_label,term_id) VALUES
 ('90000000-0000-0000-0000-00000000000a','50000000-0000-0000-0000-00000000000a','60000000-0000-0000-0000-00000000000a','ai-for-teens','AI A','T1','80000000-0000-0000-0000-000000000001'),
 ('90000000-0000-0000-0000-00000000000b','50000000-0000-0000-0000-00000000000b','60000000-0000-0000-0000-00000000000b','ai-for-teens','AI B','T1','80000000-0000-0000-0000-000000000001');
INSERT INTO public.learning_enrollments (learner_id,class_id) VALUES
 ('70000000-0000-0000-0000-00000000000a','90000000-0000-0000-0000-00000000000a'),
 ('70000000-0000-0000-0000-00000000000b','90000000-0000-0000-0000-00000000000b');
-- module (admin only), programme-matched
INSERT INTO public.learning_modules (id,title,program_slug,status) VALUES ('a0000000-0000-0000-0000-000000000001','Understand Technology','ai-for-teens','published');
INSERT INTO public.learning_module_tutor_assignments (module_id,tutor_user_id,role,assigned_by) VALUES
 ('a0000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000007001','both','00000000-0000-0000-0000-00000000a001');
INSERT INTO public.learning_roles (user_id, role, assigned_by) VALUES ('00000000-0000-0000-0000-000000007001','facilitator','00000000-0000-0000-0000-00000000a001');
INSERT INTO public.learning_facilitators (id,user_id,display_name) VALUES ('60000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-000000007001','Tutor');

CREATE OR REPLACE FUNCTION pg_temp.as_user(u uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', u::text, false);
  RESET ROLE;
  EXECUTE 'SET ROLE authenticated';
END $$;
CREATE OR REPLACE FUNCTION pg_temp.as_superuser() RETURNS void LANGUAGE plpgsql AS $$
BEGIN PERFORM set_config('request.jwt.claim.sub', '', false); RESET ROLE; END $$;
CREATE OR REPLACE FUNCTION pg_temp.check(name text, ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok THEN RAISE NOTICE 'PASS: %', name; ELSE RAISE NOTICE 'FAIL: %', name; END IF;
END $$;
-- runs statement as current role; returns true when it raised
CREATE OR REPLACE FUNCTION pg_temp.raises(stmt text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE stmt; RETURN false; EXCEPTION WHEN others THEN RETURN true; END $$;
CREATE OR REPLACE FUNCTION pg_temp.count_rows(q text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE n bigint; BEGIN EXECUTE 'SELECT count(*) FROM (' || q || ') x' INTO n; RETURN n; END $$;

DO $t$
DECLARE
  ADMIN uuid := '00000000-0000-0000-0000-00000000a001';
  FA uuid := '00000000-0000-0000-0000-00000000f001';
  FB uuid := '00000000-0000-0000-0000-00000000f002';
  TUT uuid := '00000000-0000-0000-0000-000000007001';
  LA uuid := '00000000-0000-0000-0000-00000000001a';
  LB uuid := '00000000-0000-0000-0000-00000000001b';
  LEX uuid := gen_random_uuid();
  L uuid := 'a0000000-0000-0000-0000-000000000001';
  LES uuid := gen_random_uuid();
  LES_PUB uuid := gen_random_uuid();
  ASG uuid := gen_random_uuid();
BEGIN
  -- Consent gate (admin)
  PERFORM pg_temp.as_user(ADMIN);
  PERFORM pg_temp.check('consent gate blocks activation without consent',
    pg_temp.raises($$INSERT INTO public.learning_learners (auth_user_id,learner_code,display_name,school_id,status) VALUES (gen_random_uuid(),'X1','x','50000000-0000-0000-0000-00000000000a','active')$$));
  PERFORM pg_temp.check('consent gate allows pending_consent',
    NOT pg_temp.raises($$INSERT INTO public.learning_learners (auth_user_id,learner_code,display_name,school_id,status) VALUES (gen_random_uuid(),'X2','x','50000000-0000-0000-0000-00000000000a','pending_consent')$$));

  -- Lesson authoring: admin creates a draft module lesson
  PERFORM pg_temp.check('admin can create draft module lesson',
    NOT pg_temp.raises(format($$INSERT INTO public.learning_lessons (id,module_id,title,status,created_by) VALUES ('%s','%s','Draft lesson','draft','%s')$$, LES, L, ADMIN)));
  PERFORM pg_temp.check('direct insert as published is blocked (publish gate)',
    pg_temp.raises(format($$INSERT INTO public.learning_lessons (id,module_id,title,status,created_by) VALUES ('%s','%s','Bad','published','%s')$$, gen_random_uuid(), L, ADMIN)));
  PERFORM pg_temp.check('direct update to published is blocked',
    pg_temp.raises(format($$UPDATE public.learning_lessons SET status='published' WHERE id='%s'$$, LES)));
  PERFORM pg_temp.check('author submits lesson for review',
    NOT pg_temp.raises(format($$SELECT public.submit_learning_lesson_for_review('%s')$$, LES)));
  PERFORM pg_temp.check('author cannot forge approval_status',
    pg_temp.raises(format($$UPDATE public.learning_lessons SET approval_status='approved' WHERE id='%s'$$, LES)));
  PERFORM pg_temp.check('author cannot review own lesson',
    pg_temp.raises(format($$SELECT public.review_learning_lesson('%s','approved',NULL)$$, LES)));

  -- Learner cannot see a lesson that is not published
  PERFORM pg_temp.as_user(LA);
  PERFORM pg_temp.check('learner cannot see submitted lesson',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s'$$, LES)) = 0);

  -- Tutor-reviewer approves (not author)
  PERFORM pg_temp.as_user(TUT);
  PERFORM pg_temp.check('tutor cannot publish without approval (gate)',
    pg_temp.raises(format($$UPDATE public.learning_lessons SET status='published' WHERE id='%s'$$, LES)));
  PERFORM pg_temp.check('lesson still submitted after forged publish attempt',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s' AND status='submitted'$$, LES)) = 1);
  PERFORM pg_temp.check('reviewer approves lesson',
    NOT pg_temp.raises(format($$SELECT public.review_learning_lesson('%s','approved','Looks good')$$, LES)));

  PERFORM pg_temp.as_user(LA);
  PERFORM pg_temp.check('enrolled learner sees approved lesson via programme-matched class',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s'$$, LES)) = 1);
  PERFORM pg_temp.check('learner sees the module (granted via lesson)',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_modules WHERE id='%s'$$, L)) = 1);
  PERFORM pg_temp.check('learner sees only their own class',
    pg_temp.count_rows($$SELECT id FROM public.learning_classes$$) = 1);


  -- Facilitator access by programme
  PERFORM pg_temp.as_user(FA);
  PERFORM pg_temp.check('facilitator A sees lesson for their programme class',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s'$$, LES)) = 1);
  PERFORM pg_temp.check('facilitator A can record attendance in own class',
    NOT pg_temp.raises(format($$INSERT INTO public.learning_attendance (class_id,learner_id,session_date,status) VALUES ('90000000-0000-0000-0000-00000000000a','70000000-0000-0000-0000-00000000000a',current_date,'present')$$)));
  PERFORM pg_temp.check('facilitator A cannot record attendance in school B class',
    pg_temp.raises($$INSERT INTO public.learning_attendance (class_id,learner_id,session_date,status) VALUES ('90000000-0000-0000-0000-00000000000b','70000000-0000-0000-0000-00000000000b',current_date,'present')$$));
  PERFORM pg_temp.check('attendance for non-enrolled learner is blocked',
    pg_temp.raises($$INSERT INTO public.learning_attendance (class_id,learner_id,session_date,status) VALUES ('90000000-0000-0000-0000-00000000000a','70000000-0000-0000-0000-00000000000b',current_date,'present')$$));


  -- Assignments
  PERFORM pg_temp.as_superuser();
  INSERT INTO public.learning_lessons (id,module_id,title,status,created_by) VALUES (LES_PUB,L,'Unpublished','draft',ADMIN);
  PERFORM pg_temp.as_user(FA);
  PERFORM pg_temp.check('assignment cannot be published on an unpublished lesson',
    pg_temp.raises(format($$INSERT INTO public.learning_assignments (id,class_id,lesson_id,title,status) VALUES ('%s','90000000-0000-0000-0000-00000000000a','%s','Draft pub','published')$$, gen_random_uuid(), LES_PUB)));
  PERFORM pg_temp.check('facilitator creates published assignment on approved lesson',
    NOT pg_temp.raises(format($$INSERT INTO public.learning_assignments (id,class_id,lesson_id,title,status) VALUES ('%s','90000000-0000-0000-0000-00000000000a','%s','Project','published')$$, ASG, LES)));
  PERFORM pg_temp.as_user(LB);
  PERFORM pg_temp.check('learner in school B cannot see school A assignment',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_assignments WHERE id='%s'$$, ASG)) = 0);
  PERFORM pg_temp.as_user(LA);
  PERFORM pg_temp.check('enrolled learner sees published assignment',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_assignments WHERE id='%s'$$, ASG)) = 1);
  PERFORM pg_temp.check('learner submits to assignment',
    NOT pg_temp.raises(format($$INSERT INTO public.learning_submissions (learner_id,lesson_id,assignment_id,body_text,status) VALUES ('70000000-0000-0000-0000-00000000000a','%s','%s','My work','submitted')$$, LES, ASG)));
  PERFORM pg_temp.check('learner cannot submit as another learner',
    pg_temp.raises(format($$INSERT INTO public.learning_submissions (learner_id,lesson_id,body_text,status) VALUES ('70000000-0000-0000-0000-00000000000b','%s','Forged','submitted')$$, LES)));
  PERFORM pg_temp.check('submission with mismatched assignment lesson is blocked',
    pg_temp.raises(format($$INSERT INTO public.learning_submissions (learner_id,lesson_id,assignment_id,body_text,status) VALUES ('70000000-0000-0000-0000-00000000000a','%s','%s','x','submitted')$$, gen_random_uuid(), ASG)));

  -- Resources: files live under their lesson
  PERFORM pg_temp.as_user(TUT);
  PERFORM pg_temp.check('reviewer tutor uploads resource under its lesson',
    NOT pg_temp.raises(format($$INSERT INTO public.learning_resources (lesson_id,title,storage_key,media_type) VALUES ('%s','Guide','resources/%s/guide.pdf','application/pdf')$$, LES, LES)));
  PERFORM pg_temp.check('resource under wrong folder is blocked',
    pg_temp.raises(format($$INSERT INTO public.learning_resources (lesson_id,title,storage_key,media_type) VALUES ('%s','Bad','resources/90000000-0000-0000-0000-00000000000a/bad.pdf','application/pdf')$$, LES)));
  PERFORM pg_temp.check('tutor can upload storage object for their lesson',
    pg_temp.count_rows(format($$SELECT 1 WHERE public.learning_can_upload_object('resources/%s/guide.pdf')$$, LES)) = 1);
  PERFORM pg_temp.as_superuser();
  INSERT INTO auth.users (id,email) VALUES ('00000000-0000-0000-0000-00000000001c','unenrolled');
  INSERT INTO public.learning_roles (user_id,role,assigned_by) VALUES ('00000000-0000-0000-0000-00000000001c','learner','00000000-0000-0000-0000-00000000a001');
  INSERT INTO public.learning_learners (id,auth_user_id,learner_code,display_name,school_id,status,consent_recorded_at) VALUES ('70000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000001c','C3','LC','50000000-0000-0000-0000-00000000000b','active',now());
  PERFORM pg_temp.as_user('00000000-0000-0000-0000-00000000001c');
  PERFORM pg_temp.check('unenrolled learner cannot read lesson',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s'$$, LES)) = 0);
  PERFORM pg_temp.check('unenrolled learner cannot read the resource object',
    pg_temp.count_rows(format($$SELECT 1 WHERE public.learning_can_read_object('resources/%s/guide.pdf')$$, LES)) = 0);
  PERFORM pg_temp.as_user(LB);
  PERFORM pg_temp.check('learner in another school enrolled in the programme reads programme module lesson',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s'$$, LES)) = 1);
  PERFORM pg_temp.as_user(LA);
  PERFORM pg_temp.check('enrolled learner can read the resource object',
    pg_temp.count_rows(format($$SELECT 1 WHERE public.learning_can_read_object('resources/%s/guide.pdf')$$, LES)) = 1);

  -- Facilitator isolation for tutor-only fields
  PERFORM pg_temp.as_user(FB);
  PERFORM pg_temp.check('facilitator B cannot see school A learner record',
    pg_temp.count_rows($$SELECT id FROM public.learning_learners WHERE id='70000000-0000-0000-0000-00000000000a'$$) = 0);
  PERFORM pg_temp.check('facilitator B cannot record attendance for school A',
    pg_temp.raises($$INSERT INTO public.learning_attendance (class_id,learner_id,session_date,status) VALUES ('90000000-0000-0000-0000-00000000000a','70000000-0000-0000-0000-00000000000a',current_date,'absent')$$));
  PERFORM pg_temp.check('facilitator B still sees the programme lesson (their class delivers it)',
    pg_temp.count_rows(format($$SELECT id FROM public.learning_lessons WHERE id='%s'$$, LES)) = 1);
  PERFORM pg_temp.as_superuser();
END $t$;
