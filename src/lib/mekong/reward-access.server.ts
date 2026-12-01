import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export async function requireRewardRecipient(db: SupabaseClient<Database>, userId?: string) {
  const result = userId
    ? await db.rpc("reward_recipient_eligible", { _user: userId })
    : await db.rpc("my_reward_eligibility");
  if (result.error || result.data !== true) throw new Error("This account cannot receive rewards: link a verified Pi account (Founder accounts never earn); normal interactions remain available.");
}