import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  ChevronLeft,
  Plus,
  Loader2,
  Trash2,
  Pencil,
  Send,
  CheckCircle2,
  XCircle,
  Paperclip,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { StatusBadge } from "./StatusBadge";
import { RulesPanel } from "./RulesPanel";
import { LessonForm } from "./LessonForm";
import { LessonMaterials } from "./LessonMaterials";
import { HUB_AREAS } from "./content";
import {
  listModules,
  upsertModule,
  deleteModule,
  listLessons,
  upsertLesson,
  deleteLesson,
  submitLessonForReview,
  reviewLesson,
} from "@/lib/learning-hub.functions";
import type { LearningModule, Lesson, ModuleStatus, LessonStatus } from "./types";

const area = HUB_AREAS.find((a) => a.to === "/admin/learning-hub/modules")!;
const MODULE_RULES = area.rules;
const MODULE_STATUSES: ModuleStatus[] = ["draft", "published", "archived"];

export function ModuleWorkspace() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showModuleForm, setShowModuleForm] = useState(false);

  const listModulesFn = useServerFn(listModules);
  const modulesQ = useQuery({
    queryKey: ["learning-modules"],
    queryFn: () => listModulesFn(),
  });

  if (modulesQ.isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-orange" />
      </div>
    );
  }

  if (modulesQ.isError) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-5 text-destructive">
        Failed to load modules: {modulesQ.error.message}
      </div>
    );
  }

  const modules = (modulesQ.data ?? []) as LearningModule[];

  if (selectedId) {
    const selected = modules.find((m) => m.id === selectedId) ?? null;
    if (!selected) {
      setSelectedId(null);
      return null;
    }
    return (
      <ModuleDetail
        module={selected}
        onBack={() => {
          setSelectedId(null);
          setShowModuleForm(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">
          Modules & Lessons
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <BookOpen className="h-6 w-6 text-brand-gold" aria-hidden="true" />
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {area.label}
          </h1>
        </div>
        <div className="mt-5 h-px w-16 bg-brand-gold" />
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {area.summary}
        </p>
      </div>

      {showModuleForm ? (
        <ModuleForm
          onCancel={() => setShowModuleForm(false)}
          onSaved={() => {
            setShowModuleForm(false);
            queryClient.invalidateQueries({ queryKey: ["learning-modules"] });
          }}
        />
      ) : (
        <div className="flex items-center gap-3">
          <Button type="button" onClick={() => setShowModuleForm(true)}>
            <Plus className="h-4 w-4" /> Add module
          </Button>
        </div>
      )}

      <section aria-labelledby="module-list-title">
        <h2 id="module-list-title" className="font-display text-2xl">
          Programme modules
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Three independent modules. Selecting a module opens its lesson workspace.
        </p>
        {modules.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-input bg-card/60 p-8 text-center">
            <p className="text-sm text-muted-foreground">No modules yet. Create the first one.</p>
          </div>
        ) : (
          <ol className="mt-6 grid gap-5 md:grid-cols-3">
            {modules.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className="group flex h-full w-full flex-col rounded-lg border border-border bg-card p-6 text-left shadow-card transition-shadow duration-200 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="flex items-start justify-between">
                    <span
                      aria-label={`Module ${m.sort_order + 1}`}
                      className="font-display text-4xl leading-none text-brand-gold"
                    >
                      {String(m.sort_order + 1).padStart(2, "0")}
                    </span>
                    <StatusBadge status={m.status} />
                  </div>
                  <h3 className="mt-6 font-display text-xl">{m.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {m.description ?? "No description"}
                  </p>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {m.price_kes ? `${m.currency} ${m.price_kes.toLocaleString()}` : "No price set"}
                  </p>
                  <span className="mt-4 text-xs font-medium text-brand-blue group-hover:underline">
                    Open module workspace →
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <RulesPanel rules={MODULE_RULES} />
    </div>
  );
}

function ModuleForm({
  initial,
  onCancel,
  onSaved,
}: {
  initial?: LearningModule;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const upsert = useServerFn(upsertModule);
  const mutation = useMutation({
    mutationFn: upsert,
    onSuccess: onSaved,
  });

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [sortOrder, setSortOrder] = useState(initial?.sort_order ?? 0);
  const [status, setStatus] = useState<ModuleStatus>(initial?.status ?? "draft");
  const [priceKes, setPriceKes] = useState<string>(
    initial?.price_kes != null ? String(initial.price_kes) : "",
  );
  const [currency, setCurrency] = useState(initial?.currency ?? "KES");

  const isValid = title.trim().length > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!isValid) return;
        mutation.mutate({
          data: {
            id: initial?.id,
            title: title.trim(),
            description: description.trim() || null,
            sort_order: sortOrder,
            status,
            price_kes: priceKes ? Number(priceKes) : null,
            currency: currency.trim().toUpperCase() || "KES",
          },
        });
      }}
      className="rounded-lg border border-dashed border-input bg-card/60 p-5"
    >
      <h3 className="font-display text-lg">{initial ? "Edit module" : "New module"}</h3>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="module-title">Title</Label>
          <Input
            id="module-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Module title"
            disabled={mutation.isPending}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="module-description">Description</Label>
          <Textarea
            id="module-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Module description"
            rows={3}
            disabled={mutation.isPending}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="module-sort">Sort order</Label>
          <Input
            id="module-sort"
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            disabled={mutation.isPending}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="module-status">Status</Label>
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as ModuleStatus)}
            disabled={mutation.isPending}
          >
            <SelectTrigger id="module-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODULE_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="module-price">Price (KES)</Label>
          <Input
            id="module-price"
            type="number"
            min={0}
            value={priceKes}
            onChange={(e) => setPriceKes(e.target.value)}
            placeholder="e.g. 4500"
            disabled={mutation.isPending}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="module-currency">Currency</Label>
          <Input
            id="module-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            maxLength={3}
            disabled={mutation.isPending}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!isValid || mutation.isPending}>
          {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {initial ? "Update module" : "Create module"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={mutation.isPending}>
          Cancel
        </Button>
      </div>
      {mutation.isError ? (
        <p className="mt-3 text-sm text-destructive">{mutation.error.message}</p>
      ) : null}
    </form>
  );
}

function ModuleDetail({ module, onBack }: { module: LearningModule; onBack: () => void }) {
  const queryClient = useQueryClient();
  const [editingModule, setEditingModule] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "module" | "lesson";
    id: string;
  } | null>(null);

  const listLessonsFn = useServerFn(listLessons);
  const upsertLessonFn = useServerFn(upsertLesson);
  const lessonsQ = useQuery({
    queryKey: ["learning-lessons", module.id],
    queryFn: () => listLessonsFn({ data: { moduleId: module.id } }),
  });

  const lessons = (lessonsQ.data ?? []) as Lesson[];

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["learning-modules"] });
    queryClient.invalidateQueries({ queryKey: ["learning-lessons", module.id] });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ChevronLeft className="h-4 w-4" /> Back to modules
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">
                Module {String(module.sort_order + 1).padStart(2, "0")}
              </p>
              <CardTitle className="mt-2 font-display text-2xl">{module.title}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={module.status} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingModule((s) => !s)}
              >
                <Pencil className="mr-1 h-3 w-3" /> Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:bg-destructive/10"
                onClick={() => setDeleteTarget({ type: "module", id: module.id })}
              >
                <Trash2 className="mr-1 h-3 w-3" /> Delete
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {editingModule ? (
            <ModuleForm
              initial={module}
              onCancel={() => setEditingModule(false)}
              onSaved={() => {
                setEditingModule(false);
                refresh();
              }}
            />
          ) : (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {module.description ?? "No description"}
              </p>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Price</Label>
                  <p className="font-medium">
                    {module.price_kes
                      ? `${module.currency} ${module.price_kes.toLocaleString()}`
                      : "Not set"}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Currency</Label>
                  <p className="font-medium">{module.currency}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Sort order</Label>
                  <p className="font-medium">{module.sort_order}</p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <section aria-labelledby="lessons-title">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="lessons-title" className="font-display text-2xl">
              Lessons
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Lessons inside this module. Submit for review, then approve before publishing.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setShowLessonForm((s) => !s)}
            disabled={showLessonForm}
          >
            <Plus className="h-4 w-4" /> Add lesson
          </Button>
        </div>

        {showLessonForm ? (
          <div className="mt-6">
            <LessonForm
              moduleTitle={module.title}
              onCancel={() => setShowLessonForm(false)}
              onSave={async (values) => {
                await upsertLessonFn({ data: { module_id: module.id, ...values } });
                setShowLessonForm(false);
                refresh();
              }}
            />
          </div>
        ) : null}

        {editingLessonId ? (
          <div className="mt-6">
            <LessonForm
              moduleTitle={module.title}
              initial={lessons.find((l) => l.id === editingLessonId)}
              onCancel={() => setEditingLessonId(null)}
              onSave={async (values) => {
                await upsertLessonFn({
                  data: { id: editingLessonId, module_id: module.id, ...values },
                });
                setEditingLessonId(null);
                refresh();
              }}
            />
          </div>
        ) : null}

        <div className="mt-6 space-y-4">
          {lessons.length === 0 ? (
            <div className="rounded-lg border border-dashed border-input bg-card/60 p-8 text-center">
              <p className="text-sm text-muted-foreground">No lessons yet.</p>
            </div>
          ) : (
            lessons.map((lesson) => (
              <LessonRow
                key={lesson.id}
                lesson={lesson}
                onEdit={() => setEditingLessonId(lesson.id)}
                onDelete={() => setDeleteTarget({ type: "lesson", id: lesson.id })}
                onRefresh={refresh}
              />
            ))
          )}
        </div>
      </section>

      <RulesPanel rules={MODULE_RULES} />

      <DeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={refresh}
        moduleId={module.id}
      />
    </div>
  );
}

