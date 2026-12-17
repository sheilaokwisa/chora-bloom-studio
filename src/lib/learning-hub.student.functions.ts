/* eslint-disable @typescript-eslint/no-explicit-any -- Learning Hub tables are not in the generated Supabase types yet; joined rows are normalised in each handler. */
// Student portal: a learner sees only their own record, their enrolled classes,
// published lessons, their progress, assignments and submissions. RLS enforces
// all of it; these handlers shape the data for the page.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fail, hub } from "./learning-hub.access";
import { attendanceRate, type AttendanceStatus } from "./learning-hub.rules";

const uuid = z.string().uuid();

export const getStudentPortal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = hub(context.supabase);
    const { data: learner, error: learnerError } = await sb
      .from("learning_learners")
      .select(
        "id, learner_code, display_name, status, date_of_birth, guardian_name, consent_recorded_at, learning_schools(name)",
      )
      .eq("auth_user_id", context.userId)
      .maybeSingle();
    fail(learnerError);
    if (!learner) return { learner: null } as const;

    const learnerId = (learner as any).id as string;
    const [enrolments, lessons, progress, assignments, submissions, attendance] = await Promise.all(
      [
        sb
          .from("learning_enrollments")
          .select(
            "class_id, learning_classes(name, program_slug, learning_facilitators(display_name), learning_terms(name))",
          )
          .eq("learner_id", learnerId)
          .eq("status", "active"),
        sb
          .from("learning_lessons")
          .select("id, module_id, title, content, sort_order, learning_modules(title, description)")
          .eq("status", "published")
          .order("sort_order", { ascending: true }),
        sb
          .from("learning_progress")
          .select("lesson_id, progress_state, facilitator_notes")
          .eq("learner_id", learnerId),
        sb
          .from("learning_assignments")
          .select(
            "id, class_id, lesson_id, title, instructions, kind, due_at, learning_lessons(title)",
          )
          .eq("status", "published")
          .order("due_at", { ascending: true, nullsFirst: false }),
        sb
          .from("learning_submissions")
          .select("id, assignment_id, lesson_id, status, facilitator_feedback, submitted_at")
          .eq("learner_id", learnerId)
          .order("submitted_at", { ascending: false }),
        sb.from("learning_attendance").select("status").eq("learner_id", learnerId),
      ],
    );
    for (const r of [enrolments, lessons, progress, assignments, submissions, attendance])
      fail(r.error);

    const progressByLesson = new Map(
      ((progress.data ?? []) as any[]).map((p) => [p.lesson_id as string, p as any]),
    );
    const submittedAssignments = new Set(
      ((submissions.data ?? []) as any[]).map((s) => s.assignment_id as string | null),
    );

    const modules = new Map<
      string,
      { id: string; title: string; description: string; lessons: any[] }
    >();
    for (const l of (lessons.data ?? []) as any[]) {
      const key = l.module_id as string;
      const entry = modules.get(key) ?? {
        id: key,
        title: (l.learning_modules?.title as string) ?? "Module",
        description: (l.learning_modules?.description as string | null) ?? "",
        lessons: [],
      };
      const p = progressByLesson.get(l.id as string);
      entry.lessons.push({
        id: l.id as string,
        title: l.title as string,
        content: (l.content as string | null) ?? "",
        state: (p?.progress_state as string | undefined) ?? "not_started",
        notes: (p?.facilitator_notes as string | null) ?? null,
      });
      modules.set(key, entry);
    }

    const completed = ((progress.data ?? []) as any[]).filter(
      (p) => p.progress_state === "completed",
    ).length;
    const lessonCount = (lessons.data ?? []).length;

    return {
      learner: {
        id: learnerId,
        learnerCode: (learner as any).learner_code as string,
        displayName: (learner as any).display_name as string,
        status: (learner as any).status as string,
        schoolName: ((learner as any).learning_schools?.name as string | undefined) ?? "",
        dateOfBirth: ((learner as any).date_of_birth as string | null) ?? null,
        guardianName: ((learner as any).guardian_name as string | null) ?? null,
        consentRecorded: Boolean((learner as any).consent_recorded_at),
      },
      classes: ((enrolments.data ?? []) as any[]).map((e) => ({
        id: e.class_id as string,
        name: (e.learning_classes?.name as string) ?? "Class",
        programSlug: (e.learning_classes?.program_slug as string | null) ?? null,
        facilitatorName:
          (e.learning_classes?.learning_facilitators?.display_name as string | undefined) ?? "",
        termName: (e.learning_classes?.learning_terms?.name as string | undefined) ?? "",
      })),
      modules: [...modules.values()],
      progress: {
        completed,
        total: lessonCount,
        percent: lessonCount ? Math.round((completed / lessonCount) * 100) : 0,
      },
      assignments: ((assignments.data ?? []) as any[]).map((a) => ({
        id: a.id as string,
        classId: a.class_id as string,
        title: a.title as string,
        instructions: (a.instructions as string | null) ?? "",
        kind: a.kind as string,
        dueAt: (a.due_at as string | null) ?? null,
        lessonTitle: (a.learning_lessons?.title as string | undefined) ?? "",
        submitted: submittedAssignments.has(a.id as string),
      })),
      submissions: ((submissions.data ?? []) as any[]).map((s) => ({
        id: s.id as string,
        assignmentId: (s.assignment_id as string | null) ?? null,
        status: s.status as string,
        feedback: (s.facilitator_feedback as string | null) ?? null,
        submittedAt: s.submitted_at as string,
      })),
      attendanceRate: attendanceRate(
        ((attendance.data ?? []) as { status: AttendanceStatus }[]).map((a) => a.status),
      ),
    };
  });

export const submitAssignmentWork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ assignmentId: uuid, bodyText: z.string().trim().min(3).max(20000) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const sb = hub(context.supabase);
    const { data: learner, error: learnerError } = await sb
      .from("learning_learners")
      .select("id")
      .eq("auth_user_id", context.userId)
      .maybeSingle();
    fail(learnerError);
    if (!learner) throw new Error("Your learner record is not active yet.");

    const { data: assignment, error: assignmentError } = await sb
      .from("learning_assignments")
      .select("id, lesson_id, status")
      .eq("id", data.assignmentId)
      .maybeSingle();
    fail(assignmentError);
    if (!assignment || assignment.status !== "published")
      throw new Error("This assignment is not open.");

    const { error } = await sb.from("learning_submissions").insert({
      learner_id: (learner as any).id,
      lesson_id: (assignment as any).lesson_id,
      assignment_id: data.assignmentId,
      body_text: data.bodyText,
      status: "submitted",
    });
    fail(error);
    return { ok: true };
  });
