import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { TutorWorkspace } from "@/components/learning-hub/portal/TutorWorkspace";
import { Notice, PortalShell } from "@/components/learning-hub/portal/Shell";
import { Loading, ErrorNote } from "@/components/learning-hub/kit";
import { getMyLearningAccess } from "@/lib/learning-hub.portal.functions";

export const Route = createFileRoute("/_authenticated/tutor")({
  head: () => ({
    meta: [{ title: "Tutor workspace — ChoraNami" }, { name: "robots", content: "noindex" }],
  }),
  component: TutorPage,
});

function TutorPage() {
  const fn = useServerFn(getMyLearningAccess);
  const q = useQuery({ queryKey: ["learn-access"], queryFn: () => fn() });
  const canTeach = q.data && (q.data.role === "facilitator" || q.data.isAdmin);

  return (
    <PortalShell eyebrow="Tutor workspace" title="Tutor">
      {q.isLoading ? <Loading /> : null}
      <ErrorNote error={q.error} />
      {q.data && !canTeach ? (
        <Notice tone="warn" title="Tutor access is by invitation">
          Apply as a tutor or reviewer from the{" "}
          <Link to="/learn" className="font-medium text-brand-blue underline">
            Learning Hub
          </Link>
          , and an administrator will confirm you.
        </Notice>
      ) : null}
      {canTeach ? (
        <div className="space-y-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">
              Build and teach
            </p>
            <h1 className="mt-2 font-display text-4xl">Your modules</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Write lessons, attach materials, submit them for review, and set assignments for your
              classes. Published lessons reach learners only after a reviewer approves them.
            </p>
          </div>
          <TutorWorkspace />
        </div>
      ) : null}
    </PortalShell>
  );
}
