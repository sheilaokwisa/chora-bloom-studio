// Learning Hub server functions: modules, lessons, materials, lesson review and the
// super admin dashboard. Every handler checks learning_is_admin() and relies on
// RLS + triggers for enforcement. Publishing only happens through review.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertLearningAdmin, fail, hub, unwrap } from "./learning-hub.access";
import { isResourceKeyForLesson } from "./learning-hub.rules";

const uuid = z.string().uuid();
const uuidInput = z.object({ id: uuid });

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export const getLearningOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      schools,
      learners,
      facilitators,
      classes,
      modules,
      lessons,
      assignments,
      awaitingReview,
      attendance,
      progress,
      launch,
      pendingRequests,
    ] = await Promise.all([
      sb
        .from("learning_schools")
        .select("id", { count: "exact", head: true })
        .eq("status", "active"),
      sb.from("learning_learners").select("status"),
      sb
        .from("learning_facilitators")
        .select("id", { count: "exact", head: true })
        .eq("active", true),
      sb
        .from("learning_classes")
        .select("id", { count: "exact", head: true })
        .eq("status", "active"),
      sb.from("learning_modules").select("id, status"),
      sb
        .from("learning_lessons")
        .select("id, status, approval_status")
        .not("module_id", "is", null),
      sb
        .from("learning_assignments")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      sb
        .from("learning_submissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "submitted"),
      sb.from("learning_attendance").select("status").gte("session_date", since.slice(0, 10)),
      sb.from("learning_progress").select("progress_state"),
      sb
        .from("learning_launch_settings")
        .select("learner_signin_enabled, approval_reference")
        .eq("id", 1)
        .maybeSingle(),
      sb
        .from("learning_access_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);
    fail(pendingRequests.error);
    for (const r of [
      schools,
      learners,
      facilitators,
      classes,
      modules,
      lessons,
      assignments,
      awaitingReview,
      attendance,
      progress,
    ]) {
      fail(r.error);
    }

    const learnerRows = (learners.data ?? []) as { status: string }[];
    const moduleRows = (modules.data ?? []) as { status: string }[];
    const lessonRows = (lessons.data ?? []) as { status: string; approval_status: string }[];
    const attendanceRows = (attendance.data ?? []) as { status: string }[];
    const progressRows = (progress.data ?? []) as { progress_state: string }[];

    const count = (rows: { status: string }[], value: string) =>
      rows.filter((r) => r.status === value).length;
    return {
      schoolsActive: schools.count ?? 0,
      facilitatorsActive: facilitators.count ?? 0,
      classesActive: classes.count ?? 0,
      learners: {
        total: learnerRows.length,
        active: count(learnerRows, "active"),
        pendingConsent: count(learnerRows, "pending_consent"),
        suspended: count(learnerRows, "suspended"),
      },
      modules: { total: moduleRows.length, published: count(moduleRows, "published") },
      lessons: {
        total: lessonRows.length,
        published: count(lessonRows, "published"),
        awaitingReview: lessonRows.filter((l) => l.approval_status === "pending_review").length,
      },
      assignmentsPublished: assignments.count ?? 0,
      submissionsAwaitingReview: awaitingReview.count ?? 0,
      attendanceRate30d: attendanceRows.length
        ? Math.round(
            (attendanceRows.filter((a) => a.status === "present" || a.status === "late").length /
              attendanceRows.length) *
              100,
          )
        : null,
      progressCompleted: progressRows.filter((p) => p.progress_state === "completed").length,
      progressRecords: progressRows.length,
      pendingRequests: pendingRequests.count ?? 0,
      launch: {
        learnerSignInEnabled: Boolean(launch.data?.learner_signin_enabled),
        approvalReference: (launch.data?.approval_reference as string | null) ?? null,
      },
    };
  });

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------
export const listModules = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const { data, error } = await hub(context.supabase)
      .from("learning_modules")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    fail(error);
    return (data ?? []) as {
      id: string;
      title: string;
      description: string | null;
      program_slug: string | null;
      sort_order: number;
      status: string;
      price_kes: number | null;
      currency: string;
      created_at: string;
      updated_at: string;
    }[];
  });

const moduleInput = z.object({
  id: uuid.optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  program_slug: z.string().max(100).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published", "archived"]),
  price_kes: z.number().int().min(0).optional().nullable(),
  currency: z.string().max(3).default("KES"),
});

export const upsertModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => moduleInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const payload = {
      title: data.title,
      description: data.description ?? null,
      program_slug: data.program_slug ?? null,
      sort_order: data.sort_order,
      status: data.status,
      price_kes: data.price_kes ?? null,
      currency: data.currency,
    };
    if (data.id) {
      const { error } = await sb.from("learning_modules").update(payload).eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const inserted = unwrap(
      await sb.from("learning_modules").insert(payload).select("id").single(),
    );
    return { id: inserted.id as string };
  });

