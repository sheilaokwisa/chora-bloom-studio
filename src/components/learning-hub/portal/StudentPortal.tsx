import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, CheckCircle2, ClipboardList, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getStudentPortal, submitAssignmentWork } from "@/lib/learning-hub.student.functions";
import { ErrorNote, Loading } from "../kit";
import { formatDate, nativeFieldClass } from "../format";
import { StatusBadge } from "../StatusBadge";

type Tab = "overview" | "lessons" | "assignments" | "profile";
export type Portal = Exclude<Awaited<ReturnType<typeof getStudentPortal>>, { learner: null }>;

const TABS: { id: Tab; label: string; Icon: typeof BookOpen }[] = [
  { id: "overview", label: "Overview", Icon: CheckCircle2 },
  { id: "lessons", label: "Lessons", Icon: BookOpen },
  { id: "assignments", label: "Assignments", Icon: ClipboardList },
  { id: "profile", label: "Profile", Icon: UserRound },
];

/** `preview` supplies sample data and skips the server call (preview route only). */
export function StudentPortal({ preview }: { preview?: Portal }) {
  const [tab, setTab] = useState<Tab>("overview");
  const fn = useServerFn(getStudentPortal);
  const q = useQuery({ queryKey: ["learn-portal"], queryFn: () => fn(), enabled: !preview });

  if (!preview && q.isLoading) return <Loading />;
  if (!preview && q.error) return <ErrorNote error={q.error} />;
  const data = (preview ?? q.data) as Portal | undefined;
  if (!data?.learner) return null;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-6 rounded-3xl bg-gradient-to-br from-brand-brown to-brand-purple p-8 text-white shadow-xl">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-gold">
            AI for Teens
          </p>
          <h1 className="mt-2 font-display text-4xl">
            Hi, {data.learner.displayName.split(" ")[0]}
          </h1>
          <p className="mt-2 text-sm text-white/80">
            {data.learner.learnerCode} · {data.learner.schoolName}
          </p>
        </div>
        <ProgressRing
          percent={data.progress.percent}
          label={`${data.progress.completed} of ${data.progress.total} lessons`}
        />
      </header>

      <nav
        aria-label="Student sections"
        className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-card p-2"
      >
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${
              tab === id
                ? "bg-brand-brown text-white shadow"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>

      {tab === "overview" ? <Overview data={data} onOpen={setTab} /> : null}
      {tab === "lessons" ? <Lessons data={data} /> : null}
      {tab === "assignments" ? <Assignments data={data} /> : null}
      {tab === "profile" ? <Profile data={data} /> : null}
    </div>
  );
}

function ProgressRing({ percent, label }: { percent: number; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <svg
        width="104"
        height="104"
        viewBox="0 0 104 104"
        role="img"
        aria-label={`${percent}% complete`}
      >
        <circle cx="52" cy="52" r={r} stroke="rgba(255,255,255,0.2)" strokeWidth="10" fill="none" />
        <circle
          cx="52"
          cy="52"
          r={r}
          stroke="var(--color-brand-gold, #E8B04B)"
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * percent) / 100}
          transform="rotate(-90 52 52)"
        />
        <text x="52" y="58" textAnchor="middle" className="fill-white font-display text-xl">
          {percent}%
        </text>
      </svg>
      <p className="max-w-[10rem] text-sm text-white/80">{label}</p>
    </div>
  );
}

