import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createLearner,
  listLearners,
  listSchools,
  recordGuardianConsent,
  setLearnerStatus,
  updateLearnerDetails,
  withdrawGuardianConsent,
} from "@/lib/learning-hub.people.functions";
import { canActivateLearner } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Field, Loading, PageHeader, Panel } from "./kit";
import { formatDate, nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/learners"))!;

type Learner = {
  id: string;
  learnerCode: string;
  displayName: string;
  status: "pending_consent" | "active" | "inactive" | "suspended";
  schoolId: string;
  schoolName: string;
  dateOfBirth: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  guardianEmail: string | null;
  notes: string;
  consentRecordedAt: string | null;
  consentWithdrawnAt: string | null;
  activeClassCount: number;
};

type FormState = {
  id?: string;
  schoolId: string;
  displayName: string;
  dateOfBirth: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  notes: string;
};

const blank = (schoolId = ""): FormState => ({
  schoolId,
  displayName: "",
  dateOfBirth: "",
  guardianName: "",
  guardianPhone: "",
  guardianEmail: "",
  notes: "",
});

export function LearnersPanel() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listLearners);
  const schoolsFn = useServerFn(listSchools);
  const createFn = useServerFn(createLearner);
  const updateFn = useServerFn(updateLearnerDetails);
  const consentFn = useServerFn(recordGuardianConsent);
  const withdrawFn = useServerFn(withdrawGuardianConsent);
  const statusFn = useServerFn(setLearnerStatus);

  const [form, setForm] = useState<FormState | null>(null);
  const learnersQ = useQuery({ queryKey: ["learning-learners"], queryFn: () => listFn() });
  const schoolsQ = useQuery({ queryKey: ["learning-schools"], queryFn: () => schoolsFn() });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["learning-learners"] });
    queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
    queryClient.invalidateQueries({ queryKey: ["learning-schools"] });
  };

  const saveM = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = {
        displayName: f.displayName.trim(),
        dateOfBirth: f.dateOfBirth || null,
        guardianName: f.guardianName.trim(),
        guardianPhone: f.guardianPhone.trim(),
        guardianEmail: f.guardianEmail.trim() || null,
        notes: f.notes.trim() || null,
      };
      if (f.id) await updateFn({ data: { id: f.id, ...payload } });
      else await createFn({ data: { schoolId: f.schoolId, ...payload } });
    },
    onSuccess: () => {
      setForm(null);
      refresh();
    },
  });
  const consentM = useMutation({
    mutationFn: (vars: { id: string; withdraw: boolean }) =>
      vars.withdraw ? withdrawFn({ data: { id: vars.id } }) : consentFn({ data: { id: vars.id } }),
    onSuccess: refresh,
  });
  const statusM = useMutation({
    mutationFn: (vars: { id: string; status: "active" | "inactive" | "suspended" }) =>
      statusFn({ data: vars }),
    onSuccess: refresh,
  });

  const learners = (learnersQ.data ?? []) as Learner[];
  const schools = (schoolsQ.data ?? []) as { id: string; name: string; status: string }[];
  const validForm =
    !!form &&
    form.schoolId.length > 0 &&
    form.displayName.trim().length >= 2 &&
    form.guardianName.trim().length >= 2 &&
    form.guardianPhone.trim().length >= 7;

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
            onClick={() => setForm(blank(schools[0]?.id ?? ""))}
            disabled={schools.length === 0}
          >
            Add learner
          </Button>
        }
      />

      {schools.length === 0 && schoolsQ.isSuccess ? (
        <p className="rounded-md border border-dashed border-input p-4 text-sm text-muted-foreground">
          Add a school before creating learners.
        </p>
      ) : null}

      {form ? (
        <Panel
          title={form.id ? "Edit learner" : "New learner"}
          description="Guardian details are recorded by an administrator. Guardians have no login."
        >
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (validForm) saveM.mutate(form);
            }}
          >
            <Field label="School" htmlFor="l-school">
              <select
                id="l-school"
                className={nativeFieldClass}
                value={form.schoolId}
                disabled={!!form.id}
                onChange={(e) => setForm({ ...form, schoolId: e.target.value })}
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Learner name" htmlFor="l-name">
              <Input
                id="l-name"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              />
            </Field>
            <Field label="Date of birth" htmlFor="l-dob">
              <Input
                id="l-dob"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </Field>
            <Field label="Guardian name" htmlFor="l-gname">
              <Input
                id="l-gname"
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
              />
            </Field>
            <Field label="Guardian phone" htmlFor="l-gphone">
              <Input
                id="l-gphone"
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
              />
            </Field>
            <Field label="Guardian email (optional)" htmlFor="l-gemail">
              <Input
                id="l-gemail"
                type="email"
                value={form.guardianEmail}
                onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notes" htmlFor="l-notes">
                <textarea
                  id="l-notes"
                  className={`${nativeFieldClass} h-24 py-2`}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <ErrorNote error={saveM.error} />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={!validForm || saveM.isPending}>
                {form.id ? "Save changes" : "Create learner"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel
        title="Learners"
        description="Activation requires recorded guardian consent. Withdrawing consent suspends the learner."
      >
        {learnersQ.isLoading ? <Loading /> : null}
        <ErrorNote error={learnersQ.error ?? consentM.error ?? statusM.error} />
        {learnersQ.isSuccess && learners.length === 0 ? (
          <EmptyState>No learners yet.</EmptyState>
        ) : null}
        <ul className="divide-y divide-border">
          {learners.map((l) => {
            const gate = canActivateLearner({
              consent_recorded_at: l.consentRecordedAt,
              consent_withdrawn_at: l.consentWithdrawnAt,
            });
            const busy = consentM.isPending || statusM.isPending;
            return (
              <li key={l.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {l.displayName}{" "}
                      <span className="ml-2 font-mono text-xs text-muted-foreground">
                        {l.learnerCode}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {l.schoolName} · Guardian: {l.guardianName ?? "—"}{" "}
                      {l.guardianPhone ? `· ${l.guardianPhone}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Consent:{" "}
                      {l.consentRecordedAt
                        ? `recorded ${formatDate(l.consentRecordedAt)}`
                        : "not recorded"}
                      {l.consentWithdrawnAt
                        ? ` · withdrawn ${formatDate(l.consentWithdrawnAt)}`
                        : ""}{" "}
                      · Classes: {l.activeClassCount}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={l.status} />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setForm({
                          id: l.id,
                          schoolId: l.schoolId,
                          displayName: l.displayName,
                          dateOfBirth: l.dateOfBirth ?? "",
                          guardianName: l.guardianName ?? "",
                          guardianPhone: l.guardianPhone ?? "",
                          guardianEmail: l.guardianEmail ?? "",
                          notes: l.notes,
                        })
                      }
                    >
                      Edit
                    </Button>
                    {l.consentRecordedAt && !l.consentWithdrawnAt ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => consentM.mutate({ id: l.id, withdraw: true })}
                      >
                        Withdraw consent
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => consentM.mutate({ id: l.id, withdraw: false })}
                      >
                        Record consent
                      </Button>
                    )}
                    {l.status !== "active" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy || !gate.ok}
                        title={gate.ok ? undefined : gate.reason}
                        onClick={() => statusM.mutate({ id: l.id, status: "active" })}
                      >
                        Activate
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => statusM.mutate({ id: l.id, status: "suspended" })}
                      >
                        Suspend
                      </Button>
                    )}
                  </div>
                </div>
                {!gate.ok && l.status !== "active" ? (
                  <p className="mt-2 text-xs text-amber-700">{gate.reason}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
