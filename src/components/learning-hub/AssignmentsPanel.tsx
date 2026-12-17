import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listClasses } from "@/lib/learning-hub.people.functions";
import {
  deleteAssignment,
  listAssignments,
  listDeliverableLessons,
  listSubmissions,
  reviewSubmission,
  upsertAssignment,
} from "@/lib/learning-hub.delivery.functions";
import { ASSIGNMENT_KINDS, ASSIGNMENT_STATUSES } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Field, Loading, PageHeader, Panel } from "./kit";
import { formatDate, nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/assignments"))!;

type Assignment = {
  id: string;
  classId: string;
  className: string;
  lessonId: string;
  lessonTitle: string;
  title: string;
  instructions: string;
  kind: (typeof ASSIGNMENT_KINDS)[number];
  dueAt: string | null;
  status: (typeof ASSIGNMENT_STATUSES)[number];
};

type Submission = {
  id: string;
  learnerName: string;
  learnerCode: string;
  bodyText: string;
  status: "submitted" | "needs_revision" | "reviewed";
  feedback: string;
  submittedAt: string;
};

type Form = {
  id: string;
  classId: string;
  lessonId: string;
  title: string;
  instructions: string;
  kind: (typeof ASSIGNMENT_KINDS)[number];
  dueLocal: string;
  status: (typeof ASSIGNMENT_STATUSES)[number];
};

const blank: Form = {
  id: "",
  classId: "",
  lessonId: "",
  title: "",
  instructions: "",
  kind: "assignment",
  dueLocal: "",
  status: "draft",
};

export function AssignmentsPanel() {
  const queryClient = useQueryClient();
  const classesFn = useServerFn(listClasses);
  const listFn = useServerFn(listAssignments);
  const lessonsFn = useServerFn(listDeliverableLessons);
  const saveFn = useServerFn(upsertAssignment);
  const deleteFn = useServerFn(deleteAssignment);
  const submissionsFn = useServerFn(listSubmissions);
  const reviewFn = useServerFn(reviewSubmission);

  const [form, setForm] = useState<Form | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { status: "needs_revision" | "reviewed"; feedback: string }>
  >({});

  const classesQ = useQuery({ queryKey: ["learning-classes"], queryFn: () => classesFn() });
  const assignmentsQ = useQuery({ queryKey: ["learning-assignments"], queryFn: () => listFn() });
  const lessonsQ = useQuery({
    queryKey: ["learning-deliverable-lessons", form?.classId],
    queryFn: () => lessonsFn({ data: { classId: form!.classId } }),
    enabled: !!form?.classId,
  });
  const submissionsQ = useQuery({
    queryKey: ["learning-submissions", openId],
    queryFn: () => submissionsFn({ data: { assignmentId: openId! } }),
    enabled: !!openId,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["learning-assignments"] });
    queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
  };

  const saveM = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          id: form!.id || undefined,
          classId: form!.classId,
          lessonId: form!.lessonId,
          title: form!.title.trim(),
          instructions: form!.instructions.trim() || null,
          kind: form!.kind,
          dueAt: form!.dueLocal ? new Date(form!.dueLocal).toISOString() : null,
          status: form!.status,
        },
      }),
    onSuccess: () => {
      setForm(null);
      refresh();
    },
  });
  const deleteM = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: refresh,
  });
  const reviewM = useMutation({
    mutationFn: (vars: { id: string; status: "needs_revision" | "reviewed"; feedback: string }) =>
      reviewFn({ data: { id: vars.id, status: vars.status, feedback: vars.feedback } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["learning-submissions", openId] }),
  });

  const assignments = (assignmentsQ.data ?? []) as Assignment[];
  const classes = (classesQ.data ?? []) as { id: string; name: string; status: string }[];
  const validForm = !!form && form.classId && form.lessonId && form.title.trim().length >= 2;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
        action={
          <Button
            type="button"
            onClick={() => setForm({ ...blank })}
            disabled={classes.length === 0}
          >
            New assignment
          </Button>
        }
      />

      {form ? (
        <Panel
          title={form.id ? "Edit assignment" : "New assignment"}
          description="Lessons offered are the ones this class delivers."
        >
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (validForm) saveM.mutate();
            }}
          >
            <Field label="Class" htmlFor="as-class">
              <select
                id="as-class"
                className={nativeFieldClass}
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value, lessonId: "" })}
              >
                <option value="">Choose a class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Lesson"
              htmlFor="as-lesson"
              hint={
                form.classId && lessonsQ.isSuccess && lessonsQ.data.length === 0
                  ? "This class has no lessons yet."
                  : undefined
              }
            >
              <select
                id="as-lesson"
                className={nativeFieldClass}
                value={form.lessonId}
                disabled={!form.classId}
                onChange={(e) => setForm({ ...form, lessonId: e.target.value })}
              >
                <option value="">Choose a lesson</option>
                {((lessonsQ.data ?? []) as { id: string; title: string; status: string }[]).map(
                  (l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} ({l.status})
                    </option>
                  ),
                )}
              </select>
            </Field>
            <Field label="Title" htmlFor="as-title">
              <Input
                id="as-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Field>
            <Field label="Type" htmlFor="as-kind">
              <select
                id="as-kind"
                className={nativeFieldClass}
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as Form["kind"] })}
              >
                <option value="assignment">Assignment</option>
                <option value="project">Project</option>
              </select>
            </Field>
            <Field label="Due" htmlFor="as-due">
              <Input
                id="as-due"
                type="datetime-local"
                value={form.dueLocal}
                onChange={(e) => setForm({ ...form, dueLocal: e.target.value })}
              />
            </Field>
            <Field
              label="Status"
              htmlFor="as-status"
              hint="Published work needs a published lesson."
            >
              <select
                id="as-status"
                className={nativeFieldClass}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Form["status"] })}
              >
                {ASSIGNMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Instructions" htmlFor="as-instructions">
                <textarea
                  id="as-instructions"
                  className={`${nativeFieldClass} h-28 py-2`}
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <ErrorNote error={saveM.error} />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={!validForm || saveM.isPending}>
                Save assignment
              </Button>
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel
        title="Assignments and projects"
        description="Learners see only published items for their class."
      >
        {assignmentsQ.isLoading ? <Loading /> : null}
        <ErrorNote error={assignmentsQ.error ?? deleteM.error} />
        {assignmentsQ.isSuccess && assignments.length === 0 ? (
          <EmptyState>No assignments yet.</EmptyState>
        ) : null}
        <ul className="divide-y divide-border">
          {assignments.map((a) => (
            <li key={a.id} className="py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.className} · {a.lessonTitle} · Due {formatDate(a.dueAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={a.kind} />
                  <StatusBadge status={a.status} />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpenId(openId === a.id ? null : a.id)}
                  >
                    {openId === a.id ? "Hide submissions" : "Submissions"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm({
                        id: a.id,
                        classId: a.classId,
                        lessonId: a.lessonId,
                        title: a.title,
                        instructions: a.instructions,
                        kind: a.kind,
                        dueLocal: a.dueAt ? toLocalInput(a.dueAt) : "",
                        status: a.status,
                      })
                    }
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={deleteM.isPending}
                    onClick={() => deleteM.mutate(a.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>

              {openId === a.id ? (
                <div className="mt-5 rounded-md border border-border p-4">
                  {submissionsQ.isLoading ? <Loading /> : null}
                  <ErrorNote error={submissionsQ.error ?? reviewM.error} />
                  {submissionsQ.isSuccess && submissionsQ.data.length === 0 ? (
                    <EmptyState>No submissions yet.</EmptyState>
                  ) : null}
                  <ul className="space-y-4">
                    {((submissionsQ.data ?? []) as Submission[]).map((s) => {
                      const draft = drafts[s.id] ?? {
                        status: "reviewed" as const,
                        feedback: s.feedback ?? "",
                      };
                      return (
                        <li key={s.id} className="rounded-md border border-border p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-medium">
                              {s.learnerName}{" "}
                              <span className="font-mono text-xs text-muted-foreground">
                                {s.learnerCode}
                              </span>
                            </p>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={s.status} />
                              <span className="text-xs text-muted-foreground">
                                Submitted {formatDate(s.submittedAt)}
                              </span>
                            </div>
                          </div>
                          {s.bodyText ? (
                            <p className="mt-3 whitespace-pre-wrap text-sm">{s.bodyText}</p>
                          ) : null}
                          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
                            <Input
                              aria-label="Feedback"
                              placeholder="Feedback for the learner"
                              value={draft.feedback}
                              onChange={(e) =>
                                setDrafts({
                                  ...drafts,
                                  [s.id]: { ...draft, feedback: e.target.value },
                                })
                              }
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={reviewM.isPending}
                                onClick={() =>
                                  reviewM.mutate({
                                    id: s.id,
                                    status: "needs_revision",
                                    feedback: draft.feedback,
                                  })
                                }
                              >
                                Request revision
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={reviewM.isPending}
                                onClick={() =>
                                  reviewM.mutate({
                                    id: s.id,
                                    status: "reviewed",
                                    feedback: draft.feedback,
                                  })
                                }
                              >
                                Mark reviewed
                              </Button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