export const deleteModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_modules")
      .delete()
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------
export const listLessons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ moduleId: uuid }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const rows = unwrap(
      await hub(context.supabase)
        .from("learning_lessons")
        .select("*")
        .eq("module_id", data.moduleId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    );
    return (rows ?? []) as {
      id: string;
      module_id: string;
      class_id: string | null;
      title: string;
      content: string | null;
      sort_order: number;
      status: string;
      approval_status: string;
      created_by: string | null;
      submitted_at: string | null;
      reviewed_at: string | null;
      reviewed_by: string | null;
      review_notes: string | null;
      created_at: string;
      updated_at: string;
    }[];
  });

// Authoring cannot set "published" or "submitted": publishing is only possible
// through review, and submission goes through submitLessonForReview.
const lessonInput = z.object({
  id: uuid.optional(),
  module_id: uuid,
  title: z.string().trim().min(1).max(200),
  content: z.string().max(50000).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "archived"]).default("draft"),
});

export const upsertLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => lessonInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const payload = {
      module_id: data.module_id,
      title: data.title,
      content: data.content ?? null,
      sort_order: data.sort_order,
      status: data.status,
    };
    if (data.id) {
      // Editing never changes review or publish state. Only archive/unarchive does.
      const existing = unwrap(
        await sb.from("learning_lessons").select("status").eq("id", data.id).single(),
      );
      let status: string = existing.status;
      if (data.status === "archived") status = "archived";
      else if (existing.status === "archived") status = "draft";
      const { error } = await sb
        .from("learning_lessons")
        .update({ ...payload, status })
        .eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const inserted = unwrap(
      await sb
        .from("learning_lessons")
        .insert({ ...payload, created_by: context.userId })
        .select("id")
        .single(),
    );
    return { id: inserted.id as string };
  });

export const deleteLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_lessons")
      .delete()
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

export const submitLessonForReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase).rpc("submit_learning_lesson_for_review", {
      _lesson_id: data.id,
    });
    fail(error);
    return { ok: true };
  });

const reviewInput = z.object({
  lessonId: uuid,
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(2000).optional().nullable(),
});

export const reviewLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => reviewInput.parse(d))
  .handler(async ({ context, data }) => {
    // Authorisation: RLS limits this to administrators and tutors of the lesson's module.
    const { error } = await hub(context.supabase).rpc("review_learning_lesson", {
      _lesson_id: data.lessonId,
      _decision: data.decision,
      _notes: data.notes ?? null,
    });
    fail(error);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Materials (files only; uploaded from the browser under resources/<lesson_id>/). Admins and module tutors.
// ---------------------------------------------------------------------------
export const listLessonMaterials = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ lessonId: uuid }).parse(d))
  .handler(async ({ context, data }) => {
    // Authorisation: RLS limits this to administrators and tutors of the lesson's module.
    const rows = unwrap(
      await hub(context.supabase)
        .from("learning_resources")
        .select("id, lesson_id, title, storage_key, media_type, sort_order, created_at")
        .eq("lesson_id", data.lessonId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    );
    return (rows ?? []) as {
      id: string;
      lesson_id: string;
      title: string;
      storage_key: string;
      media_type: string;
      sort_order: number;
      created_at: string;
    }[];
  });

const materialInput = z.object({
  lessonId: uuid,
  title: z.string().trim().min(1).max(200),
  storageKey: z.string().min(1).max(500),
  mediaType: z.string().min(1).max(200),
});

export const addLessonMaterial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => materialInput.parse(d))
  .handler(async ({ context, data }) => {
    // Authorisation: RLS limits this to administrators and tutors of the lesson's module.
    if (!isResourceKeyForLesson(data.storageKey, data.lessonId)) {
      throw new Error("Materials must be uploaded to their lesson folder.");
    }
    const sb = hub(context.supabase);
    const { data: last } = await sb
      .from("learning_resources")
      .select("sort_order")
      .eq("lesson_id", data.lessonId)
      .order("sort_order", { ascending: false })
      .limit(1);
    const nextOrder = ((last?.[0]?.sort_order as number | undefined) ?? -1) + 1;
    const inserted = unwrap(
      await sb
        .from("learning_resources")
        .insert({
          lesson_id: data.lessonId,
          title: data.title,
          storage_key: data.storageKey,
          media_type: data.mediaType,
          sort_order: nextOrder,
        })
        .select("id")
        .single(),
    );
    return { id: inserted.id as string };
  });

export const deleteLessonMaterial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    // Authorisation: RLS limits this to administrators and tutors of the lesson's module.
    const sb = hub(context.supabase);
    const row = unwrap(
      await sb.from("learning_resources").select("storage_key").eq("id", data.id).single(),
    );
    const { error } = await sb.from("learning_resources").delete().eq("id", data.id);
    fail(error);
    // Remove the stored file too; the row is already gone, so a failure here only leaves an orphan.
    await sb.storage.from("learning-hub").remove([row.storage_key as string]);
    return { ok: true };
  });
