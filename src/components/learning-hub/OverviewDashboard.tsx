import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { getLearningOverview } from "@/lib/learning-hub.functions";
import { setLearnerSignin } from "@/lib/learning-hub.portal.functions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ErrorNote, Loading, PageHeader, Panel } from "./kit";
import { HUB_AREAS, HUB_MODULES } from "./content";
import { ModuleCard } from "./ModuleCard";
import { StatusBadge } from "./StatusBadge";

type Overview = Awaited<ReturnType<typeof getLearningOverview>>;

export function OverviewDashboard() {
  const overviewFn = useServerFn(getLearningOverview);
  const q = useQuery({ queryKey: ["learning-overview"], queryFn: () => overviewFn() });
  const d = q.data as Overview | undefined;
  const queryClient = useQueryClient();
  const signinFn = useServerFn(setLearnerSignin);
  const signinM = useMutation({
    mutationFn: (enabled: boolean) => signinFn({ data: { enabled } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["learning-overview"] }),
  });

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="ChoraNami Learning"
        title="Super Admin Dashboard"
        summary="Schools, learners, facilitators, classes and progress across the AI for Teens programme, with lesson review and launch controls in one place."
      />

      {q.isLoading ? <Loading /> : null}
      <ErrorNote error={q.error} />

      {d ? (
        <>
          <section aria-labelledby="stats-title" className="space-y-4">
            <h2 id="stats-title" className="font-display text-2xl">
              At a glance
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Active schools" value={d.schoolsActive} />
              <Stat label="Active facilitators" value={d.facilitatorsActive} />
              <Stat label="Active classes" value={d.classesActive} />
              <Stat
                label="Active learners"
                value={d.learners.active}
                hint={`${d.learners.total} total`}
              />
              <Stat label="Awaiting guardian consent" value={d.learners.pendingConsent} />
              <Stat
                label="Lessons awaiting review"
                value={d.lessons.awaitingReview}
                tone={d.lessons.awaitingReview ? "warn" : undefined}
              />
              <Stat
                label="Submissions to review"
                value={d.submissionsAwaitingReview}
                tone={d.submissionsAwaitingReview ? "warn" : undefined}
              />
              <Stat label="Published assignments" value={d.assignmentsPublished} />
              <Stat
                label="Attendance, last 30 days"
                value={d.attendanceRate30d === null ? "—" : `${d.attendanceRate30d}%`}
              />
              <Stat
                label="Progress records completed"
                value={`${d.progressCompleted} / ${d.progressRecords}`}
              />
              <Stat
                label="Published modules"
                value={`${d.modules.published} / ${d.modules.total}`}
              />
              <Stat
                label="Published lessons"
                value={`${d.lessons.published} / ${d.lessons.total}`}
              />
            </dl>
          </section>

          <Panel
            title="Launch controls"
            description="Learner registration and sign-in stay off until launch is approved."
          >
            <div className="flex flex-wrap items-center gap-4">
              <ShieldAlert className="h-5 w-5 text-brand-gold" aria-hidden="true" />
              <StatusBadge
                status={d.launch.learnerSignInEnabled ? "active" : "inactive"}
                label={d.launch.learnerSignInEnabled ? "Learner sign-in on" : "Learner sign-in off"}
              />
              <p className="text-sm text-muted-foreground">
                Approval reference: {d.launch.approvalReference ?? "not recorded"}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto"
                disabled={signinM.isPending}
                onClick={() => signinM.mutate(!d.launch.learnerSignInEnabled)}
              >
                {d.launch.learnerSignInEnabled ? "Close learner sign-in" : "Open learner sign-in"}
              </Button>
            </div>
          </Panel>
        </>
      ) : null}

      <section aria-labelledby="programme-title">
        <h2 id="programme-title" className="font-display text-2xl">
          Programme modules
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Three modules, each purchased independently. None unlocks another.
        </p>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {HUB_MODULES.map((m) => (
            <ModuleCard key={m.number} {...m} />
          ))}
        </ol>
      </section>

      <section aria-labelledby="workspace-title">
        <h2 id="workspace-title" className="font-display text-2xl">
          Manage
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HUB_AREAS.map(({ to, label, summary, Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="group flex h-full gap-4 rounded-lg border border-border bg-card p-5 shadow-card transition-shadow duration-200 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-semibold">{label}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{summary}</p>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: "warn";
}) {
  return (
    <div
      className={`rounded-lg border bg-card p-5 shadow-card ${tone === "warn" ? "border-amber-400/60" : "border-border"}`}
    >
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-2 font-display text-3xl">{value}</dd>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
