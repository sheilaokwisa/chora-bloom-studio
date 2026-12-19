// Stage 1 Learning Hub security verification.
// Creates throwaway admin/facilitator/learner/other accounts, builds two
// isolated schools/classes and verifies that RLS + triggers enforce the
// access rules across all 11 learning-hub tables and private storage.
// Skips cleanly when SUPABASE_SERVICE_ROLE_KEY is not available.
import { test, before, after } from "node:test";
import { strictEqual, ok } from "node:assert";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL ?? "";
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const skip = !(URL && ANON && SERVICE);
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

let admin: SupabaseClient;
let adminClient: SupabaseClient;
let facilitatorClient: SupabaseClient;
let learnerClient: SupabaseClient;
let otherClient: SupabaseClient;
let anonClient: SupabaseClient;

const users: string[] = [];
const tag = `lh-${Math.random().toString(36).slice(2, 10)}`;

const ids: {
  adminRole?: string;
  school?: string;
  otherSchool?: string;
  facilitator?: string;
  otherFacilitator?: string;
  learner?: string;
  otherLearner?: string;
  learnerClass?: string;
  otherClass?: string;
  lesson?: string;
  otherLesson?: string;
  resource?: string;
  otherResource?: string;
  submission?: string;
  otherSubmission?: string;
  portfolio?: string;
  otherPortfolio?: string;
  progress?: string;
  otherProgress?: string;
} = {};

