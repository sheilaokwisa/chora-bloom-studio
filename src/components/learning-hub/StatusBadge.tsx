const NEUTRAL = "border-border bg-muted text-muted-foreground";
const POSITIVE = "border-emerald-400/40 bg-emerald-50 text-emerald-800";
const WARNING = "border-amber-400/40 bg-amber-50 text-amber-800";
const NEGATIVE = "border-rose-400/40 bg-rose-50 text-rose-800";
const ARCHIVED = "border-slate-400/40 bg-slate-50 text-slate-700";
const INFO = "border-brand-blue/40 bg-brand-blue/10 text-brand-brown";

const STYLES: Record<string, string> = {
  // Generic lifecycle
  draft: NEUTRAL,
  planned: NEUTRAL,
  not_started: NEUTRAL,
  pending: NEUTRAL,
  submitted: WARNING,
  pending_review: WARNING,
  pending_consent: WARNING,
  needs_revision: WARNING,
  unverified: WARNING,
  published: POSITIVE,
  approved: POSITIVE,
  active: POSITIVE,
  open: POSITIVE,
  reviewed: POSITIVE,
  completed: POSITIVE,
  verified: POSITIVE,
  present: POSITIVE,
  rejected: NEGATIVE,
  suspended: NEGATIVE,
  absent: NEGATIVE,
  archived: ARCHIVED,
  inactive: ARCHIVED,
  closed: ARCHIVED,
  excused: INFO,
  late: WARNING,
  in_progress: INFO,
  waived: INFO,
  available: INFO,
  // Assignment kinds
  assignment: INFO,
  project: INFO,
  tutor: INFO,
  reviewer: INFO,
  both: INFO,
};

const LABELS: Record<string, string> = {
  draft: "Draft",
  planned: "Planned",
  published: "Published",
  archived: "Archived",
  submitted: "Submitted",
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  pending_consent: "Awaiting consent",
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
  open: "Open",
  closed: "Closed",
  needs_revision: "Needs revision",
  reviewed: "Reviewed",
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  present: "Present",
  absent: "Absent",
  late: "Late",
  excused: "Excused",
  assignment: "Assignment",
  project: "Project",
  tutor: "Tutor",
  reviewer: "Reviewer",
  both: "Tutor & reviewer",
  verified: "Verified",
  unverified: "Unverified",
  waived: "Waived",
  available: "Available",
  pending: "Pending",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${STYLES[status] ?? NEUTRAL}`}
    >
      {label ?? LABELS[status] ?? status}
    </span>
  );
}
