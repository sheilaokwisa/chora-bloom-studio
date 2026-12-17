/* eslint-disable @typescript-eslint/no-explicit-any -- Learning Hub tables are not in the generated Supabase types yet; joined rows are normalised in each handler. */
// Tutor workspace: the modules an administrator has assigned, their lessons
// (submodules), materials and assignments. Every write is checked by RLS
// (module tutor = author permissions); the server adds clear messages on top.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fail, hub } from "./learning-hub.access";
import { ASSIGNMENT_KINDS, ASSIGNMENT_STATUSES } from "./learning-hub.rules";

const uuid = z.string().uuid();

export const getTutorWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = hub(context.supabase);
    const { data: assignments, error: assignError } = await sb
      .from("learning_module_tutor_assignments")
      .select("module_id, role")
      .eq("tutor_user_id", context.userId);
    fail(assignError);

    const moduleIds = ((assignments ?? []) as { module_id: string }[]).map((a) => a.module_id);
    if (moduleIds.length === 0) {
      return { modules: [], classes: [], assignments: [] };
    }

    const [modules, lessons, classes, scheduled] = await Promise.all([
      sb
        .from("learning_modules")
        .select("id, title, description, program_slug, status")
        .in("id", moduleIds)
        .order("sort_order", { ascending: true }),
      sb
        .from("learning_lessons")
        .select(
          "id, module_id, title, content, sort_order, status, approval_status, review_notes, created_by, submitted_at, reviewed_at",
        )
        .in("module_id", moduleIds)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      sb
        .from("learning_classes")
        .select("id, name, program_slug, status")
        .eq("status", "active")
        .order("name", { ascending: true }),
      sb
        .from("learning_assignments")
        .select(
          "id, class_id, lesson_id, title, kind, due_at, status, learning_classes(name), learning_lessons(title, module_id)",
        )
        .order("created_at", { ascending: false }),
    ]);
    fail(modules.error);
    fail(lessons.error);
    fail(classes.error);
    fail(scheduled.error);

    const roleByModule = new Map(
      ((assignments ?? []) as any[]).map((a) => [a.module_id as string, a.role as string]),
    );
    const lessonsByModule = new Map<string, any[]>();
    for (const l of (lessons.data ?? []) as any[]) {
      const list = lessonsByModule.get(l.module_id) ?? [];
      list.push(l);
      lessonsByModule.set(l.module_id, list);
    }

    return {
      modules: ((modules.data ?? []) as any[]).map((m) => ({
        id: m.id as string,
        title: m.title as string,
        description: (m.description as string | null) ?? "",
        programSlug: (m.program_slug as string | null) ?? null,
        status: m.status as string,
        role: (roleByModule.get(m.id) ?? "tutor") as string,
        lessons: (lessonsByModule.get(m.id) ?? []).map((l) => ({
          id: l.id as string,
          title: l.title as string,
          content: (l.content as string | null) ?? "",
          sortOrder: l.sort_order as number,
          status: l.status as string,
          approvalStatus: l.approval_status as string,
          reviewNotes: (l.review_notes as string | null) ?? null,
          isAuthor: l.created_by === context.userId,
        })),
      })),
      classes: (classes.data ?? []) as {
        id: string;
        name: string;
        program_slug: string | null;
        status: string;
      }[],
      assignments: ((scheduled.data ?? []) as any[])
        .filter((a) => moduleIds.includes(a.learning_lessons?.module_id))
        .map((a) => ({
          id: a.id as string,
          classId: a.class_id as string,
          className: (a.learning_classes?.name as string | undefined) ?? "",
          lessonId: a.lesson_id as string,
          lessonTitle: (a.learning_lessons?.title as string | undefined) ?? "",
          title: a.title as string,
          kind: a.kind as string,
          dueAt: (a.due_at as string | null) ?? null,
          status: a.status as string,
        })),
    };
  });

const lessonInput = z.object({
  id: uuid.optional(),
  moduleId: uuid,
  title: z.string().trim().min(2).max(200),
  content: z.string().max(50000).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

/** Create or edit a lesson in a module you tutor. Publishing is a separate review step. */
export const saveTutorLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => lessonInput.parse(d))
  .handler(async ({ context, data }) => {
    const sb = hub(context.supabase);
    if (data.id) {
      const { error } = await sb
        .from("learning_lessons")
        .update({ title: data.title, content: data.content ?? null, sort_order: data.sortOrder })
        .eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const { data: row, error } = await sb
      .from("learning_lessons")
      .insert({
        module_id: data.moduleId,
        title: data.title,
        content: data.content ?? null,
        sort_order: data.sortOrder,
        status: "draft",
        created_by: context.userId,
      })
      .select("id")
      .single();
    fail(error);
    return { id: (row as any).id as string };
  });

export const submitTutorLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await hub(context.supabase).rpc("submit_learning_lesson_for_review", {
      _lesson_id: data.id,
    });
    fail(error);
    return { ok: true };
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

/** Assign work to a class from a lesson you tutor. RLS limits this to your modules. */
export const saveTutorAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => assignmentInput.parse(d))
  .handler(async ({ context, data }) => {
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
    const { data: row, error } = await sb
      .from("learning_assignments")
      .insert({ ...payload, created_by: context.userId })
      .select("id")
      .single();
    fail(error);
    return { id: (row as any).id as string };
  });
