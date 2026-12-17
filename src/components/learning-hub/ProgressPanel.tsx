import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { listClasses } from "@/lib/learning-hub.people.functions";
import { getClassProgress, setLearnerProgress } from "@/lib/learning-hub.delivery.functions";
import { PROGRESS_STATES, progressPercent } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Field, Loading, PageHeader, Panel } from "./kit";
import { nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/progress"))!;
type State = (typeof PROGRESS_STATES)[number];

export function ProgressPanel() {
  const queryClient = useQueryClient();
  const classesFn = useServerFn(listClasses);
  const progressFn = useServerFn(getClassProgress);
  const setFn = useServerFn(setLearnerProgress);
  const [classId, setClassId] = useState("");

  const classesQ = useQuery({ queryKey: ["learning-classes"], queryFn: () => classesFn() });
  const progressQ = useQuery({
    queryKey: ["learning-progress", classId],
    queryFn: () => progressFn({ data: { classId } }),
    enabled: !!classId,
  });

  const setM = useMutation({
    mutationFn: (vars: { learnerId: string; lessonId: string; state: State }) =>
      setFn({ data: vars }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learning-progress", classId] });
      queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
    },
  });

  const classes = (classesQ.data ?? []) as { id: string; name: string }[];
  const data = progressQ.data as
    | {
        lessons: { id: string; title: string }[];
        learners: {
          learnerId: string;
          displayName: string;
          learnerCode: string;
          states: { lessonId: string; state: State }[];
        }[];
      }
    | undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
      />

      <Panel
        title="Class"
        description="Progress is recorded against the published lessons the class delivers."
      >
        <Field label="Class" htmlFor="prog-class">
          <select
            id="prog-class"
            className={`${nativeFieldClass} sm:max-w-sm`}
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
          >
            <option value="">Choose a class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </Panel>

      {classId ? (
        <Panel title="Progress grid" description="Mark each learner's state per lesson.">
          {progressQ.isLoading ? <Loading /> : null}
          <ErrorNote error={progressQ.error ?? setM.error} />
          {data && data.lessons.length === 0 ? (
            <EmptyState>
              This class has no published lessons yet. Approve lessons in Modules & Lessons first.
            </EmptyState>
          ) : null}
          {data && data.learners.length === 0 && data.lessons.length > 0 ? (
            <EmptyState>No active learners are enrolled.</EmptyState>
          ) : null}
          {data && data.lessons.length > 0 && data.learners.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="py-2 pr-4">
                      Learner
                    </th>
                    {data.lessons.map((l) => (
                      <th scope="col" key={l.id} className="px-2 py-2">
                        {l.title}
                      </th>
                    ))}
                    <th scope="col" className="px-2 py-2">
                      Complete
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.learners.map((learner) => {
                    const completed = learner.states.filter((s) => s.state === "completed").length;
                    const pct = progressPercent(
                      learner.states.map((s) => s.state),
                      data.lessons.length,
                    );
                    return (
                      <tr key={learner.learnerId} className="border-b border-border align-top">
                        <th scope="row" className="py-3 pr-4 text-left font-medium">
                          {learner.displayName}
                          <span className="block font-mono text-xs font-normal text-muted-foreground">
                            {learner.learnerCode}
                          </span>
                        </th>
                        {learner.states.map((s) => (
                          <td key={s.lessonId} className="px-2 py-3">
                            <div className="flex flex-col gap-2">
                              <select
                                aria-label={`${learner.displayName}: ${data.lessons.find((l) => l.id === s.lessonId)?.title ?? "lesson"} state`}
                                className={nativeFieldClass}
                                value={s.state}
                                disabled={setM.isPending}
                                onChange={(e) =>
                                  setM.mutate({
                                    learnerId: learner.learnerId,
                                    lessonId: s.lessonId,
                                    state: e.target.value as State,
                                  })
                                }
                              >
                                {PROGRESS_STATES.map((p) => (
                                  <option key={p} value={p}>
                                    {p.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase())}
                                  </option>
                                ))}
                              </select>
                              <StatusBadge status={s.state} />
                            </div>
                          </td>
                        ))}
                        <td className="px-2 py-3 font-medium">
                          {pct === null ? "—" : `${pct}%`}
                          <span className="block text-xs font-normal text-muted-foreground">
                            {completed}/{data.lessons.length}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}
