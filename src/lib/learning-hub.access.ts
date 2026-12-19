/* eslint-disable @typescript-eslint/no-explicit-any -- Learning Hub tables are not in the generated Supabase types yet; joined rows are normalised in each handler. */
// Shared access helpers for Learning Hub server functions.
// Every administrator handler calls assertLearningAdmin first. RLS and triggers
// remain the enforcement layer; this gives a clear error before any write.
import type { SupabaseClient } from "@supabase/supabase-js";

// Generated types do not yet cover every Learning Hub table or RPC.
export type HubClient = SupabaseClient<any>;

export function hub(supabase: unknown): HubClient {
  return supabase as HubClient;
}

export async function assertLearningAdmin(supabase: unknown): Promise<void> {
  const { data, error } = await hub(supabase).rpc("learning_is_admin");
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: Learning Hub administrator access required");
}

export function fail(error: { message: string } | null | undefined): void {
  if (error) throw new Error(error.message);
}

/** Throws on a Supabase error and narrows a single-row result to non-null. */
// Typed loosely: the generated Supabase types are not used by these functions.
export function unwrap(res: { data: any; error: { message: string } | null }): any {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null || res.data === undefined)
    throw new Error("Expected a record but none was returned");
  return res.data;
}
