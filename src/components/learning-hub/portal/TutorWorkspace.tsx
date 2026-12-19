import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Paperclip,
  Pencil,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { reviewLesson } from "@/lib/learning-hub.functions";
import {
  getTutorWorkspace,
  saveTutorAssignment,
  saveTutorLesson,
  submitTutorLesson,
} from "@/lib/learning-hub.tutor.functions";
import { ASSIGNMENT_KINDS, ASSIGNMENT_STATUSES } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Field, Loading } from "../kit";
import { formatDate, nativeFieldClass } from "../format";
import { LessonMaterials } from "../LessonMaterials";
import { StatusBadge } from "../StatusBadge";

type Lesson = {
  id: string;
  title: string;
  content: string;
  sortOrder: number;
  status: string;
  approvalStatus: string;
  reviewNotes: string | null;
  isAuthor: boolean;
};
type Module = {
  id: string;
  title: string;
  description: string;
  programSlug: string | null;
  status: string;
  role: string;
  lessons: Lesson[];
};
export type Workspace = {
  modules: Module[];
  classes: { id: string; name: string }[];
  assignments: {
    id: string;
    classId: string;
    className: string;
    lessonId: string;
    lessonTitle: string;
    title: string;
    kind: string;
    dueAt: string | null;
    status: string;
  }[];
};

