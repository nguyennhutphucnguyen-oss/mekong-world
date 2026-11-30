import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export async function safePublicPhoto<T extends { id: string }>(db: SupabaseClient<Database>, rows: T[]) {
  if (!rows.length) return [];
  const result = await db.rpc("public_eligible_beauty_ids", { _ids: rows.map(row => row.id) });
  if (result.error) throw new Error("Photo eligibility unavailable");
  const allowed = new Set(result.data.map(row => row.post_id));
  return rows.filter(row => allowed.has(row.id));
}