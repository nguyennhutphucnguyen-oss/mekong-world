import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
export async function constantTimeCodeMatches(candidate: string, expected: string) {
  const encode = new TextEncoder();
  const [a,b] = await Promise.all([crypto.subtle.digest("SHA-256", encode.encode(candidate)), crypto.subtle.digest("SHA-256", encode.encode(expected))]);
  const left = new Uint8Array(a), right = new Uint8Array(b);
  let different = 0;
  for (let i = 0; i < 32; i++) different |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return different === 0;
}
export async function issueDeveloperOwnerSession(admin: SupabaseClient<Database>, isolated: SupabaseClient<Database>) {
  const owners = await admin.from("user_roles").select("user_id").eq("role", "owner").limit(2);
  if (owners.error || owners.data?.length !== 1) throw new Error("Developer login unavailable");
  const owner = owners.data[0];
  if (!owner) throw new Error("Developer login unavailable");
  const [link, control, record] = await Promise.all([
    admin.from("pi_identity_links").select("pi_uid").eq("user_id", owner.user_id).maybeSingle(),
    admin.from("account_controls").select("suspended").eq("user_id", owner.user_id).maybeSingle(),
    admin.auth.admin.getUserById(owner.user_id),
  ]);
  if (link.error || !link.data?.pi_uid || control.error || control.data?.suspended || record.error || !record.data.user?.email) throw new Error("Developer login unavailable");
  const generated = await admin.auth.admin.generateLink({type:"magiclink",email:record.data.user.email});
  const hash = generated.data.properties?.hashed_token;
  if (generated.error || generated.data.user?.id !== owner.user_id || !hash) throw new Error("Developer login unavailable");
  const verified = await isolated.auth.verifyOtp({type:"magiclink",token_hash:hash});
  const session = verified.data.session;
  if (verified.error || !session || session.user.id !== owner.user_id) throw new Error("Developer login unavailable");
  return {user_id:owner.user_id,access_token:session.access_token,refresh_token:session.refresh_token};
}