function LessonRow({
  lesson,
  onEdit,
  onDelete,
  onRefresh,
}: {
  lesson: Lesson;
  onEdit: () => void;
  onDelete: () => void;
  onRefresh: () => void;
}) {
  const submit = useServerFn(submitLessonForReview);
  const review = useServerFn(reviewLesson);
  const [showMaterials, setShowMaterials] = useState(false);
  const [reason, setReason] = useState("");
  const submitM = useMutation({ mutationFn: submit, onSuccess: onRefresh });
  const approveM = useMutation({
    mutationFn: () =>
      review({ data: { lessonId: lesson.id, decision: "approved", notes: reason.trim() || null } }),
    onSuccess: onRefresh,
  });
  const rejectM = useMutation({
    mutationFn: () =>
      review({ data: { lessonId: lesson.id, decision: "rejected", notes: reason.trim() } }),
    onSuccess: onRefresh,
  });

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display text-lg">{lesson.title}</h3>
            <StatusBadge status={lesson.status} />
            <ApprovalBadge status={lesson.approval_status} />
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {lesson.content || "No content"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lesson.approval_status === "draft" || lesson.approval_status === "rejected" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => submitM.mutate({ data: { id: lesson.id } })}
              disabled={submitM.isPending}
            >
              <Send className="mr-1 h-3 w-3" /> Submit
            </Button>
          ) : lesson.approval_status === "pending_review" ? (
            <>
              <textarea
                aria-label="Review note"
                placeholder="Reason (required to reject)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="min-h-[2.25rem] w-full rounded-md border border-input bg-background px-3 py-2 text-sm md:w-72"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => approveM.mutate()}
                disabled={approveM.isPending}
              >
                <CheckCircle2 className="mr-1 h-3 w-3" /> Approve
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => rejectM.mutate()}
                disabled={rejectM.isPending || reason.trim().length < 3}
              >
                <XCircle className="mr-1 h-3 w-3" /> Reject
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={showMaterials}
            onClick={() => setShowMaterials((v) => !v)}
          >
            <Paperclip className="mr-1 h-3 w-3" /> Materials
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
      {lesson.review_notes ? (
        <p className="mt-3 text-sm text-muted-foreground">Review note: {lesson.review_notes}</p>
      ) : null}
      {submitM.error || approveM.error || rejectM.error ? (
        <p className="mt-3 text-sm text-destructive">
          {(submitM.error ?? approveM.error ?? rejectM.error)?.message}
        </p>
      ) : null}
      {showMaterials ? (
        <div className="mt-5 border-t border-border pt-5">
          <LessonMaterials lessonId={lesson.id} />
        </div>
      ) : null}
    </div>
  );
}

