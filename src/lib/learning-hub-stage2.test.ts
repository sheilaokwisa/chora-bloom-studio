// Stage 2 Learning Hub rules. Run with: node --test src/lib/learning-hub-stage2.test.ts
import { test } from "node:test";
import { strictEqual, deepStrictEqual, ok } from "node:assert";
import {
  ACTIVE_LEARNING_PROGRAMME_SLUG,
  attendanceRate,
  canActivateLearner,
  formatLearnerCode,
  isActiveProgramme,
  isResourceKeyForLesson,
  isValidDateRange,
  placeholderLearnerEmail,
  progressPercent,
  resourceStorageKey,
} from "./learning-hub.rules.ts";

test("only AI for Teens is an active learner programme", () => {
  strictEqual(ACTIVE_LEARNING_PROGRAMME_SLUG, "ai-for-teens");
  strictEqual(isActiveProgramme("ai-for-teens"), true);
  strictEqual(isActiveProgramme("crochet-club"), false);
  strictEqual(isActiveProgramme(null), false);
});

test("learners cannot be activated without recorded, unwithdrawn consent", () => {
  strictEqual(
    canActivateLearner({ consent_recorded_at: null, consent_withdrawn_at: null }).ok,
    false,
  );
  strictEqual(
    canActivateLearner({
      consent_recorded_at: "2027-01-01T00:00:00Z",
      consent_withdrawn_at: "2027-02-01T00:00:00Z",
    }).ok,
    false,
  );
  strictEqual(
    canActivateLearner({ consent_recorded_at: "2027-01-01T00:00:00Z", consent_withdrawn_at: null })
      .ok,
    true,
  );
});

test("learner codes are zero-padded and two-digit year", () => {
  strictEqual(formatLearnerCode(2027, 7), "CHR-27-0007");
  strictEqual(formatLearnerCode(2031, 1234), "CHR-31-1234");
});

test("placeholder learner emails are lowercase and never a real mailbox", () => {
  const email = placeholderLearnerEmail("CHR-27-0007");
  strictEqual(email, "chr-27-0007@learners.choranami.co.ke");
  ok(email.includes("@learners."));
});

test("term date ranges must be ISO dates and ordered", () => {
  strictEqual(isValidDateRange("2027-01-10", "2027-03-30"), true);
  strictEqual(isValidDateRange("2027-01-10", "2027-01-10"), true);
  strictEqual(isValidDateRange("2027-03-30", "2027-01-10"), false);
  strictEqual(isValidDateRange("10/01/2027", "2027-03-30"), false);
});

test("attendance rate counts present and late as attended", () => {
  strictEqual(attendanceRate([]), null);
  strictEqual(attendanceRate(["present", "late", "absent", "excused"]), 50);
  strictEqual(attendanceRate(["present", "present", "present"]), 100);
});

test("progress percent uses delivered lessons as the denominator", () => {
  strictEqual(progressPercent(["completed", "in_progress"], 0), null);
  strictEqual(progressPercent(["completed", "in_progress"], 4), 25);
  strictEqual(progressPercent(["completed", "completed", "completed"], 2), 100);
});

test("resource keys sit under their lesson and are sanitised", () => {
  const key = resourceStorageKey(
    "25000000-0000-4000-8000-000000000001",
    "Week 1 Notes (final).pdf",
    1700000000000,
  );
  deepStrictEqual(key.split("/").slice(0, 2), [
    "resources",
    "25000000-0000-4000-8000-000000000001",
  ]);
  ok(!/[() ]/.test(key.split("/")[2]), "file name has no spaces or brackets");
  ok(key.endsWith("Week-1-Notes-final-.pdf") || key.endsWith("Week-1-Notes-final.pdf"));
  strictEqual(isResourceKeyForLesson(key, "25000000-0000-4000-8000-000000000001"), true);
  strictEqual(isResourceKeyForLesson(key, "25000000-0000-4000-8000-000000000002"), false);
});

test("resource file names fall back when nothing safe remains", () => {
  const key = resourceStorageKey("l1", "((()))", 1);
  strictEqual(key, "resources/l1/1-file");
});
