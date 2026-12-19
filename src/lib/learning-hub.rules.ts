// Pure Learning Hub rules shared by server functions and admin screens.
// No imports: keeps these checks testable with `node --test` and free of
// server-only dependencies. Database triggers and RLS remain the enforcement
// layer; these helpers give administrators clear errors before a round trip.

/** The only learner programme that is live. Other programmes stay club-only. */
export const ACTIVE_LEARNING_PROGRAMME_SLUG = "ai-for-teens";

export const LEARNER_STATUSES = ["pending_consent", "active", "inactive", "suspended"] as const;
export const CLASS_STATUSES = ["active", "closed", "inactive"] as const;
export const TERM_STATUSES = ["planned", "open", "closed"] as const;
export const ATTENDANCE_STATUSES = ["present", "absent", "late", "excused"] as const;
export const PROGRESS_STATES = ["not_started", "in_progress", "completed"] as const;
export const ASSIGNMENT_KINDS = ["assignment", "project"] as const;
export const ASSIGNMENT_STATUSES = ["draft", "published", "closed"] as const;
export const STAFF_ROLES = ["tutor", "reviewer", "both"] as const;

export type LearnerStatus = (typeof LEARNER_STATUSES)[number];
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];
export type ProgressState = (typeof PROGRESS_STATES)[number];

export function isActiveProgramme(slug: string | null | undefined): boolean {
  return slug === ACTIVE_LEARNING_PROGRAMME_SLUG;
}

/** A learner may only be activated once guardian consent is recorded and not withdrawn. */
export function canActivateLearner(learner: {
  consent_recorded_at: string | null;
  consent_withdrawn_at: string | null;
}): { ok: true } | { ok: false; reason: string } {
  if (!learner.consent_recorded_at) {
    return { ok: false, reason: "Record guardian consent before activating this learner." };
  }
  if (learner.consent_withdrawn_at) {
    return { ok: false, reason: "Guardian consent was withdrawn. The learner stays suspended." };
  }
  return { ok: true };
}

/** Learner codes are human-readable and never reuse an auth identifier. */
export function formatLearnerCode(year: number, sequence: number): string {
  const yy = String(year % 100).padStart(2, "0");
  return `CHR-${yy}-${String(sequence).padStart(4, "0")}`;
}

/**
 * Learners have no email address of their own at launch. The auth account
 * needs a unique address, so we derive one from the learner code on a domain
 * that never receives mail. Sign-in is disabled while launch controls are off.
 */
export function placeholderLearnerEmail(learnerCode: string): string {
  return `${learnerCode.toLowerCase()}@learners.choranami.co.ke`;
}

export function isValidDateRange(startsOn: string, endsOn: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(startsOn) && /^\d{4}-\d{2}-\d{2}$/.test(endsOn) && startsOn <= endsOn
  );
}

/** Share of recorded sessions where the learner was present or late. Null when nothing is recorded. */
export function attendanceRate(statuses: AttendanceStatus[]): number | null {
  if (statuses.length === 0) return null;
  const attended = statuses.filter((s) => s === "present" || s === "late").length;
  return Math.round((attended / statuses.length) * 100);
}

/** Completed lessons out of delivered lessons. Null when the class has no delivered lessons. */
export function progressPercent(
  states: ProgressState[],
  deliveredLessonCount: number,
): number | null {
  if (deliveredLessonCount <= 0) return null;
  const completed = states.filter((s) => s === "completed").length;
  return Math.min(100, Math.round((completed / deliveredLessonCount) * 100));
}

/** Storage keys for lesson materials: resources/<lesson_id>/<safe-file-name>. */
export function resourceStorageKey(lessonId: string, fileName: string, now: number): string {
  const safe = fileName
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  return `resources/${lessonId}/${now}-${safe || "file"}`;
}

export function isResourceKeyForLesson(storageKey: string, lessonId: string): boolean {
  return storageKey.startsWith(`resources/${lessonId}/`);
}
