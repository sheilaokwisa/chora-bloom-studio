import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { listClasses } from "@/lib/learning-hub.people.functions";
import { getAttendanceSheet, saveAttendance } from "@/lib/learning-hub.delivery.functions";
import { ATTENDANCE_STATUSES } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Field, Loading, PageHeader, Panel } from "./kit";
import { nativeFieldClass, todayIso } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/attendance"))!;
type Status = (typeof ATTENDANCE_STATUSES)[number];
type Row = {
  learnerId: string;
  displayName: string;
  learnerCode: string;
  status: Status | null;
  notes: string;
};

export function AttendancePanel() {
  const queryClient = useQueryClient();
  const classesFn = useServerFn(listClasses);
  const sheetFn = useServerFn(getAttendanceSheet);
  const saveFn = useServerFn(saveAttendance);

  const [classId, setClassId] = useState("");
  const [sessionDate, setSessionDate] = useState(todayIso());
  const [rows, setRows] = useState<Row[]>([]);
  const [dirty, setDirty] = useState(false);

  const classesQ = useQuery({ queryKey: ["learning-classes"], queryFn: () => classesFn() });
  const sheetQ = useQuery({
    queryKey: ["learning-attendance", classId, sessionDate],
    queryFn: () => sheetFn({ data: { classId, sessionDate } }),
    enabled: !!classId && !!sessionDate,
  });

  useEffect(() => {
    if (sheetQ.data) {
      setRows((sheetQ.data as Row[]).map((r) => ({ ...r, status: r.status ?? "present" })));
      setDirty(false);
    }
  }, [sheetQ.data]);

  const saveM = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          classId,
          sessionDate,
          records: rows.map((r) => ({
            learnerId: r.learnerId,
            status: r.status ?? "absent",
            notes: r.notes || null,
          })),
        },
      }),
    onSuccess: () => {
      setDirty(false);
      queryClient.invalidateQueries({ queryKey: ["learning-attendance", classId, sessionDate] });
      queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
    },
  });

  const classes = (classesQ.data ?? []) as { id: string; name: string; status: string }[];
  const setStatus = (learnerId: string, status: Status) => {
    setRows(rows.map((r) => (r.learnerId === learnerId ? { ...r, status } : r)));
    setDirty(true);
  };
  const markAll = (status: Status) => {
    setRows(rows.map((r) => ({ ...r, status })));
    setDirty(true);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
      />

      <Panel
        title="Session"
        description="Choose a class and date. Each learner's attendance is saved for that session."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Class" htmlFor="att-class">
            <select
              id="att-class"
              className={nativeFieldClass}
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
          <Field label="Session date" htmlFor="att-date">
            <input
              id="att-date"
              type="date"
              className={nativeFieldClass}
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
            />
          </Field>
        </div>
      </Panel>

      {classId ? (
        <Panel title="Register" description="Only enrolled, active learners appear here.">
          {sheetQ.isLoading ? <Loading /> : null}
          <ErrorNote error={sheetQ.error ?? saveM.error} />
          {sheetQ.isSuccess && rows.length === 0 ? (
            <EmptyState>No active learners are enrolled in this class.</EmptyState>
          ) : null}
          {rows.length > 0 ? (
            <>
              <div className="mb-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => markAll("present")}
                >
                  Mark all present
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => markAll("absent")}>
                  Mark all absent
                </Button>
              </div>
              <ul className="divide-y divide-border">
                {rows.map((r) => (
                  <li
                    key={r.learnerId}
                    className="grid items-center gap-3 py-3 sm:grid-cols-[1fr_180px_1fr]"
                  >
                    <div>
                      <p className="font-medium">{r.displayName}</p>
                      <p className="font-mono text-xs text-muted-foreground">{r.learnerCode}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        aria-label={`Attendance for ${r.displayName}`}
                        className={nativeFieldClass}
                        value={r.status ?? "present"}
                        onChange={(e) => setStatus(r.learnerId, e.target.value as Status)}
                      >
                        {ATTENDANCE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                          </option>
                        ))}
                      </select>
                      <StatusBadge status={r.status ?? "present"} />
                    </div>
                    <input
                      aria-label={`Note for ${r.displayName}`}
                      className={nativeFieldClass}
                      placeholder="Optional note"
                      value={r.notes}
                      onChange={(e) => {
                        setRows(
                          rows.map((x) =>
                            x.learnerId === r.learnerId ? { ...x, notes: e.target.value } : x,
                          ),
                        );
                        setDirty(true);
                      }}
                    />
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center gap-3">
                <Button
                  type="button"
                  disabled={!dirty || saveM.isPending}
                  onClick={() => saveM.mutate()}
                >
                  Save attendance
                </Button>
                {saveM.isSuccess && !dirty ? (
                  <p className="text-sm text-emerald-700">Saved.</p>
                ) : null}
              </div>
            </>
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}