function ApprovalBadge({ status }: { status: Lesson["approval_status"] }) {
  const label = status.replace(/_/g, " ");
  const styles: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    pending_review: "bg-amber-100 text-amber-800",
    approved: "bg-emerald-100 text-emerald-800",
    rejected: "bg-rose-100 text-rose-800",
  };
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-xs font-medium ${styles[status] ?? styles.draft}`}
    >
      {label.charAt(0).toUpperCase() + label.slice(1)}
    </span>
  );
}

function DeleteDialog({
  target,
  onClose,
  onDeleted,
  moduleId,
}: {
  target: { type: "module" | "lesson"; id: string } | null;
  onClose: () => void;
  onDeleted: () => void;
  moduleId: string;
}) {
  const queryClient = useQueryClient();
  const removeModule = useServerFn(deleteModule);
  const removeLesson = useServerFn(deleteLesson);
  const mutation = useMutation({
    mutationFn: async () => {
      if (!target) return;
      if (target.type === "module") {
        await removeModule({ data: { id: target.id } });
      } else {
        await removeLesson({ data: { id: target.id } });
      }
    },
    onSuccess: () => {
      onClose();
      queryClient.invalidateQueries({ queryKey: ["learning-modules"] });
      queryClient.invalidateQueries({ queryKey: ["learning-lessons", moduleId] });
      onDeleted();
    },
  });

  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {target?.type}</DialogTitle>
          <DialogDescription>
            This cannot be undone. Any linked lessons or resources may also be affected.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