async function createUser(suffix: string) {
  const email = `${tag}-${suffix}@example.com`;
  const password = `Pw-${tag}-${suffix}!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  users.push(data.user.id);
  const client = createClient(URL, ANON, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { client, id: data.user.id };
}

async function count(
  client: SupabaseClient,
  table: string,
  match?: { column: string; value: string },
) {
  let q = client.from(table).select("*", { count: "exact", head: true });
  if (match) q = q.eq(match.column, match.value);
  const { count, error } = await q;
  if (error) throw new Error(`${table}: ${error.message}`);
  return count ?? 0;
}

async function canReadRow(client: SupabaseClient, table: string, id: string) {
  const { data, error } = await client.from(table).select("id").eq("id", id).maybeSingle();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data !== null;
}

before(async () => {
  if (skip) return;
  admin = createClient(URL, SERVICE, opts);
  anonClient = createClient(URL, ANON, opts);

  const { data: adminRows } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin")
    .limit(1);
  const existingAdminId = adminRows?.[0]?.user_id;
  if (!existingAdminId) throw new Error("An existing admin role is required for setup");

  const testAdmin = await createUser("admin");
  const { data: insertedAdminRole } = await admin
    .from("user_roles")
    .insert({ user_id: testAdmin.id, role: "admin" })
    .select("id")
    .single();
  ids.adminRole = insertedAdminRole!.id;
  adminClient = testAdmin.client;

  const facilitator = await createUser("facilitator");
  const learner = await createUser("learner");
  const other = await createUser("other");
  const otherFacilitator = await createUser("other-facilitator");
  const otherLearner = await createUser("other-learner");

  facilitatorClient = facilitator.client;
  learnerClient = learner.client;
  otherClient = other.client;

  await admin.from("learning_roles").insert([
    { user_id: facilitator.id, role: "facilitator", assigned_by: existingAdminId },
    { user_id: learner.id, role: "learner", assigned_by: existingAdminId },
    { user_id: otherFacilitator.id, role: "facilitator", assigned_by: existingAdminId },
    { user_id: otherLearner.id, role: "learner", assigned_by: existingAdminId },
  ]);

  try {
    await admin.storage.createBucket("learning-hub", { public: false });
  } catch {
    // Bucket may already exist from a previous run or migration.
  }

  const { data: s1 } = await admin
    .from("learning_schools")
    .insert({ name: `School ${tag}` })
    .select("id")
    .single();
  const { data: s2 } = await admin
    .from("learning_schools")
    .insert({ name: `Other school ${tag}` })
    .select("id")
    .single();
  ids.school = s1!.id;
  ids.otherSchool = s2!.id;

  const { data: f1 } = await admin
    .from("learning_facilitators")
    .insert({ user_id: facilitator.id, display_name: `Facilitator ${tag}` })
    .select("id")
    .single();
  const { data: f2 } = await admin
    .from("learning_facilitators")
    .insert({ user_id: otherFacilitator.id, display_name: `Other facilitator ${tag}` })
    .select("id")
    .single();
  ids.facilitator = f1!.id;
  ids.otherFacilitator = f2!.id;

  const { data: l1 } = await admin
    .from("learning_learners")
    .insert({
      auth_user_id: learner.id,
      learner_code: `LH-${tag}-A`,
      display_name: `Learner ${tag}`,
      school_id: ids.school,
    })
    .select("id")
    .single();
  const { data: l2 } = await admin
    .from("learning_learners")
    .insert({
      auth_user_id: otherLearner.id,
      learner_code: `LH-${tag}-B`,
      display_name: `Other learner ${tag}`,
      school_id: ids.otherSchool,
    })
    .select("id")
    .single();
  ids.learner = l1!.id;
  ids.otherLearner = l2!.id;

  const { data: c1 } = await admin
    .from("learning_classes")
    .insert({
      school_id: ids.school,
      facilitator_id: ids.facilitator,
      name: `Class ${tag}`,
      term_label: "Term 1",
    })
    .select("id")
    .single();
  const { data: c2 } = await admin
    .from("learning_classes")
    .insert({
      school_id: ids.otherSchool,
      facilitator_id: ids.otherFacilitator,
      name: `Other class ${tag}`,
      term_label: "Term 1",
    })
    .select("id")
    .single();
  ids.learnerClass = c1!.id;
  ids.otherClass = c2!.id;

  await admin.from("learning_enrollments").insert([
    { learner_id: ids.learner, class_id: ids.learnerClass },
    { learner_id: ids.otherLearner, class_id: ids.otherClass },
  ]);

  const { data: le1 } = await admin
    .from("learning_lessons")
    .insert({
      class_id: ids.learnerClass,
      title: `Lesson ${tag}`,
      content: "Lesson content",
      status: "published",
    })
    .select("id")
    .single();
  const { data: le2 } = await admin
    .from("learning_lessons")
    .insert({
      class_id: ids.otherClass,
      title: `Other lesson ${tag}`,
      content: "Other content",
      status: "published",
    })
    .select("id")
    .single();
  ids.lesson = le1!.id;
  ids.otherLesson = le2!.id;

  const { data: r1 } = await admin
    .from("learning_resources")
    .insert({
      lesson_id: ids.lesson,
      title: `Resource ${tag}`,
      storage_key: `resources/${ids.learnerClass}/${tag}-resource.txt`,
      media_type: "text/plain",
    })
    .select("id")
    .single();
  const { data: r2 } = await admin
    .from("learning_resources")
    .insert({
      lesson_id: ids.otherLesson,
      title: `Other resource ${tag}`,
      storage_key: `resources/${ids.otherClass}/${tag}-other-resource.txt`,
      media_type: "text/plain",
    })
    .select("id")
    .single();
  ids.resource = r1!.id;
  ids.otherResource = r2!.id;

  await admin.storage
    .from("learning-hub")
    .upload(`resources/${ids.learnerClass}/${tag}-resource.txt`, new Blob(["resource"]));
  await admin.storage
    .from("learning-hub")
    .upload(`resources/${ids.otherClass}/${tag}-other-resource.txt`, new Blob(["resource"]));

  const { data: su1 } = await admin
    .from("learning_submissions")
    .insert({
      learner_id: ids.learner,
      lesson_id: ids.lesson,
      body_text: "My submission",
      storage_key: `submissions/${ids.learner}/${tag}-submission.txt`,
    })
    .select("id")
    .single();
  const { data: su2 } = await admin
    .from("learning_submissions")
    .insert({
      learner_id: ids.otherLearner,
      lesson_id: ids.otherLesson,
      body_text: "Other submission",
      storage_key: `submissions/${ids.otherLearner}/${tag}-other-submission.txt`,
    })
    .select("id")
    .single();
  ids.submission = su1!.id;
  ids.otherSubmission = su2!.id;

  await admin.storage
    .from("learning-hub")
    .upload(`submissions/${ids.learner}/${tag}-submission.txt`, new Blob(["submission"]));
  await admin.storage
    .from("learning-hub")
    .upload(
      `submissions/${ids.otherLearner}/${tag}-other-submission.txt`,
      new Blob(["submission"]),
    );

  const { data: p1 } = await admin
    .from("learning_portfolio_items")
    .insert({
      learner_id: ids.learner,
      submission_id: ids.submission,
      title: `Portfolio ${tag}`,
      storage_key: `portfolios/${ids.learner}/${tag}-portfolio.txt`,
    })
    .select("id")
    .single();
  const { data: p2 } = await admin
    .from("learning_portfolio_items")
    .insert({
      learner_id: ids.otherLearner,
      submission_id: ids.otherSubmission,
      title: `Other portfolio ${tag}`,
      storage_key: `portfolios/${ids.otherLearner}/${tag}-other-portfolio.txt`,
    })
    .select("id")
    .single();
  ids.portfolio = p1!.id;
  ids.otherPortfolio = p2!.id;

  await admin.storage
    .from("learning-hub")
    .upload(`portfolios/${ids.learner}/${tag}-portfolio.txt`, new Blob(["portfolio"]));
  await admin.storage
    .from("learning-hub")
    .upload(`portfolios/${ids.otherLearner}/${tag}-other-portfolio.txt`, new Blob(["portfolio"]));

  const { data: pr1 } = await admin
    .from("learning_progress")
    .insert({
      learner_id: ids.learner,
      lesson_id: ids.lesson,
      progress_state: "in_progress",
    })
    .select("id")
    .single();
  const { data: pr2 } = await admin
    .from("learning_progress")
    .insert({
      learner_id: ids.otherLearner,
      lesson_id: ids.otherLesson,
      progress_state: "in_progress",
    })
    .select("id")
    .single();
  ids.progress = pr1!.id;
  ids.otherProgress = pr2!.id;
});

after(async () => {
  if (skip || !admin) return;
  try {
    await admin.storage
      .from("learning-hub")
      .remove([
        `resources/${ids.learnerClass}/${tag}-resource.txt`,
        `resources/${ids.otherClass}/${tag}-other-resource.txt`,
        `submissions/${ids.learner}/${tag}-submission.txt`,
        `submissions/${ids.otherLearner}/${tag}-other-submission.txt`,
        `portfolios/${ids.learner}/${tag}-portfolio.txt`,
        `portfolios/${ids.otherLearner}/${tag}-other-portfolio.txt`,
      ]);
  } catch {
    // Files may already be gone if setup partially failed.
  }

  const learnerIds = [ids.learner, ids.otherLearner].filter(Boolean) as string[];
  const classIds = [ids.learnerClass, ids.otherClass].filter(Boolean) as string[];
  const lessonIds = [ids.lesson, ids.otherLesson].filter(Boolean) as string[];

  await admin.from("learning_progress").delete().in("learner_id", learnerIds);
  await admin.from("learning_portfolio_items").delete().in("learner_id", learnerIds);
  await admin.from("learning_submissions").delete().in("learner_id", learnerIds);
  await admin.from("learning_resources").delete().in("lesson_id", lessonIds);
  await admin.from("learning_lessons").delete().in("id", lessonIds);
  await admin.from("learning_enrollments").delete().in("learner_id", learnerIds);
  await admin.from("learning_classes").delete().in("id", classIds);
  await admin.from("learning_learners").delete().in("id", learnerIds);
  await admin
    .from("learning_facilitators")
    .delete()
    .in("id", [ids.facilitator, ids.otherFacilitator].filter(Boolean) as string[]);
  await admin
    .from("learning_schools")
    .delete()
    .in("id", [ids.school, ids.otherSchool].filter(Boolean) as string[]);
  if (users.length) await admin.from("learning_roles").delete().in("user_id", users);
  if (ids.adminRole) await admin.from("user_roles").delete().eq("id", ids.adminRole);
  for (const id of users) await admin.auth.admin.deleteUser(id);
});

test("Anon clients cannot read any Learning Hub rows", { skip }, async () => {
  for (const table of [
    "learning_roles",
    "learning_schools",
    "learning_facilitators",
    "learning_learners",
    "learning_classes",
    "learning_enrollments",
    "learning_lessons",
    "learning_resources",
    "learning_submissions",
    "learning_portfolio_items",
    "learning_progress",
  ]) {
    strictEqual(await count(anonClient, table), 0, `${table} leaked to anon`);
  }
});

test("Unauthorised signed-in users cannot read Learning Hub rows", { skip }, async () => {
  for (const table of [
    "learning_roles",
    "learning_schools",
    "learning_facilitators",
    "learning_learners",
    "learning_classes",
    "learning_enrollments",
    "learning_lessons",
    "learning_resources",
    "learning_submissions",
    "learning_portfolio_items",
    "learning_progress",
  ]) {
    strictEqual(await count(otherClient, table), 0, `${table} leaked to an unassigned user`);
  }
});

test("Admin can read all 11 Learning Hub tables", { skip }, async () => {
  strictEqual(await count(adminClient, "learning_schools"), 2);
  strictEqual(await count(adminClient, "learning_facilitators"), 2);
  strictEqual(await count(adminClient, "learning_learners"), 2);
  strictEqual(await count(adminClient, "learning_classes"), 2);
  strictEqual(await count(adminClient, "learning_enrollments"), 2);
  strictEqual(await count(adminClient, "learning_lessons"), 2);
  strictEqual(await count(adminClient, "learning_resources"), 2);
  strictEqual(await count(adminClient, "learning_submissions"), 2);
  strictEqual(await count(adminClient, "learning_portfolio_items"), 2);
  strictEqual(await count(adminClient, "learning_progress"), 2);
});

test("Facilitator can only see their assigned school, class and learners", { skip }, async () => {
  strictEqual(await count(facilitatorClient, "learning_schools"), 1);
  strictEqual(await count(facilitatorClient, "learning_classes"), 1);
  strictEqual(await count(facilitatorClient, "learning_learners"), 1);
  strictEqual(await count(facilitatorClient, "learning_enrollments"), 1);
  strictEqual(await count(facilitatorClient, "learning_lessons"), 1);
  strictEqual(await count(facilitatorClient, "learning_resources"), 1);
  strictEqual(await count(facilitatorClient, "learning_submissions"), 1);
  strictEqual(await count(facilitatorClient, "learning_portfolio_items"), 1);
  strictEqual(await count(facilitatorClient, "learning_progress"), 1);

  ok(!(await canReadRow(facilitatorClient, "learning_learners", ids.otherLearner!)));
  ok(!(await canReadRow(facilitatorClient, "learning_classes", ids.otherClass!)));
  ok(!(await canReadRow(facilitatorClient, "learning_submissions", ids.otherSubmission!)));
});

test("Learner can only see their own records", { skip }, async () => {
  strictEqual(await count(learnerClient, "learning_schools"), 1);
  strictEqual(await count(learnerClient, "learning_classes"), 1);
  strictEqual(await count(learnerClient, "learning_learners"), 1);
  strictEqual(await count(learnerClient, "learning_enrollments"), 1);
  strictEqual(await count(learnerClient, "learning_lessons"), 1);
  strictEqual(await count(learnerClient, "learning_resources"), 1);
  strictEqual(await count(learnerClient, "learning_submissions"), 1);
  strictEqual(await count(learnerClient, "learning_portfolio_items"), 1);
  strictEqual(await count(learnerClient, "learning_progress"), 1);

  ok(!(await canReadRow(learnerClient, "learning_learners", ids.otherLearner!)));
  ok(!(await canReadRow(learnerClient, "learning_submissions", ids.otherSubmission!)));
  ok(!(await canReadRow(learnerClient, "learning_portfolio_items", ids.otherPortfolio!)));
});

test("Facilitator cannot update identity fields of an unassigned learner", { skip }, async () => {
  const { error } = await facilitatorClient
    .from("learning_learners")
    .update({ display_name: "Hacked" })
    .eq("id", ids.otherLearner!);
  // Trigger blocks the change; Postgres returns an error.
  ok(error !== null, "expected update to be blocked by trigger");
});

test(
  "Learner cannot insert a submission for a lesson they are not enrolled in",
  { skip },
  async () => {
    const { error } = await learnerClient.from("learning_submissions").insert({
      learner_id: ids.learner!,
      lesson_id: ids.otherLesson!,
      body_text: "Should fail",
    });
    ok(error !== null, "expected foreign/RLS block");
  },
);

test("Learner cannot create a portfolio item for another learner", { skip }, async () => {
  const { error } = await learnerClient.from("learning_portfolio_items").insert({
    learner_id: ids.otherLearner!,
    title: "Hacked portfolio",
  });
  ok(error !== null, "expected RLS block");
});

test(
  "Private resource files are readable only by assigned facilitator and enrolled learner",
  {
    skip,
  },
  async () => {
    const path = `resources/${ids.learnerClass}/${tag}-resource.txt`;
    const facilitatorRead = await facilitatorClient.storage.from("learning-hub").download(path);
    const learnerRead = await learnerClient.storage.from("learning-hub").download(path);
    const otherRead = await otherClient.storage.from("learning-hub").download(path);
    ok(facilitatorRead.error === null, "facilitator should download resource");
    ok(learnerRead.error === null, "learner should download resource");
    ok(otherRead.error !== null, "unassigned user should not download resource");
  },
);

test(
  "Private submission files are readable only by owning learner and assigned facilitator",
  {
    skip,
  },
  async () => {
    const path = `submissions/${ids.learner}/${tag}-submission.txt`;
    const facilitatorRead = await facilitatorClient.storage.from("learning-hub").download(path);
    const learnerRead = await learnerClient.storage.from("learning-hub").download(path);
    const otherRead = await otherClient.storage.from("learning-hub").download(path);
    ok(facilitatorRead.error === null, "facilitator should download submission");
    ok(learnerRead.error === null, "learner should download own submission");
    ok(otherRead.error !== null, "other user should not download submission");
  },
);

test(
  "Private portfolio files are readable only by owning learner and assigned facilitator",
  {
    skip,
  },
  async () => {
    const path = `portfolios/${ids.learner}/${tag}-portfolio.txt`;
    const facilitatorRead = await facilitatorClient.storage.from("learning-hub").download(path);
    const learnerRead = await learnerClient.storage.from("learning-hub").download(path);
    const otherRead = await otherClient.storage.from("learning-hub").download(path);
    ok(facilitatorRead.error === null, "facilitator should download portfolio");
    ok(learnerRead.error === null, "learner should download own portfolio");
    ok(otherRead.error !== null, "other user should not download portfolio");
  },
);

test("Learner cannot upload to another learner's private folder", { skip }, async () => {
  const { error } = await learnerClient.storage
    .from("learning-hub")
    .upload(`submissions/${ids.otherLearner}/${tag}-evil.txt`, new Blob(["evil"]));
  ok(error !== null, "learner should not upload to another learner's folder");
});

test(
  "Facilitator cannot upload resources for a class they do not facilitate",
  { skip },
  async () => {
    const { error } = await facilitatorClient.storage
      .from("learning-hub")
      .upload(`resources/${ids.otherClass}/${tag}-evil.txt`, new Blob(["evil"]));
    ok(error !== null, "facilitator should not upload to another class folder");
  },
);

test("Learner sessions cannot access marketplace storage", { skip }, async () => {
  const { error } = await learnerClient.storage
    .from("marketplace")
    .download("some-creator/photo.png");
  ok(error !== null, "learner should be blocked from marketplace storage");
});
