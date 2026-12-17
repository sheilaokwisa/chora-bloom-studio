/* eslint-disable @typescript-eslint/no-explicit-any -- Learning Hub tables are not in the generated Supabase types yet; joined rows are normalised in each handler. */
// Learning Hub server functions: schools, terms, facilitators and module staff,
// learners with guardian consent, and classes with rosters.
// Admin-only. Learner and facilitator accounts are created server-side through the
// service role (see learning-hub.accounts.server.ts); RLS and triggers enforce the rest.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertLearningAdmin, fail, hub, unwrap } from "./learning-hub.access";
import {
  ACTIVE_LEARNING_PROGRAMME_SLUG,
  canActivateLearner,
  formatLearnerCode,
  isActiveProgramme,
  isValidDateRange,
} from "./learning-hub.rules";

const uuid = z.string().uuid();
const uuidInput = z.object({ id: uuid });
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date");

// ---------------------------------------------------------------------------
// Schools
// ---------------------------------------------------------------------------
export const listSchools = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const [schools, learners] = await Promise.all([
      sb.from("learning_schools").select("*").order("name", { ascending: true }),
      sb.from("learning_learners").select("school_id"),
    ]);
    fail(schools.error);
    fail(learners.error);
    const counts = new Map<string, number>();
    for (const l of (learners.data ?? []) as { school_id: string }[]) {
      counts.set(l.school_id, (counts.get(l.school_id) ?? 0) + 1);
    }
    return (schools.data ?? []).map((s: any) => ({
      id: s.id as string,
      name: s.name as string,
      status: s.status as "active" | "inactive",
      learnerCount: counts.get(s.id) ?? 0,
    }));
  });

const schoolInput = z.object({
  id: uuid.optional(),
  name: z.string().trim().min(2).max(160),
  status: z.enum(["active", "inactive"]),
});

export const upsertSchool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => schoolInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    if (data.id) {
      const { error } = await sb
        .from("learning_schools")
        .update({ name: data.name, status: data.status })
        .eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const row = unwrap(
      await sb
        .from("learning_schools")
        .insert({ name: data.name, status: data.status })
        .select("id")
        .single(),
    );
    return { id: row.id as string };
  });

// ---------------------------------------------------------------------------
// Terms
// ---------------------------------------------------------------------------
export const listTerms = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const { data, error } = await hub(context.supabase)
      .from("learning_terms")
      .select("*")
      .order("starts_on", { ascending: false });
    fail(error);
    return (data ?? []) as {
      id: string;
      name: string;
      starts_on: string;
      ends_on: string;
      status: "planned" | "open" | "closed";
    }[];
  });

const termInput = z.object({
  id: uuid.optional(),
  name: z.string().trim().min(2).max(120),
  startsOn: dateString,
  endsOn: dateString,
  status: z.enum(["planned", "open", "closed"]),
});

export const upsertTerm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => termInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    if (!isValidDateRange(data.startsOn, data.endsOn)) {
      throw new Error("The term must end on or after its start date.");
    }
    const sb = hub(context.supabase);
    const payload = {
      name: data.name,
      starts_on: data.startsOn,
      ends_on: data.endsOn,
      status: data.status,
    };
    if (data.id) {
      const { error } = await sb.from("learning_terms").update(payload).eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const row = unwrap(await sb.from("learning_terms").insert(payload).select("id").single());
    return { id: row.id as string };
  });

// ---------------------------------------------------------------------------
// Facilitators and module staff
// ---------------------------------------------------------------------------
export const listFacilitators = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const [facilitators, assignments, modules] = await Promise.all([
      sb.from("learning_facilitators").select("*").order("display_name", { ascending: true }),
      sb.from("learning_module_tutor_assignments").select("id, module_id, tutor_user_id, role"),
      sb.from("learning_modules").select("id, title").order("sort_order", { ascending: true }),
    ]);
    fail(facilitators.error);
    fail(assignments.error);
    fail(modules.error);
    return {
      facilitators: (facilitators.data ?? []) as {
        id: string;
        user_id: string;
        display_name: string;
        active: boolean;
      }[],
      assignments: (assignments.data ?? []) as {
        id: string;
        module_id: string;
        tutor_user_id: string;
        role: "tutor" | "reviewer" | "both";
      }[],
      modules: (modules.data ?? []) as { id: string; title: string }[],
    };
  });

const inviteInput = z.object({
  email: z.string().trim().email().max(254),
  displayName: z.string().trim().min(2).max(120),
});

