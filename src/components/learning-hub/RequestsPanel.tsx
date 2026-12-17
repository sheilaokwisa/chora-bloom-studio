import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { listSchools } from "@/lib/learning-hub.people.functions";
import {
  approveAccessRequest,
  listAccessRequests,
  rejectAccessRequest,
} from "@/lib/learning-hub.portal.functions";
import { EmptyState, ErrorNote, Loading, PageHeader } from "./kit";
import { formatDate, nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

const area = HUB_AREAS.find((a) => a.to.endsWith("/requests"))!;
type Status = "pending" | "approved" | "rejected";
export type Request = {
  id: string;
  requestedRole: "student" | "tutor" | "reviewer";
  displayName: string;
  email: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  schoolName: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  guardianEmail: string | null;
  bio: string | null;
  status: Status;
  decisionReason: string | null;
  createdAt: string;
};

const PREVIEW_SCHOOLS = [{ id: "nairobi-academy", name: "Nairobi Academy", status: "active" }];

const ROLE_LABEL = { student: "Student", tutor: "Tutor", reviewer: "Reviewer" } as const;

/** `preview` supplies sample rows and skips the server calls (preview route only). */
export function RequestsPanel({ preview }: { preview?: Request[] }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("pending");
  const listFn = useServerFn(listAccessRequests);
  const schoolsFn = useServerFn(listSchools);
  const q = useQuery({
    enabled: !preview,
    queryKey: ["learning-requests", status],
    queryFn: () => listFn({ data: { status } }),
  });
  const schoolsQ = useQuery({ queryKey: ["learning-schools"], queryFn: () => schoolsFn(), enabled: !preview });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["learning-requests"] });
    queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
  };
  const rows = (preview ?? q.data ?? []) as Request[];
  const schools = (schoolsQ.data ?? (preview ? PREVIEW_SCHOOLS : [])) as { id: string; name: string; status: string }[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
      />

      <div
        role="tablist"
        aria-label="Request status"
        className="inline-flex rounded-xl border border-border bg-card p-1"
      >
        {(["pending", "approved", "rejected"] as Status[]).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={status === s}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${status === s ? "bg-brand-brown text-white" : "text-muted-foreground hover:text-foreground"}`}
          >
            {s}
          </button>
        ))}
      </div>

      {q.isLoading ? <Loading /> : null}
      <ErrorNote error={q.error} />
      {q.isSuccess && rows.length === 0 ? <EmptyState>No {status} requests.</EmptyState> : null}

      <ul className="grid gap-5 lg:grid-cols-2">
        {rows.map((r) => (
          <RequestCard
            key={r.id}
            request={r}
            schools={schools}
            readOnly={status !== "pending"}
            onDone={refresh}
          />
        ))}
      </ul>
    </div>
  );
}

function RequestCard({
  request: r,
  schools,
  readOnly,
  onDone,
}: {
  request: Request;
  schools: { id: string; name: string }[];
  readOnly: boolean;
  onDone: () => void;
}) {
  const approve = useServerFn(approveAccessRequest);
  const reject = useServerFn(rejectAccessRequest);
  const [schoolId, setSchoolId] = useState(schools[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const approveM = useMutation({
    mutationFn: () =>
      approve({ data: { id: r.id, schoolId: r.requestedRole === "student" ? schoolId : null } }),
    onSuccess: onDone,
  });
  const rejectM = useMutation({
    mutationFn: () => reject({ data: { id: r.id, reason: reason.trim() } }),
    onSuccess: onDone,
  });
  const busy = approveM.isPending || rejectM.isPending;

  return (
    <li className="rounded-2xl border border-border bg-card p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-xl">{r.displayName}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(r.createdAt)} · {r.email ?? "no email"} · {r.phone ?? "no phone"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            status={r.requestedRole === "student" ? "pending" : r.requestedRole}
            label={ROLE_LABEL[r.requestedRole]}
          />
          <StatusBadge status={r.status} />
        </div>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        {r.requestedRole === "student" ? (
          <>
            <Info label="Date of birth" value={formatDate(r.dateOfBirth)} />
            <Info label="School (as given)" value={r.schoolName ?? "—"} />
            <Info label="Guardian" value={r.guardianName ?? "—"} />
            <Info label="Guardian phone" value={r.guardianPhone ?? "—"} />
            <Info label="Guardian email" value={r.guardianEmail ?? "—"} />
          </>
        ) : (
          <div className="sm:col-span-2">
            <Info label="Background" value={r.bio ?? "—"} />
          </div>
        )}
      </dl>

      {readOnly ? (
        r.decisionReason ? (
          <p className="mt-4 rounded-lg bg-muted/60 p-3 text-sm">Reason: {r.decisionReason}</p>
        ) : null
      ) : (
        <div className="mt-6 space-y-4 border-t border-border pt-5">
          {r.requestedRole === "student" ? (
            <label className="block text-sm font-medium">
              Assign to school
              <select
                className={`${nativeFieldClass} mt-2`}
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
              >
                {schools.length === 0 ? <option value="">Add a school first</option> : null}
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="block text-sm font-medium">
            Reason (required to reject)
            <textarea
              className={`${nativeFieldClass} mt-2 h-20 py-2`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <ErrorNote error={approveM.error ?? rejectM.error} />
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={busy || (r.requestedRole === "student" && !schoolId)}
              onClick={() => approveM.mutate()}
            >
              Confirm {ROLE_LABEL[r.requestedRole].toLowerCase()}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy || reason.trim().length < 3}
              onClick={() => rejectM.mutate()}
            >
              Reject with reason
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );
}
