/* eslint-disable @typescript-eslint/no-explicit-any -- Learning Hub tables are not in the generated Supabase types yet; joined rows are normalised in each handler. */
// Learning Hub server functions: assignments and projects, submission review,
// attendance and progress. Admin-only; facilitator scoping is enforced by RLS.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertLearningAdmin, fail, hub, unwrap } from "./learning-hub.access";
import {
  ATTENDANCE_STATUSES,
  ASSIGNMENT_KINDS,
  ASSIGNMENT_STATUSES,
  PROGRESS_STATES,
} from "./learning-hub.rules";

const uuid = z.string().uuid();
const uuidInput = z.object({ id: uuid });
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date");

// ---------------------------------------------------------------------------
// Assignments and projects
// ---------------------------------------------------------------------------
export const listAssignments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ classId: uuid.optional() }).parse(d ?? {}))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    let query = hub(context.supabase)
      .from("learning_assignments")
      .select(
        "id, class_id, lesson_id, title, instructions, kind, due_at, status, created_at, learning_classes(name), learning_lessons(title)",
      )
      .order("created_at", { ascending: false });
    if (data.classId) query = query.eq("class_id", data.classId);
    const rows = unwrap(await query);
    return (rows ?? []).map((r: any) => ({
      id: r.id as string,
      classId: r.class_id as string,
      className: (r.learning_classes?.name as string | undefined) ?? "",
      lessonId: r.lesson_id as string,
      lessonTitle: (r.learning_lessons?.title as string | undefined) ?? "",
      title: r.title as string,
      instructions: (r.instructions as string | null) ?? "",
      kind: r.kind as (typeof ASSIGNMENT_KINDS)[number],
      dueAt: (r.due_at as string | null) ?? null,
      status: r.status as (typeof ASSIGNMENT_STATUSES)[number],
    }));
  });

const assignmentInput = z.object({
  id: uuid.optional(),
  classId: uuid,
  lessonId: uuid,
  title: z.string().trim().min(2).max(200),
  instructions: z.string().max(5000).optional().nullable(),
  kind: z.enum(ASSIGNMENT_KINDS),
  dueAt: z.string().datetime().optional().nullable(),
  status: z.enum(ASSIGNMENT_STATUSES),
});

export const upsertAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => assignmentInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const payload = {
      class_id: data.classId,
      lesson_id: data.lessonId,
      title: data.title,
      instructions: data.instructions ?? null,
      kind: data.kind,
      due_at: data.dueAt ?? null,
      status: data.status,
    };
    const sb = hub(context.supabase);
    if (data.id) {
      const { error } = await sb.from("learning_assignments").update(payload).eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const row = unwrap(
      await sb
        .from("learning_assignments")
        .insert({ ...payload, created_by: context.userId })
        .select("id")
        .single(),
    );
    return { id: row.id as string };
  });

export const deleteAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_assignments")
      .delete()
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

/** Lessons a class delivers: its own lessons plus published programme-matched module lessons. */
export const listDeliverableLessons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ classId: uuid }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const cls = unwrap(
      await sb.from("learning_classes").select("program_slug").eq("id", data.classId).single(),
    );

    const [own, modules] = await Promise.all([
      sb.from("learning_lessons").select("id, title, status").eq("class_id", data.classId),
      cls.program_slug
        ? sb.from("learning_modules").select("id, title").eq("program_slug", cls.program_slug)
        : Promise.resolve({ data: [], error: null }),
    ]);
    fail(own.error);
    fail(modules.error);
    const moduleIds = ((modules.data ?? []) as { id: string }[]).map((m) => m.id);
    const moduleLessons = moduleIds.length
      ? await sb
          .from("learning_lessons")
          .select("id, title, status, module_id")
          .in("module_id", moduleIds)
      : { data: [], error: null };
    fail(moduleLessons.error);

    const seen = new Map<string, { id: string; title: string; status: string }>();
    for (const l of [...(own.data ?? []), ...(moduleLessons.data ?? [])] as any[]) {
      seen.set(l.id, { id: l.id, title: l.title, status: l.status });
    }
    return [...seen.values()].sort((a, b) => a.title.localeCompare(b.title));
  });

// ---------------------------------------------------------------------------
// Submissions
// ---------------------------------------------------------------------------
export const listSubmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ assignmentId: uuid }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const rows = unwrap(
      await hub(context.supabase)
        .from("learning_submissions")
        .select(
          "id, learner_id, body_text, storage_key, status, facilitator_feedback, submitted_at, reviewed_at, learning_learners(display_name, learner_code)",
        )
        .eq("assignment_id", data.assignmentId)
        .order("submitted_at", { ascending: false }),
    );
    return (rows ?? []).map((r: any) => ({
      id: r.id as string,
      learnerId: r.learner_id as string,
      learnerName: (r.learning_learners?.display_name as string | undefined) ?? "",
      learnerCode: (r.learning_learners?.learner_code as string | undefined) ?? "",
      bodyText: (r.body_text as string | null) ?? "",
      storageKey: (r.storage_key as string | null) ?? null,
      status: r.status as "submitted" | "needs_revision" | "reviewed",
      feedback: (r.facilitator_feedback as string | null) ?? "",
      submittedAt: r.submitted_at as string,
      reviewedAt: (r.reviewed_at as string | null) ?? null,
    }));
  });

