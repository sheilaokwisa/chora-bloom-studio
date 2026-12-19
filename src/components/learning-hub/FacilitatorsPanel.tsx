import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  assignModuleStaff,
  inviteFacilitator,
  listFacilitators,
  removeModuleStaff,
  setFacilitatorActive,
} from "@/lib/learning-hub.people.functions";
import { EmptyState, ErrorNote, Field, Loading, PageHeader, Panel } from "./kit";
import { nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/facilitators"))!;
const ROLES = ["tutor", "reviewer", "both"] as const;

type Facilitator = { id: string; user_id: string; display_name: string; active: boolean };
type Assignment = {
  id: string;
  module_id: string;
  tutor_user_id: string;
  role: (typeof ROLES)[number];
};
type Staff = {
  facilitators: Facilitator[];
  assignments: Assignment[];
  modules: { id: string; title: string }[];
};

export function FacilitatorsPanel() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listFacilitators);
  const inviteFn = useServerFn(inviteFacilitator);
  const activeFn = useServerFn(setFacilitatorActive);
  const assignFn = useServerFn(assignModuleStaff);
  const removeFn = useServerFn(removeModuleStaff);

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number]>("tutor");

  const staffQ = useQuery({ queryKey: ["learning-facilitators"], queryFn: () => listFn() });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["learning-facilitators"] });

  const inviteM = useMutation({
    mutationFn: () => inviteFn({ data: { email: email.trim(), displayName: displayName.trim() } }),
    onSuccess: () => {
      setEmail("");
      setDisplayName("");
      refresh();
    },
  });
  const activeM = useMutation({
    mutationFn: (vars: { id: string; active: boolean }) => activeFn({ data: vars }),
    onSuccess: refresh,
  });
  const assignM = useMutation({
    mutationFn: () => assignFn({ data: { moduleId, facilitatorUserId: userId, role } }),
    onSuccess: refresh,
  });
  const removeM = useMutation({
    mutationFn: (id: string) => removeFn({ data: { id } }),
    onSuccess: refresh,
  });

  const staff = staffQ.data as Staff | undefined;
  const facilitators = staff?.facilitators ?? [];
  const nameFor = (uid: string) =>
    facilitators.find((f) => f.user_id === uid)?.display_name ?? "Unknown";
  const activeOptions = facilitators.filter((f) => f.active);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
      />

      <Panel
        title="Invite a facilitator"
        description="Existing accounts are reused. Otherwise an invitation email is sent."
      >
        <form
          className="grid gap-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            inviteM.mutate();
          }}
        >
          <Field label="Full name" htmlFor="fac-name">
            <Input
              id="fac-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={inviteM.isPending}
            />
          </Field>
          <Field label="Email" htmlFor="fac-email">
            <Input
              id="fac-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={inviteM.isPending}
            />
          </Field>
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={inviteM.isPending || !email.includes("@") || displayName.trim().length < 2}
            >
              Invite facilitator
            </Button>
          </div>
          <div className="sm:col-span-3">
            <ErrorNote error={inviteM.error} />
            {inviteM.isSuccess ? (
              <p className="text-sm text-emerald-700">Facilitator saved.</p>
            ) : null}
          </div>
        </form>
      </Panel>

      <Panel
        title="Facilitators"
        description="Deactivating a facilitator removes their access to classes and modules."
      >
        {staffQ.isLoading ? <Loading /> : null}
        <ErrorNote error={staffQ.error ?? activeM.error} />
        {staff && facilitators.length === 0 ? <EmptyState>No facilitators yet.</EmptyState> : null}
        <ul className="divide-y divide-border">
          {facilitators.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{f.display_name}</p>
                <p className="text-xs text-muted-foreground">
                  {staff?.assignments.filter((a) => a.tutor_user_id === f.user_id).length ?? 0}{" "}
                  module assignment(s)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={f.active ? "active" : "inactive"} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={activeM.isPending}
                  onClick={() => activeM.mutate({ id: f.id, active: !f.active })}
                >
                  {f.active ? "Deactivate" : "Reactivate"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel
        title="Module tutors and reviewers"
        description="One person may be both. A reviewer never approves a lesson they wrote."
      >
        <form
          className="grid gap-4 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            assignM.mutate();
          }}
        >
          <Field label="Module" htmlFor="staff-module">
            <select
              id="staff-module"
              className={nativeFieldClass}
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
            >
              <option value="">Choose a module</option>
              {(staff?.modules ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Facilitator" htmlFor="staff-person">
            <select
              id="staff-person"
              className={nativeFieldClass}
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            >
              <option value="">Choose a facilitator</option>
              {activeOptions.map((f) => (
                <option key={f.id} value={f.user_id}>
                  {f.display_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Role" htmlFor="staff-role">
            <select
              id="staff-role"
              className={nativeFieldClass}
              value={role}
              onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r === "both" ? "Tutor & reviewer" : r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end">
            <Button type="submit" disabled={assignM.isPending || !moduleId || !userId}>
              Assign
            </Button>
          </div>
          <div className="sm:col-span-4">
            <ErrorNote error={assignM.error ?? removeM.error} />
          </div>
        </form>

        <ul className="mt-6 divide-y divide-border">
          {(staff?.assignments ?? []).map((a) => {
            const moduleTitle = staff?.modules.find((m) => m.id === a.module_id)?.title ?? "Module";
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{nameFor(a.tutor_user_id)}</p>
                  <p className="text-xs text-muted-foreground">{moduleTitle}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={a.role} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={removeM.isPending}
                    onClick={() => removeM.mutate(a.id)}
                    aria-label="Remove assignment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            );
          })}
          {staff && staff.assignments.length === 0 ? (
            <EmptyState>No module staff assigned yet.</EmptyState>
          ) : null}
        </ul>
      </Panel>
    </div>
  );
}
