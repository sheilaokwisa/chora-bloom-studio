/* eslint-disable @typescript-eslint/no-explicit-any -- Learning Hub tables are not in the generated Supabase types yet; joined rows are normalised in each handler. */
// Access requests: anyone signed in can ask to join as a student, tutor or reviewer.
// Administrators decide. Approval runs atomically in the database (migration 0013).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertLearningAdmin, fail, hub } from "./learning-hub.access";

const uuid = z.string().uuid();
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date");

/** What the signed-in user can do in the Learning Hub, and where their request stands. */
export const getMyLearningAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = hub(context.supabase);
    const [isAdmin, roles, request, signinOpen] = await Promise.all([
      sb.rpc("learning_is_admin"),
      sb.from("learning_roles").select("role").eq("user_id", context.userId).maybeSingle(),
      sb
        .from("learning_access_requests")
        .select("id, requested_role, status, decision_reason, created_at, decided_at")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      sb.rpc("learning_signin_open"),
    ]);
    fail(isAdmin.error);
    fail(roles.error);
    fail(request.error);
    fail(signinOpen.error);

    const role = (roles.data?.role as "learner" | "facilitator" | undefined) ?? null;
    let learner: any = null;
    let facilitator: any = null;
    if (role === "learner") {
      const { data, error } = await sb
        .from("learning_learners")
        .select(
          "id, learner_code, display_name, status, date_of_birth, guardian_name, consent_recorded_at, learning_schools(name)",
        )
        .eq("auth_user_id", context.userId)
        .maybeSingle();
      fail(error);
      learner = data;
    }
    if (role === "facilitator") {
      const { data, error } = await sb
        .from("learning_facilitators")
        .select("id, display_name, active")
        .eq("user_id", context.userId)
        .maybeSingle();
      fail(error);
      facilitator = data;
    }
    return {
      isAdmin: Boolean(isAdmin.data),
      role,
      learner: learner
        ? {
            id: learner.id as string,
            learnerCode: learner.learner_code as string,
            displayName: learner.display_name as string,
            status: learner.status as string,
            dateOfBirth: (learner.date_of_birth as string | null) ?? null,
            guardianName: (learner.guardian_name as string | null) ?? null,
            consentRecorded: Boolean(learner.consent_recorded_at),
            schoolName: (learner.learning_schools?.name as string | undefined) ?? "",
          }
        : null,
      facilitator: facilitator
        ? {
            id: facilitator.id as string,
            displayName: facilitator.display_name as string,
            active: Boolean(facilitator.active),
          }
        : null,
      request: request.data
        ? {
            id: request.data.id as string,
            requestedRole: request.data.requested_role as "student" | "tutor" | "reviewer",
            status: request.data.status as "pending" | "approved" | "rejected",
            decisionReason: (request.data.decision_reason as string | null) ?? null,
            createdAt: request.data.created_at as string,
          }
        : null,
      signinOpen: Boolean(signinOpen.data),
    };
  });

const requestInput = z.object({
  requestedRole: z.enum(["student", "tutor", "reviewer"]),
  displayName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(30).optional().nullable(),
  dateOfBirth: dateString.optional().nullable().or(z.literal("")),
  schoolName: z.string().trim().max(160).optional().nullable(),
  guardianName: z.string().trim().max(120).optional().nullable(),
  guardianPhone: z.string().trim().max(30).optional().nullable(),
  guardianEmail: z.string().trim().email().max(254).optional().nullable().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().nullable(),
});

/** Students must give a guardian contact; staff requests need a phone number. */
export const submitAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => requestInput.parse(d))
  .handler(async ({ context, data }) => {
    if (data.requestedRole === "student") {
      if (!data.dateOfBirth) throw new Error("Enter your date of birth.");
      if (!data.guardianName || data.guardianName.length < 2)
        throw new Error("Enter a parent or guardian's name.");
      if (!data.guardianPhone || data.guardianPhone.length < 7)
        throw new Error("Enter a parent or guardian's phone number.");
    } else if (!data.phone || data.phone.length < 7) {
      throw new Error("Enter a phone number so we can reach you.");
    }
    const { error } = await hub(context.supabase)
      .from("learning_access_requests")
      .insert({
        user_id: context.userId,
        requested_role: data.requestedRole,
        display_name: data.displayName,
        email: data.email || null,
        phone: data.phone || null,
        date_of_birth: data.dateOfBirth || null,
        school_name: data.schoolName || null,
        guardian_name: data.guardianName || null,
        guardian_phone: data.guardianPhone || null,
        guardian_email: data.guardianEmail || null,
        bio: data.bio || null,
      });
    fail(error);
    return { ok: true };
  });

export const listAccessRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({ status: z.enum(["pending", "approved", "rejected"]).default("pending") })
      .parse(d ?? {}),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { data: rows, error } = await hub(context.supabase)
      .from("learning_access_requests")
      .select("*")
      .eq("status", data.status)
      .order("created_at", { ascending: true });
    fail(error);
    return (rows ?? []).map((r: any) => ({
      id: r.id as string,
      userId: r.user_id as string,
      requestedRole: r.requested_role as "student" | "tutor" | "reviewer",
      displayName: r.display_name as string,
      email: (r.email as string | null) ?? null,
      phone: (r.phone as string | null) ?? null,
      dateOfBirth: (r.date_of_birth as string | null) ?? null,
      schoolName: (r.school_name as string | null) ?? null,
      guardianName: (r.guardian_name as string | null) ?? null,
      guardianPhone: (r.guardian_phone as string | null) ?? null,
      guardianEmail: (r.guardian_email as string | null) ?? null,
      bio: (r.bio as string | null) ?? null,
      status: r.status as "pending" | "approved" | "rejected",
      decisionReason: (r.decision_reason as string | null) ?? null,
      createdAt: r.created_at as string,
    }));
  });

export const approveAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: uuid, schoolId: uuid.optional().nullable() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase).rpc("approve_learning_access_request", {
      _request_id: data.id,
      _school_id: data.schoolId ?? null,
    });
    fail(error);
    return { ok: true };
  });

export const rejectAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: uuid, reason: z.string().trim().min(3).max(1000) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase).rpc("reject_learning_access_request", {
      _request_id: data.id,
      _reason: data.reason,
    });
    fail(error);
    return { ok: true };
  });

export const setLearnerSignin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ enabled: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertLearningAdmin(context.supabase);
    const { error } = await hub(context.supabase)
      .from("learning_launch_settings")
      .update({ learner_signin_enabled: data.enabled, updated_by: context.userId })
      .eq("id", 1);
    fail(error);
    return { ok: true };
  });
