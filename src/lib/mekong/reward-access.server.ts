import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export async function requireRewardRecipient(db: SupabaseClient<Database>, userId?: string) {
  const result = userId
    ? await db.rpc("reward_recipient_eligible", { _user: userId })
    : await db.rpc("my_reward_eligibility");
  if (result.error || result.data !== true) throw new Error("Business and Founder accounts cannot receive rewards; normal interactions remain available.");
}