export const reviewSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: uuid,
        status: z.enum(["needs_revision", "reviewed"]),
        feedback: z.string().max(5000).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_submissions")
      .update({ status: data.status, facilitator_feedback: data.feedback ?? null })
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------
export const getAttendanceSheet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ classId: uuid, sessionDate: dateString }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const [enrolments, records] = await Promise.all([
      sb
        .from("learning_enrollments")
        .select("learner_id, learning_learners(display_name, learner_code)")
        .eq("class_id", data.classId)
        .eq("status", "active"),
      sb
        .from("learning_attendance")
        .select("learner_id, status, notes")
        .eq("class_id", data.classId)
        .eq("session_date", data.sessionDate),
    ]);
    fail(enrolments.error);
    fail(records.error);
    const byLearner = new Map<string, { status: string; notes: string | null }>();
    for (const r of (records.data ?? []) as any[]) {
      byLearner.set(r.learner_id, { status: r.status, notes: r.notes });
    }
    return ((enrolments.data ?? []) as any[])
      .map((e) => ({
        learnerId: e.learner_id as string,
        displayName: (e.learning_learners?.display_name as string) ?? "",
        learnerCode: (e.learning_learners?.learner_code as string) ?? "",
        status:
          (byLearner.get(e.learner_id)?.status as
            (typeof ATTENDANCE_STATUSES)[number] | undefined) ?? null,
        notes: byLearner.get(e.learner_id)?.notes ?? "",
      }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  });

export const saveAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        classId: uuid,
        sessionDate: dateString,
        records: z
          .array(
            z.object({
              learnerId: uuid,
              status: z.enum(ATTENDANCE_STATUSES),
              notes: z.string().max(500).optional().nullable(),
            }),
          )
          .max(500),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    if (data.records.length === 0) return { saved: 0 };
    const { error } = await hub(context.supabase)
      .from("learning_attendance")
      .upsert(
        data.records.map((r) => ({
          class_id: data.classId,
          learner_id: r.learnerId,
          session_date: data.sessionDate,
          status: r.status,
          notes: r.notes ?? null,
          recorded_by: context.userId,
        })),
        { onConflict: "class_id,learner_id,session_date" },
      );
    fail(error);
    return { saved: data.records.length };
  });

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------
export const getClassProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ classId: uuid }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const [lessons, enrolments] = await Promise.all([
      listDeliverableLessonsFor(context, data.classId),
      sb
        .from("learning_enrollments")
        .select("learner_id, learning_learners(display_name, learner_code)")
        .eq("class_id", data.classId)
        .eq("status", "active"),
    ]);
    fail(enrolments.error);
    const lessonIds = lessons.map((l) => l.id);
    const progress = lessonIds.length
      ? await sb
          .from("learning_progress")
          .select("learner_id, lesson_id, progress_state, facilitator_notes")
          .in("lesson_id", lessonIds)
      : { data: [], error: null };
    fail(progress.error);

    const byKey = new Map<string, { state: string; notes: string | null }>();
    for (const p of (progress.data ?? []) as any[]) {
      byKey.set(`${p.learner_id}:${p.lesson_id}`, {
        state: p.progress_state,
        notes: p.facilitator_notes,
      });
    }
    return {
      lessons,
      learners: ((enrolments.data ?? []) as any[])
        .map((e) => ({
          learnerId: e.learner_id as string,
          displayName: (e.learning_learners?.display_name as string) ?? "",
          learnerCode: (e.learning_learners?.learner_code as string) ?? "",
          states: lessons.map((l) => ({
            lessonId: l.id,
            state:
              (byKey.get(`${e.learner_id}:${l.id}`)?.state as
                (typeof PROGRESS_STATES)[number] | undefined) ?? "not_started",
          })),
        }))
        .sort((a, b) => a.displayName.localeCompare(b.displayName)),
    };
  });

async function listDeliverableLessonsFor(
  context: { supabase: unknown },
  classId: string,
): Promise<{ id: string; title: string; status: string }[]> {
  const sb = hub(context.supabase);
  const cls = unwrap(
    await sb.from("learning_classes").select("program_slug").eq("id", classId).single(),
  );
  const modules = unwrap(
    cls.program_slug
      ? await sb.from("learning_modules").select("id").eq("program_slug", cls.program_slug)
      : { data: [], error: null },
  );
  const moduleIds = ((modules ?? []) as { id: string }[]).map((m) => m.id);
  const [own, fromModules] = await Promise.all([
    sb
      .from("learning_lessons")
      .select("id, title, status")
      .eq("class_id", classId)
      .eq("status", "published"),
    moduleIds.length
      ? sb
          .from("learning_lessons")
          .select("id, title, status")
          .in("module_id", moduleIds)
          .eq("status", "published")
      : Promise.resolve({ data: [], error: null }),
  ]);
  fail(own.error);
  fail(fromModules.error);
  const map = new Map<string, { id: string; title: string; status: string }>();
  for (const l of [...(own.data ?? []), ...(fromModules.data ?? [])] as any[]) map.set(l.id, l);
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export const setLearnerProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        learnerId: uuid,
        lessonId: uuid,
        state: z.enum(PROGRESS_STATES),
        notes: z.string().max(2000).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const facilitator = unwrap(
      await sb
        .from("learning_facilitators")
        .select("id")
        .eq("user_id", context.userId)
        .maybeSingle(),
    );
    const { error } = await sb.from("learning_progress").upsert(
      {
        learner_id: data.learnerId,
        lesson_id: data.lessonId,
        progress_state: data.state,
        facilitator_notes: data.notes ?? null,
        recorded_by: (facilitator?.id as string | undefined) ?? null,
      },
      { onConflict: "learner_id,lesson_id" },
    );
    fail(error);
    return { ok: true };
  });