export const inviteFacilitator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => inviteInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { ensureFacilitatorAuthUser } = await import("./learning-hub.accounts.server");
    const sb = hub(context.supabase);
    const userId = await ensureFacilitatorAuthUser(data.email, data.displayName);

    const role = unwrap(
      await sb.from("learning_roles").select("role").eq("user_id", userId).maybeSingle(),
    );
    if (role && role.role !== "facilitator") {
      throw new Error(
        "This account is already set up as a learner and cannot also be a facilitator.",
      );
    }
    if (!role) {
      const { error } = await sb
        .from("learning_roles")
        .insert({ user_id: userId, role: "facilitator", assigned_by: context.userId });
      fail(error);
    }

    const { error } = await sb
      .from("learning_facilitators")
      .upsert(
        { user_id: userId, display_name: data.displayName, active: true },
        { onConflict: "user_id" },
      );
    fail(error);
    return { userId };
  });

export const setFacilitatorActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: uuid, active: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_facilitators")
      .update({ active: data.active })
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

const staffInput = z.object({
  moduleId: uuid,
  facilitatorUserId: uuid,
  role: z.enum(["tutor", "reviewer", "both"]),
});

export const assignModuleStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => staffInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const person = unwrap(
      await sb
        .from("learning_facilitators")
        .select("active")
        .eq("user_id", data.facilitatorUserId)
        .maybeSingle(),
    );
    if (!person?.active) throw new Error("Only an active facilitator can be assigned to a module.");

    const { error } = await sb.from("learning_module_tutor_assignments").upsert(
      {
        module_id: data.moduleId,
        tutor_user_id: data.facilitatorUserId,
        role: data.role,
        assigned_by: context.userId,
      },
      { onConflict: "module_id,tutor_user_id" },
    );
    fail(error);
    return { ok: true };
  });

export const removeModuleStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_module_tutor_assignments")
      .delete()
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Learners
// ---------------------------------------------------------------------------
export const listLearners = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const [learners, enrolments] = await Promise.all([
      sb
        .from("learning_learners")
        .select(
          "id, learner_code, display_name, status, school_id, date_of_birth, guardian_name, guardian_phone, guardian_email, notes, consent_recorded_at, consent_withdrawn_at, created_at, learning_schools(name)",
        )
        .order("display_name", { ascending: true }),
      sb.from("learning_enrollments").select("learner_id").eq("status", "active"),
    ]);
    fail(learners.error);
    fail(enrolments.error);
    const enrolled = new Map<string, number>();
    for (const e of (enrolments.data ?? []) as { learner_id: string }[]) {
      enrolled.set(e.learner_id, (enrolled.get(e.learner_id) ?? 0) + 1);
    }
    return (learners.data ?? []).map((l: any) => ({
      id: l.id as string,
      learnerCode: l.learner_code as string,
      displayName: l.display_name as string,
      status: l.status as "pending_consent" | "active" | "inactive" | "suspended",
      schoolId: l.school_id as string,
      schoolName: (l.learning_schools?.name as string | undefined) ?? "",
      dateOfBirth: (l.date_of_birth as string | null) ?? null,
      guardianName: (l.guardian_name as string | null) ?? null,
      guardianPhone: (l.guardian_phone as string | null) ?? null,
      guardianEmail: (l.guardian_email as string | null) ?? null,
      notes: (l.notes as string | null) ?? "",
      consentRecordedAt: (l.consent_recorded_at as string | null) ?? null,
      consentWithdrawnAt: (l.consent_withdrawn_at as string | null) ?? null,
      activeClassCount: enrolled.get(l.id) ?? 0,
    }));
  });

const learnerInput = z.object({
  schoolId: uuid,
  displayName: z.string().trim().min(2).max(120),
  dateOfBirth: dateString.optional().nullable(),
  guardianName: z.string().trim().min(2).max(120),
  guardianPhone: z.string().trim().min(7).max(30),
  guardianEmail: z.string().trim().email().max(254).optional().nullable().or(z.literal("")),
  notes: z.string().max(2000).optional().nullable(),
});

