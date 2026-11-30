import { getRequestHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Called only after requireActiveAccount validated the bearer with the auth service.
// Some valid preview sessions have no native session_id; bind those challenges to
// the exact verified bearer fingerprint, never to a client-selected account ID.
export async function verifiedSessionBinding(db: SupabaseClient<Database>) {
  const session = await db.rpc("current_mekong_session_id");
  if (session.error) throw new Error("Account session verification unavailable.");
  if (session.data) return session.data;
  const header = getRequestHeader("authorization");
  if (!header?.startsWith("Bearer ")) throw new Error("A verified account session is required.");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(header)));
  const hex = Array.from(digest.slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}