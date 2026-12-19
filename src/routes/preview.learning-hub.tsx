// PREVIEW ONLY. Remove before merge (see components/learning-hub/portal/preview-data.ts).
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ApplyForm } from "@/components/learning-hub/portal/ApplyForm";
import { StudentPortal } from "@/components/learning-hub/portal/StudentPortal";
import { PortalShell } from "@/components/learning-hub/portal/Shell";
import { TutorWorkspace } from "@/components/learning-hub/portal/TutorWorkspace";
import { RequestsPanel } from "@/components/learning-hub/RequestsPanel";
import { PREVIEW_REQUESTS, PREVIEW_STUDENT, PREVIEW_TUTOR } from "@/components/learning-hub/portal/preview-data";

const VIEWS = ["student", "tutor", "requests", "apply"] as const;
type View = (typeof VIEWS)[number];

export const Route = createFileRoute("/preview/learning-hub")({
  validateSearch: (s: Record<string, unknown>): { view: View } => ({
    view: VIEWS.includes(s.view as View) ? (s.view as View) : "student",
  }),
  head: () => ({ meta: [{ title: "Preview — Learning Hub — ChoraNami" }, { name: "robots", content: "noindex" }] }),
  component: PreviewPage,
});

const LABELS: Record<View, string> = {
  student: "Student portal",
  tutor: "Tutor workspace",
  requests: "Admin: access requests",
  apply: "Apply to join",
};

function PreviewPage() {
  const { view } = Route.useSearch();
  if (!import.meta.env.DEV) throw notFound();

  return (
    <PortalShell eyebrow="Preview · sample data" title="Learning Hub preview">
      <div className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-4 text-sm">
        <span className="font-medium">Preview with sample data.</span>
        <span className="text-muted-foreground">Nothing here is saved. Actions will show an error because there is no signed-in account.</span>
      </div>
      <nav aria-label="Preview views" className="mb-10 flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link
            key={v}
            to="/preview/learning-hub"
            search={{ view: v }}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium ${
              view === v ? "border-brand-gold bg-card shadow" : "border-border bg-card/60 hover:bg-card"
            }`}
          >
            {LABELS[v]} <ArrowRight className="h-3 w-3" />
          </Link>
        ))}
      </nav>

      {view === "student" ? <StudentPortal preview={PREVIEW_STUDENT} /> : null}
      {view === "tutor" ? (
        <div className="space-y-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">Build and teach</p>
            <h1 className="mt-2 font-display text-4xl">Your modules</h1>
          </div>
          <TutorWorkspace preview={PREVIEW_TUTOR} />
        </div>
      ) : null}
      {view === "requests" ? <RequestsPanel preview={PREVIEW_REQUESTS} /> : null}
      {view === "apply" ? <ApplyForm onSubmitted={() => {}} /> : null}
    </PortalShell>
  );
}