export const createLearner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => learnerInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { createLearnerAuthUser, deleteAuthUser } =
      await import("./learning-hub.accounts.server");
    const sb = hub(context.supabase);

    const { count, error: countError } = await sb
      .from("learning_learners")
      .select("id", { count: "exact", head: true });
    fail(countError);
    const year = new Date().getFullYear();
    let code = formatLearnerCode(year, (count ?? 0) + 1);
    for (let attempt = 1; attempt < 5; attempt += 1) {
      const { count: taken } = await sb
        .from("learning_learners")
        .select("id", { count: "exact", head: true })
        .eq("learner_code", code);
      if (!taken) break;
      code = formatLearnerCode(year, (count ?? 0) + 1 + attempt);
    }

    const userId = await createLearnerAuthUser(code, data.displayName);
    let learnerId: string;
    try {
      const learner = unwrap(
        await sb
          .from("learning_learners")
          .insert({
            auth_user_id: userId,
            learner_code: code,
            display_name: data.displayName,
            school_id: data.schoolId,
            status: "pending_consent",
            date_of_birth: data.dateOfBirth ?? null,
            guardian_name: data.guardianName,
            guardian_phone: data.guardianPhone,
            guardian_email: data.guardianEmail || null,
            notes: data.notes ?? "",
          })
          .select("id")
          .single(),
      );
      learnerId = learner.id as string;
    } catch (err) {
      await deleteAuthUser(userId);
      throw err;
    }

    // Roles are written separately; if that fails, remove the learner and auth record.
    const roleResult = await sb
      .from("learning_roles")
      .insert({ user_id: userId, role: "learner", assigned_by: context.userId });
    if (roleResult.error) {
      await sb.from("learning_learners").delete().eq("id", learnerId);
      await deleteAuthUser(userId);
      fail(roleResult.error);
    }
    return { id: learnerId, learnerCode: code };
  });

export const updateLearnerDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: uuid,
        displayName: z.string().trim().min(2).max(120),
        dateOfBirth: dateString.optional().nullable(),
        guardianName: z.string().trim().min(2).max(120),
        guardianPhone: z.string().trim().min(7).max(30),
        guardianEmail: z.string().trim().email().max(254).optional().nullable().or(z.literal("")),
        notes: z.string().max(2000).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_learners")
      .update({
        display_name: data.displayName,
        date_of_birth: data.dateOfBirth ?? null,
        guardian_name: data.guardianName,
        guardian_phone: data.guardianPhone,
        guardian_email: data.guardianEmail || null,
        notes: data.notes ?? "",
      })
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

export const recordGuardianConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_learners")
      .update({ consent_recorded_at: new Date().toISOString(), consent_withdrawn_at: null })
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

export const withdrawGuardianConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    // Withdrawal suspends access in the same write, so the learner never stays active without consent.
    const { error } = await hub(context.supabase)
      .from("learning_learners")
      .update({ consent_withdrawn_at: new Date().toISOString(), status: "suspended" })
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

export const setLearnerStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: uuid, status: z.enum(["active", "inactive", "suspended"]) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    if (data.status === "active") {
      const learner = unwrap(
        await sb
          .from("learning_learners")
          .select("consent_recorded_at, consent_withdrawn_at")
          .eq("id", data.id)
          .single(),
      );
      const gate = canActivateLearner(learner as any);
      if (!gate.ok) throw new Error(gate.reason);
    }
    const { error } = await sb
      .from("learning_learners")
      .update({ status: data.status })
      .eq("id", data.id);
    fail(error);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Programmes
// ---------------------------------------------------------------------------
export const listActiveProgrammes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const { data, error } = await hub(context.supabase)
      .from("programs")
      .select("slug, title")
      .eq("slug", ACTIVE_LEARNING_PROGRAMME_SLUG);
    fail(error);
    return (data ?? []) as { slug: string; title: string }[];
  });

// ---------------------------------------------------------------------------
// Classes and rosters
// ---------------------------------------------------------------------------
export const listClasses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const [classes, enrolments] = await Promise.all([
      sb
        .from("learning_classes")
        .select(
          "id, name, status, school_id, facilitator_id, term_id, program_slug, term_label, starts_on, ends_on, learning_schools(name), learning_facilitators(display_name), learning_terms(name)",
        )
        .order("created_at", { ascending: false }),
      sb.from("learning_enrollments").select("class_id").eq("status", "active"),
    ]);
    fail(classes.error);
    fail(enrolments.error);
    const counts = new Map<string, number>();
    for (const e of (enrolments.data ?? []) as { class_id: string }[]) {
      counts.set(e.class_id, (counts.get(e.class_id) ?? 0) + 1);
    }
    return (classes.data ?? []).map((c: any) => ({
      id: c.id as string,
      name: c.name as string,
      status: c.status as "active" | "closed" | "inactive",
      schoolId: c.school_id as string,
      schoolName: (c.learning_schools?.name as string | undefined) ?? "",
      facilitatorId: c.facilitator_id as string,
      facilitatorName: (c.learning_facilitators?.display_name as string | undefined) ?? "",
      termId: (c.term_id as string | null) ?? null,
      termName: (c.learning_terms?.name as string | undefined) ?? c.term_label,
      programSlug: (c.program_slug as string | null) ?? null,
      learnerCount: counts.get(c.id) ?? 0,
    }));
  });