/** `preview` supplies sample data and skips the server call (preview route only). */
export function TutorWorkspace({ preview }: { preview?: Workspace }) {
  const queryClient = useQueryClient();
  const fn = useServerFn(getTutorWorkspace);
  const q = useQuery({ queryKey: ["tutor-workspace"], queryFn: () => fn(), enabled: !preview });
  const [moduleId, setModuleId] = useState<string | null>(null);

  if (!preview && q.isLoading) return <Loading />;
  if (!preview && q.error) return <ErrorNote error={q.error} />;
  const ws = (preview ?? q.data) as Workspace;
  if (ws.modules.length === 0) {
    return (
      <EmptyState>
        You have no modules yet. An administrator assigns tutors and reviewers to modules from the
        Learning Hub.
      </EmptyState>
    );
  }

  const selected = ws.modules.find((m) => m.id === (moduleId ?? ws.modules[0].id)) ?? ws.modules[0];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["tutor-workspace"] });
  const reviewQueue = ws.modules
    .filter((m) => m.role === "reviewer" || m.role === "both")
    .flatMap((m) =>
      m.lessons
        .filter((l) => l.approvalStatus === "pending_review" && !l.isAuthor)
        .map((l) => ({ ...l, moduleTitle: m.title, moduleId: m.id })),
    );

  return (
    <div className="space-y-8">
      <section aria-labelledby="modules-title">
        <h2 id="modules-title" className="sr-only">
          Your modules
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {ws.modules.map((m, i) => {
            const active = m.id === selected.id;
            const published = m.lessons.filter((l) => l.status === "published").length;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setModuleId(m.id)}
                aria-pressed={active}
                className={`rounded-2xl border p-6 text-left transition ${active ? "border-brand-gold bg-card shadow-lg" : "border-border bg-card/70 hover:bg-card"}`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-display text-3xl text-brand-gold">0{i + 1}</span>
                  <StatusBadge status={m.role === "both" ? "both" : m.role} />
                </div>
                <p className="mt-4 font-display text-xl">{m.title}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {m.lessons.length} lesson{m.lessons.length === 1 ? "" : "s"} · {published}{" "}
                  published
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {reviewQueue.length > 0 ? <ReviewQueue items={reviewQueue} onDone={refresh} /> : null}

      <ModuleLessons
        module={selected}
        classes={ws.classes}
        assignments={ws.assignments.filter(
          (a) => a.lessonId && selected.lessons.some((l) => l.id === a.lessonId),
        )}
        onChanged={refresh}
      />
    </div>
  );
}

function ReviewQueue({
  items,
  onDone,
}: {
  items: (Lesson & { moduleTitle: string; moduleId: string })[];
  onDone: () => void;
}) {
  const review = useServerFn(reviewLesson);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: (vars: {
      lessonId: string;
      decision: "approved" | "rejected";
      notes: string | null;
    }) => review({ data: { lessonId: vars.lessonId, decision: vars.decision, notes: vars.notes } }),
    onSuccess: onDone,
  });

  return (
    <section
      aria-labelledby="queue-title"
      className="rounded-2xl border border-amber-300/60 bg-amber-50/60 p-6 shadow-card"
    >
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 text-amber-700" aria-hidden="true" />
        <h2 id="queue-title" className="font-display text-xl">
          Awaiting your review
        </h2>
      </div>
      <ErrorNote error={mutation.error} />
      <ul className="mt-5 space-y-4">
        {items.map((l) => {
          const reason = reasons[l.id] ?? "";
          return (
            <li key={l.id} className="rounded-xl border border-amber-200 bg-card p-5">
              <p className="font-medium">{l.title}</p>
              <p className="text-xs text-muted-foreground">{l.moduleTitle}</p>
              <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm text-muted-foreground">
                {l.content || "No content"}
              </p>
              <label htmlFor={`reason-${l.id}`} className="mt-4 block text-sm font-medium">
                Reason (required to reject, optional to approve)
              </label>
              <textarea
                id={`reason-${l.id}`}
                className={`${nativeFieldClass} mt-2 h-20 py-2`}
                value={reason}
                onChange={(e) => setReasons({ ...reasons, [l.id]: e.target.value })}
              />
              <div className="mt-3 flex flex-wrap gap-3">
                <Button
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() =>
                    mutation.mutate({ lessonId: l.id, decision: "approved", notes: reason || null })
                  }
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Approve
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={mutation.isPending || reason.trim().length < 3}
                  onClick={() =>
                    mutation.mutate({ lessonId: l.id, decision: "rejected", notes: reason.trim() })
                  }
                >
                  <XCircle className="mr-2 h-4 w-4" /> Reject with reason
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ModuleLessons({
  module,
  classes,
  assignments,
  onChanged,
}: {
  module: Module;
  classes: Workspace["classes"];
  assignments: Workspace["assignments"];
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState<Lesson | "new" | null>(null);
  const [materialsFor, setMaterialsFor] = useState<string | null>(null);
  const [assigningFor, setAssigningFor] = useState<string | null>(null);

  return (
    <section
      aria-labelledby="lessons-title"
      className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold">Module</p>
          <h2 id="lessons-title" className="mt-1 font-display text-3xl">
            {module.title}
          </h2>
          {module.description ? (
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{module.description}</p>
          ) : null}
        </div>
        <Button type="button" onClick={() => setEditing("new")}>
          <BookOpen className="mr-2 h-4 w-4" /> New lesson
        </Button>
      </div>

      {editing ? (
        <LessonEditor
          moduleId={module.id}
          lesson={editing === "new" ? null : editing}
          nextOrder={module.lessons.length}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
        />
      ) : null}

      <ol className="mt-8 space-y-4">
        {module.lessons.length === 0 ? (
          <EmptyState>No lessons yet. Start with the first lesson of this module.</EmptyState>
        ) : null}
        {module.lessons.map((l, i) => (
          <li key={l.id} className="rounded-2xl border border-border p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted font-display text-sm">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium">{l.title}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusBadge status={l.status} />
                    <StatusBadge
                      status={l.approvalStatus}
                      label={approvalLabel(l.approvalStatus)}
                    />
                  </div>
                  {l.reviewNotes && l.approvalStatus === "rejected" ? (
                    <p className="mt-2 text-sm text-rose-700">Reviewer: {l.reviewNotes}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(l)}>
                  <Pencil className="mr-1 h-3 w-3" /> Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMaterialsFor(materialsFor === l.id ? null : l.id)}
                  aria-expanded={materialsFor === l.id}
                >
                  <Paperclip className="mr-1 h-3 w-3" /> Materials
                </Button>
                {(l.approvalStatus === "draft" || l.approvalStatus === "rejected") && l.isAuthor ? (
                  <SubmitButton lessonId={l.id} onDone={onChanged} />
                ) : null}
                {l.approvalStatus === "approved" || l.status === "published" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAssigningFor(assigningFor === l.id ? null : l.id)}
                  >
                    <ClipboardList className="mr-1 h-3 w-3" /> Assign work
                  </Button>
                ) : null}
              </div>
            </div>
            {materialsFor === l.id ? (
              <div className="mt-5 border-t border-border pt-5">
                <LessonMaterials lessonId={l.id} />
              </div>
            ) : null}
            {assigningFor === l.id ? (
              <AssignmentForm
                lessonId={l.id}
                classes={classes}
                onDone={() => {
                  setAssigningFor(null);
                  onChanged();
                }}
              />
            ) : null}
            {assignments
              .filter((a) => a.lessonId === l.id)
              .map((a) => (
                <div
                  key={a.id}
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 px-4 py-2 text-sm"
                >
                  <span>
                    {a.title} · {a.className} · due {formatDate(a.dueAt)}
                  </span>
                  <StatusBadge status={a.status} />
                </div>
              ))}
          </li>
        ))}
      </ol>
    </section>
  );
}

function approvalLabel(status: string): string {
  return (
    (
      {
        draft: "Not submitted",
        pending_review: "Awaiting reviewer",
        approved: "Approved",
        rejected: "Needs changes",
      } as Record<string, string>
    )[status] ?? status
  );
}

function SubmitButton({ lessonId, onDone }: { lessonId: string; onDone: () => void }) {
  const submit = useServerFn(submitTutorLesson);
  const m = useMutation({
    mutationFn: () => submit({ data: { id: lessonId } }),
    onSuccess: onDone,
  });
  return (
    <>
      <Button type="button" size="sm" onClick={() => m.mutate()} disabled={m.isPending}>
        <Send className="mr-1 h-3 w-3" /> Submit for review
      </Button>
      {m.error ? <span className="w-full text-xs text-destructive">{m.error.message}</span> : null}
    </>
  );
}

function LessonEditor({
  moduleId,
  lesson,
  nextOrder,
  onClose,
  onSaved,
}: {
  moduleId: string;
  lesson: Lesson | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const save = useServerFn(saveTutorLesson);
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [content, setContent] = useState(lesson?.content ?? "");
  const m = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: lesson?.id,
          moduleId,
          title: title.trim(),
          content: content.trim() || null,
          sortOrder: lesson?.sortOrder ?? nextOrder,
        },
      }),
    onSuccess: onSaved,
  });
  return (
    <form
      className="mt-6 space-y-4 rounded-2xl border border-dashed border-brand-gold/60 bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
    >
      <Field label="Lesson title" htmlFor="le-title">
        <input
          id="le-title"
          className={nativeFieldClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field
        label="Lesson content"
        htmlFor="le-content"
        hint="Write the lesson in plain language. Materials are attached from the Materials button."
      >
        <textarea
          id="le-content"
          className={`${nativeFieldClass} h-56 py-3`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </Field>
      <ErrorNote error={m.error} />
      <div className="flex gap-3">
        <Button type="submit" disabled={m.isPending || title.trim().length < 2}>
          {lesson ? "Save changes" : "Create lesson"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function AssignmentForm({
  lessonId,
  classes,
  onDone,
}: {
  lessonId: string;
  classes: Workspace["classes"];
  onDone: () => void;
}) {
  const save = useServerFn(saveTutorAssignment);
  const [form, setForm] = useState({
    classId: "",
    title: "",
    kind: "assignment" as (typeof ASSIGNMENT_KINDS)[number],
    dueLocal: "",
    instructions: "",
    status: "published" as (typeof ASSIGNMENT_STATUSES)[number],
  });
  const m = useMutation({
    mutationFn: () =>
      save({
        data: {
          classId: form.classId,
          lessonId,
          title: form.title.trim(),
          instructions: form.instructions.trim() || null,
          kind: form.kind,
          dueAt: form.dueLocal ? new Date(form.dueLocal).toISOString() : null,
          status: form.status,
        },
      }),
    onSuccess: onDone,
  });
  return (
    <form
      className="mt-4 grid gap-4 rounded-xl bg-muted/40 p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
    >
      <Field label="Class" htmlFor={`as-${lessonId}-class`}>
        <select
          id={`as-${lessonId}-class`}
          className={nativeFieldClass}
          value={form.classId}
          onChange={(e) => setForm({ ...form, classId: e.target.value })}
        >
          <option value="">Choose a class</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Title" htmlFor={`as-${lessonId}-title`}>
        <input
          id={`as-${lessonId}-title`}
          className={nativeFieldClass}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </Field>
      <Field label="Type" htmlFor={`as-${lessonId}-kind`}>
        <select
          id={`as-${lessonId}-kind`}
          className={nativeFieldClass}
          value={form.kind}
          onChange={(e) =>
            setForm({ ...form, kind: e.target.value as (typeof ASSIGNMENT_KINDS)[number] })
          }
        >
          <option value="assignment">Assignment</option>
          <option value="project">Project</option>
        </select>
      </Field>
      <Field label="Due" htmlFor={`as-${lessonId}-due`}>
        <input
          id={`as-${lessonId}-due`}
          type="datetime-local"
          className={nativeFieldClass}
          value={form.dueLocal}
          onChange={(e) => setForm({ ...form, dueLocal: e.target.value })}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Instructions for learners" htmlFor={`as-${lessonId}-ins`}>
          <textarea
            id={`as-${lessonId}-ins`}
            className={`${nativeFieldClass} h-24 py-2`}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <select
          aria-label="Publish state"
          className={`${nativeFieldClass} w-auto`}
          value={form.status}
          onChange={(e) =>
            setForm({ ...form, status: e.target.value as (typeof ASSIGNMENT_STATUSES)[number] })
          }
        >
          <option value="published">Publish to learners</option>
          <option value="draft">Keep as draft</option>
        </select>
        <Button
          type="submit"
          disabled={m.isPending || !form.classId || form.title.trim().length < 2}
        >
          Schedule
        </Button>
        <ErrorNote error={m.error} />
      </div>
    </form>
  );
}
