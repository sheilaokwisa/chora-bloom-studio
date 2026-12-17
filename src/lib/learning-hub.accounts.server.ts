// Service-role account operations for the Learning Hub. Server-only.
// Never import this from *.functions.ts at module top level; the function files
// load it with a dynamic import inside handlers so the service key stays server-side.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { placeholderLearnerEmail } from "./learning-hub.rules";

type AuthUserLookup = { id: string; email?: string | null };

const PAGE_SIZE = 200;
const MAX_PAGES = 50;

export async function findAuthUserByEmail(email: string): Promise<string | null> {
  const wanted = email.trim().toLowerCase();
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw new Error(error.message);
    const users = (data?.users ?? []) as AuthUserLookup[];
    const match = users.find((u) => (u.email ?? "").toLowerCase() === wanted);
    if (match) return match.id;
    if (users.length < PAGE_SIZE) return null;
  }
  throw new Error("Could not search existing accounts. Please contact the platform administrator.");
}

/** Facilitators: reuse an existing account for the email, otherwise send an invitation. */
export async function ensureFacilitatorAuthUser(
  email: string,
  displayName: string,
): Promise<string> {
  const existing = await findAuthUserByEmail(email);
  if (existing) return existing;
  const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
    data: { display_name: displayName, learning_role: "facilitator" },
  });
  if (error || !data?.user) throw new Error(error?.message ?? "Could not invite facilitator");
  return data.user.id;
}

/**
 * Learners get an auth record so RLS can identify them. Sign-in stays disabled
 * by the launch controls, so the password is random and never shown.
 */
export async function createLearnerAuthUser(
  learnerCode: string,
  displayName: string,
): Promise<string> {
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: placeholderLearnerEmail(learnerCode),
    email_confirm: true,
    password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
    user_metadata: { display_name: displayName, learning_role: "learner" },
  });
  if (error || !data?.user) throw new Error(error?.message ?? "Could not create learner record");
  return data.user.id;
}

export async function deleteAuthUser(userId: string): Promise<void> {
  await supabaseAdmin.auth.admin.deleteUser(userId);
}