const classInput = z.object({
  id: uuid.optional(),
  name: z.string().trim().min(2).max(160),
  schoolId: uuid,
  facilitatorId: uuid,
  termId: uuid.optional().nullable(),
  programSlug: z.string().min(1),
  status: z.enum(["active", "closed", "inactive"]),
});

export const upsertClass = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => classInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    if (!isActiveProgramme(data.programSlug)) {
      throw new Error("Only the AI for Teens programme can run classes at launch.");
    }
    const sb = hub(context.supabase);

    const facilitator = unwrap(
      await sb.from("learning_facilitators").select("active").eq("id", data.facilitatorId).single(),
    );
    if (!facilitator.active) throw new Error("Assign an active facilitator to this class.");

    let termLabel = "Unscheduled";
    if (data.termId) {
      const term = unwrap(
        await sb.from("learning_terms").select("name").eq("id", data.termId).single(),
      );
      termLabel = term.name as string;
    }

    const payload = {
      name: data.name,
      school_id: data.schoolId,
      facilitator_id: data.facilitatorId,
      term_id: data.termId ?? null,
      term_label: termLabel,
      program_slug: data.programSlug,
      status: data.status,
    };

    if (data.id) {
      const current = unwrap(
        await sb.from("learning_classes").select("school_id").eq("id", data.id).single(),
      );
      if (current.school_id !== data.schoolId) {
        const { count } = await sb
          .from("learning_enrollments")
          .select("id", { count: "exact", head: true })
          .eq("class_id", data.id);
        if (count)
          throw new Error("Remove the class roster before moving this class to another school.");
      }
      const { error } = await sb.from("learning_classes").update(payload).eq("id", data.id);
      fail(error);
      return { id: data.id };
    }
    const row = unwrap(await sb.from("learning_classes").insert(payload).select("id").single());
    return { id: row.id as string };
  });

export const getClassRoster = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => uuidInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const cls = unwrap(
      await sb.from("learning_classes").select("id, school_id").eq("id", data.id).single(),
    );

    const [enrolments, eligible] = await Promise.all([
      sb
        .from("learning_enrollments")
        .select("learner_id, status, learning_learners(display_name, learner_code, status)")
        .eq("class_id", data.id),
      sb
        .from("learning_learners")
        .select("id, display_name, learner_code, status")
        .eq("school_id", cls.school_id)
        .order("display_name", { ascending: true }),
    ]);
    fail(enrolments.error);
    fail(eligible.error);
    return {
      enrolled: ((enrolments.data ?? []) as any[])
        .filter((e) => e.status === "active")
        .map((e) => ({
          learnerId: e.learner_id as string,
          displayName: (e.learning_learners?.display_name as string) ?? "",
          learnerCode: (e.learning_learners?.learner_code as string) ?? "",
          learnerStatus: (e.learning_learners?.status as string) ?? "",
        })),
      eligible: (eligible.data ?? []).map((l: any) => ({
        id: l.id as string,
        displayName: l.display_name as string,
        learnerCode: l.learner_code as string,
        status: l.status as string,
      })),
    };
  });

export const setClassRoster = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ classId: uuid, learnerIds: z.array(uuid).max(500) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const sb = hub(context.supabase);
    const existing = unwrap(
      await sb
        .from("learning_enrollments")
        .select("id, learner_id, status")
        .eq("class_id", data.classId),
    );
    const rows = (existing ?? []) as { id: string; learner_id: string; status: string }[];
    const wanted = new Set(data.learnerIds);

    const toDeactivate = rows
      .filter((r) => r.status === "active" && !wanted.has(r.learner_id))
      .map((r) => r.id);
    const activeNow = new Set(rows.filter((r) => r.status === "active").map((r) => r.learner_id));
    const toAdd = data.learnerIds.filter((id) => !activeNow.has(id));

    if (toDeactivate.length) {
      const { error } = await sb
        .from("learning_enrollments")
        .update({ status: "inactive" })
        .in("id", toDeactivate);
      fail(error);
    }
    if (toAdd.length) {
      const { error } = await sb.from("learning_enrollments").upsert(
        toAdd.map((learnerId) => ({
          class_id: data.classId,
          learner_id: learnerId,
          status: "active",
        })),
        { onConflict: "learner_id,class_id" },
      );
      fail(error);
    }
    return { added: toAdd.length, removed: toDeactivate.length };
  });