function Overview({ data, onOpen }: { data: Portal; onOpen: (t: Tab) => void }) {
  const open = data.assignments.filter((a) => !a.submitted);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-card lg:col-span-2">
        <h2 className="font-display text-xl">Your classes</h2>
        {data.classes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            You are not enrolled in a class yet. Your facilitator will add you.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {data.classes.map((c) => (
              <li key={c.id} className="rounded-xl border border-border p-4">
                <p className="font-medium">{c.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.facilitatorName || "Facilitator to be confirmed"}{" "}
                  {c.termName ? `· ${c.termName}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Stat label="Lessons done" value={`${data.progress.completed}`} />
          <Stat label="Work to do" value={`${open.length}`} />
          <Stat
            label="Attendance"
            value={data.attendanceRate === null ? "—" : `${data.attendanceRate}%`}
          />
        </div>
      </section>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl">Next up</h2>
        {open.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nothing due right now. Keep going through your lessons.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {open.slice(0, 3).map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => onOpen("assignments")}
                  className="w-full rounded-xl border border-border p-3 text-left hover:bg-muted"
                >
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.kind === "project" ? "Project" : "Assignment"} · Due {formatDate(a.dueAt)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Lessons({ data }: { data: Portal }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (data.modules.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">
        No lessons have been published to your class yet.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      {data.modules.map((m) => (
        <section key={m.id} className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="font-display text-2xl">{m.title}</h2>
          {m.description ? (
            <p className="mt-1 text-sm text-muted-foreground">{m.description}</p>
          ) : null}
          <ol className="mt-5 divide-y divide-border">
            {m.lessons.map((l, i) => {
              const isOpen = openId === l.id;
              return (
                <li key={l.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : l.id)}
                    className="flex w-full items-center gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted font-display text-sm">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-medium">{l.title}</span>
                    <StatusBadge status={l.state} />
                  </button>
                  {isOpen ? (
                    <div className="mt-4 space-y-4 pl-13">
                      <div className="whitespace-pre-wrap rounded-xl bg-muted/50 p-5 text-sm leading-relaxed">
                        {l.content || "Your facilitator will add content for this lesson."}
                      </div>
                      {l.notes ? (
                        <p className="text-sm text-muted-foreground">Facilitator note: {l.notes}</p>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Assignments({ data }: { data: Portal }) {
  const queryClient = useQueryClient();
  const submit = useServerFn(submitAssignmentWork);
  const [active, setActive] = useState<string | null>(null);
  const [text, setText] = useState("");
  const mutation = useMutation({
    mutationFn: (assignmentId: string) => submit({ data: { assignmentId, bodyText: text.trim() } }),
    onSuccess: () => {
      setText("");
      setActive(null);
      queryClient.invalidateQueries({ queryKey: ["learn-portal"] });
    },
  });

  if (data.assignments.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">
        No assignments yet.
      </p>
    );
  }
  return (
    <ul className="space-y-4">
      {data.assignments.map((a) => (
        <li key={a.id} className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-display text-xl">{a.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {a.kind === "project" ? "Project" : "Assignment"} · {a.lessonTitle} · Due{" "}
                {formatDate(a.dueAt)}
              </p>
            </div>
            <StatusBadge
              status={a.submitted ? "submitted" : "draft"}
              label={a.submitted ? "Submitted" : "To do"}
            />
          </div>
          {a.instructions ? (
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {a.instructions}
            </p>
          ) : null}
          {active === a.id ? (
            <form
              className="mt-5 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                mutation.mutate(a.id);
              }}
            >
              <textarea
                aria-label="Your work"
                className={`${nativeFieldClass} h-36 py-2`}
                placeholder="Write your answer or describe your project…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <ErrorNote error={mutation.error} />
              <div className="flex gap-3">
                <Button type="submit" disabled={mutation.isPending || text.trim().length < 3}>
                  Submit work
                </Button>
                <Button type="button" variant="outline" onClick={() => setActive(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <Button
              type="button"
              className="mt-5"
              variant={a.submitted ? "outline" : "default"}
              onClick={() => setActive(a.id)}
            >
              {a.submitted ? "Submit again" : "Start"}
            </Button>
          )}
        </li>
      ))}
      {data.submissions.length > 0 ? (
        <li className="rounded-2xl border border-border bg-muted/40 p-6">
          <h3 className="font-display text-lg">Your submissions</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {data.submissions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted-foreground">Sent {formatDate(s.submittedAt)}</span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  {s.feedback ? <span className="text-xs">“{s.feedback}”</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ) : null}
    </ul>
  );
}

function Profile({ data }: { data: Portal }) {
  const l = data.learner;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl">Your profile</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <Item label="Name" value={l.displayName} />
          <Item label="Learner code" value={l.learnerCode} mono />
          <Item label="School" value={l.schoolName || "—"} />
          <Item label="Date of birth" value={l.dateOfBirth ? formatDate(l.dateOfBirth) : "—"} />
          <Item label="Status" value={<StatusBadge status={l.status} />} />
        </dl>
      </section>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl">Parent or guardian</h2>
        <dl className="mt-4 grid gap-4 text-sm">
          <Item label="Guardian" value={l.guardianName ?? "—"} />
          <Item label="Consent" value={l.consentRecorded ? "Recorded" : "Waiting for consent"} />
        </dl>
        <p className="mt-6 rounded-xl bg-muted/50 p-4 text-xs text-muted-foreground">
          Your guardian can follow your progress once parent linking is switched on. Profile changes
          go through your facilitator for now.
        </p>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
    </div>
  );
}

function Item({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={`mt-1 ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}
