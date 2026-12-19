import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getClassRoster,
  listActiveProgrammes,
  listClasses,
  listFacilitators,
  listSchools,
  listTerms,
  setClassRoster,
  upsertClass,
  upsertTerm,
} from "@/lib/learning-hub.people.functions";
import { ACTIVE_LEARNING_PROGRAMME_SLUG, TERM_STATUSES } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Field, Loading, PageHeader, Panel } from "./kit";
import { nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/classes"))!;

type Term = {
  id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  status: (typeof TERM_STATUSES)[number];
};
type ClassRow = {
  id: string;
  name: string;
  status: "active" | "closed" | "inactive";
  schoolId: string;
  schoolName: string;
  facilitatorId: string;
  facilitatorName: string;
  termId: string | null;
  termName: string;
  programSlug: string | null;
  learnerCount: number;
};

const emptyTerm = {
  id: "",
  name: "",
  startsOn: "",
  endsOn: "",
  status: "planned" as Term["status"],
};
const emptyClass = {
  id: "",
  name: "",
  schoolId: "",
  facilitatorId: "",
  termId: "",
  status: "active" as ClassRow["status"],
};

export function ClassesPanel() {
  const queryClient = useQueryClient();
  const termsFn = useServerFn(listTerms);
  const saveTermFn = useServerFn(upsertTerm);
  const classesFn = useServerFn(listClasses);
  const saveClassFn = useServerFn(upsertClass);
  const schoolsFn = useServerFn(listSchools);
  const facilitatorsFn = useServerFn(listFacilitators);
  const programmesFn = useServerFn(listActiveProgrammes);
  const rosterFn = useServerFn(getClassRoster);
  const setRosterFn = useServerFn(setClassRoster);

  const [term, setTerm] = useState(emptyTerm);
  const [cls, setCls] = useState(emptyClass);
  const [rosterClassId, setRosterClassId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const termsQ = useQuery({ queryKey: ["learning-terms"], queryFn: () => termsFn() });
  const classesQ = useQuery({ queryKey: ["learning-classes"], queryFn: () => classesFn() });
  const schoolsQ = useQuery({ queryKey: ["learning-schools"], queryFn: () => schoolsFn() });
  const staffQ = useQuery({ queryKey: ["learning-facilitators"], queryFn: () => facilitatorsFn() });
  const programmesQ = useQuery({
    queryKey: ["learning-programmes"],
    queryFn: () => programmesFn(),
  });
  const rosterQ = useQuery({
    queryKey: ["learning-roster", rosterClassId],
    queryFn: () => rosterFn({ data: { id: rosterClassId! } }),
    enabled: !!rosterClassId,
  });

  useEffect(() => {
    if (rosterQ.data)
      setSelected(new Set(rosterQ.data.enrolled.map((e: { learnerId: string }) => e.learnerId)));
  }, [rosterQ.data]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["learning-classes"] });
    queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
  };

  const termM = useMutation({
    mutationFn: () =>
      saveTermFn({
        data: {
          id: term.id || undefined,
          name: term.name.trim(),
          startsOn: term.startsOn,
          endsOn: term.endsOn,
          status: term.status,
        },
      }),
    onSuccess: () => {
      setTerm(emptyTerm);
      queryClient.invalidateQueries({ queryKey: ["learning-terms"] });
    },
  });
  const classM = useMutation({
    mutationFn: () =>
      saveClassFn({
        data: {
          id: cls.id || undefined,
          name: cls.name.trim(),
          schoolId: cls.schoolId,
          facilitatorId: cls.facilitatorId,
          termId: cls.termId || null,
          programSlug: ACTIVE_LEARNING_PROGRAMME_SLUG,
          status: cls.status,
        },
      }),
    onSuccess: () => {
      setCls(emptyClass);
      refresh();
    },
  });
  const rosterM = useMutation({
    mutationFn: () => setRosterFn({ data: { classId: rosterClassId!, learnerIds: [...selected] } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learning-roster", rosterClassId] });
      refresh();
    },
  });

  const terms = (termsQ.data ?? []) as Term[];
  const classes = (classesQ.data ?? []) as ClassRow[];
  const schools = (schoolsQ.data ?? []) as { id: string; name: string; status: string }[];
  const facilitators = (
    (staffQ.data?.facilitators ?? []) as { id: string; display_name: string; active: boolean }[]
  ).filter((f) => f.active);
  const programme = ((programmesQ.data ?? []) as { slug: string; title: string }[])[0];
  const rosterClass = classes.find((c) => c.id === rosterClassId) ?? null;
  const termDatesOk = term.startsOn && term.endsOn && term.startsOn <= term.endsOn;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Terms"
          description="A term groups classes by dates. Classes keep their term name for reference."
        >
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              termM.mutate();
            }}
          >
            <Field label="Term name" htmlFor="term-name">
              <Input
                id="term-name"
                value={term.name}
                onChange={(e) => setTerm({ ...term, name: e.target.value })}
              />
            </Field>
            <Field label="Status" htmlFor="term-status">
              <select
                id="term-status"
                className={nativeFieldClass}
                value={term.status}
                onChange={(e) => setTerm({ ...term, status: e.target.value as Term["status"] })}
              >
                {TERM_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Starts" htmlFor="term-start">
              <Input
                id="term-start"
                type="date"
                value={term.startsOn}
                onChange={(e) => setTerm({ ...term, startsOn: e.target.value })}
              />
            </Field>
            <Field label="Ends" htmlFor="term-end">
              <Input
                id="term-end"
                type="date"
                value={term.endsOn}
                onChange={(e) => setTerm({ ...term, endsOn: e.target.value })}
              />
            </Field>
            <div className="flex gap-3 sm:col-span-2">
              <Button
                type="submit"
                disabled={termM.isPending || term.name.trim().length < 2 || !termDatesOk}
              >
                {term.id ? "Update term" : "Add term"}
              </Button>
              {term.id ? (
                <Button type="button" variant="outline" onClick={() => setTerm(emptyTerm)}>
                  Cancel
                </Button>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <ErrorNote error={termM.error} />
            </div>
          </form>
          <ul className="mt-6 divide-y divide-border">
            {terms.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.starts_on} → {t.ends_on}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={t.status} />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setTerm({
                        id: t.id,
                        name: t.name,
                        startsOn: t.starts_on,
                        endsOn: t.ends_on,
                        status: t.status,
                      })
                    }
                  >
                    Edit
                  </Button>
                </div>
              </li>
            ))}
            {termsQ.isSuccess && terms.length === 0 ? <EmptyState>No terms yet.</EmptyState> : null}
          </ul>
        </Panel>

        <Panel
          title={cls.id ? "Edit class" : "New class"}
          description={`Runs under ${programme?.title ?? "AI for Teens"}, the only active learner programme.`}
        >
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              classM.mutate();
            }}
          >
            <Field label="Class name" htmlFor="cls-name">
              <Input
                id="cls-name"
                value={cls.name}
                onChange={(e) => setCls({ ...cls, name: e.target.value })}
              />
            </Field>
            <Field label="School" htmlFor="cls-school">
              <select
                id="cls-school"
                className={nativeFieldClass}
                value={cls.schoolId}
                onChange={(e) => setCls({ ...cls, schoolId: e.target.value })}
              >
                <option value="">Choose a school</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Facilitator" htmlFor="cls-fac">
              <select
                id="cls-fac"
                className={nativeFieldClass}
                value={cls.facilitatorId}
                onChange={(e) => setCls({ ...cls, facilitatorId: e.target.value })}
              >
                <option value="">Choose a facilitator</option>
                {facilitators.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.display_name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Term" htmlFor="cls-term">
              <select
                id="cls-term"
                className={nativeFieldClass}
                value={cls.termId}
                onChange={(e) => setCls({ ...cls, termId: e.target.value })}
              >
                <option value="">Unscheduled</option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status" htmlFor="cls-status">
              <select
                id="cls-status"
                className={nativeFieldClass}
                value={cls.status}
                onChange={(e) => setCls({ ...cls, status: e.target.value as ClassRow["status"] })}
              >
                <option value="active">Active</option>
                <option value="closed">Closed</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <div className="flex gap-3 sm:col-span-2">
              <Button
                type="submit"
                disabled={
                  classM.isPending ||
                  cls.name.trim().length < 2 ||
                  !cls.schoolId ||
                  !cls.facilitatorId
                }
              >
                {cls.id ? "Update class" : "Create class"}
              </Button>
              {cls.id ? (
                <Button type="button" variant="outline" onClick={() => setCls(emptyClass)}>
                  Cancel
                </Button>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <ErrorNote error={classM.error} />
            </div>
          </form>
        </Panel>
      </div>

      <Panel title="Classes" description="Select a class to manage its roster.">
        {classesQ.isLoading ? <Loading /> : null}
        <ErrorNote error={classesQ.error} />
        <ul className="divide-y divide-border">
          {classes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {c.schoolName} · {c.facilitatorName} · {c.termName} · {c.learnerCount} learner
                  {c.learnerCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={c.status} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCls({
                      id: c.id,
                      name: c.name,
                      schoolId: c.schoolId,
                      facilitatorId: c.facilitatorId,
                      termId: c.termId ?? "",
                      status: c.status,
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant={rosterClassId === c.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setRosterClassId(c.id)}
                >
                  Roster
                </Button>
              </div>
            </li>
          ))}
          {classesQ.isSuccess && classes.length === 0 ? (
            <EmptyState>No classes yet.</EmptyState>
          ) : null}
        </ul>
      </Panel>

      {rosterClass ? (
        <Panel
          title={`Roster · ${rosterClass.name}`}
          description={`Only active learners from ${rosterClass.schoolName} can be enrolled.`}
        >
          {rosterQ.isLoading ? <Loading /> : null}
          <ErrorNote error={rosterQ.error ?? rosterM.error} />
          {rosterQ.data ? (
            rosterQ.data.eligible.length === 0 ? (
              <EmptyState>No learners at this school yet.</EmptyState>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  rosterM.mutate();
                }}
              >
                <ul className="grid gap-2 sm:grid-cols-2">
                  {rosterQ.data.eligible.map(
                    (l: {
                      id: string;
                      displayName: string;
                      learnerCode: string;
                      status: string;
                    }) => {
                      const checked = selected.has(l.id);
                      return (
                        <li key={l.id}>
                          <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-sm">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={l.status !== "active" && !checked}
                              onChange={(e) => {
                                const next = new Set(selected);
                                if (e.target.checked) next.add(l.id);
                                else next.delete(l.id);
                                setSelected(next);
                              }}
                            />
                            <span className="flex-1">{l.displayName}</span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {l.learnerCode}
                            </span>
                            {l.status !== "active" ? <StatusBadge status={l.status} /> : null}
                          </label>
                        </li>
                      );
                    },
                  )}
                </ul>
                <div className="mt-5 flex gap-3">
                  <Button type="submit" disabled={rosterM.isPending}>
                    Save roster ({selected.size})
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setRosterClassId(null)}>
                    Close
                  </Button>
                </div>
              </form>
            )
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}
