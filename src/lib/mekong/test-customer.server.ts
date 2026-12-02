import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { TEST_SESSION_MINUTES } from "./test-customer";

/** Protected slot identities; never match arbitrary names/emails or write Pi links. */
export async function issueTestCustomerSession(admin: SupabaseClient<Database>, isolated: SupabaseClient<Database>, slot: number, origin: string) {
  const token = crypto.randomUUID(), now = new Date().toISOString();
  let row = await admin.from("preview_test_accounts").select("user_id").eq("slot", slot).single();
  if (row.error) throw new Error("Test customer unavailable");
  let id = row.data.user_id;
  if (!id) {
    const reservation = await admin.from("preview_test_accounts").update({ lease_token: token, lease_until: new Date(Date.now()+60000).toISOString() }).eq("slot",slot).is("user_id",null).or(`lease_until.is.null,lease_until.lt.${now}`).select("slot").maybeSingle();
    if (reservation.error || !reservation.data) throw new Error("Test customer is being prepared. Retry shortly.");
    const created = await admin.auth.admin.createUser({ email: `preview-test-${crypto.randomUUID()}@mekong.invalid`, email_confirm: true, user_metadata: { username: `Khách thử ${slot}` }, app_metadata: { preview_test: true } });
    if (created.error || !created.data.user) throw new Error("Test customer unavailable");
    id = created.data.user.id;
    const assigned = await admin.from("preview_test_accounts").update({ user_id:id, lease_token:null, lease_until:null }).eq("slot",slot).eq("lease_token",token).is("user_id",null).select("slot").single();
    if (assigned.error) { await admin.auth.admin.deleteUser(id); throw new Error("Test customer unavailable"); }
    const profile = await admin.from("profiles").update({ username:`Khách thử ${slot}`, handle:`test_customer_${slot}`, country:"VN", country_code:"VN", language:"vi", account_type:"personal", avatar_path:null, is_test:true }).eq("id",id);
    if (profile.error) throw new Error("Test customer profile unavailable");
  }
  const roles = await admin.from("user_roles").select("role").eq("user_id",id).limit(5);
  const control = await admin.from("account_controls").select("suspended").eq("user_id",id).maybeSingle();
  if (roles.error || roles.data.some(role=>role.role !== "user") || control.error || control.data?.suspended) throw new Error("Test customer unavailable");
  const record = await admin.auth.admin.getUserById(id), email = record.data.user?.email;
  if (record.error || !email) throw new Error("Test customer unavailable");
  const generated = await admin.auth.admin.generateLink({type:"magiclink",email}), hash=generated.data.properties?.hashed_token;
  if (generated.error || generated.data.user?.id!==id || !hash) throw new Error("Test customer unavailable");
  const verified = await isolated.auth.verifyOtp({type:"magiclink",token_hash:hash}), session=verified.data.session;
  if (verified.error || !session || session.user.id!==id) throw new Error("Test customer unavailable");
  const binding = await isolated.rpc("current_mekong_session_id");
  if (binding.error || !binding.data) throw new Error("Test session verification unavailable");
  const lease = await admin.from("preview_test_sessions").upsert({session_id:binding.data,user_id:id,origin,expires_at:new Date(Date.now()+TEST_SESSION_MINUTES*60000).toISOString()});
  if (lease.error) throw new Error("Test session unavailable");
  return {user_id:id,access_token:session.access_token,refresh_token:session.refresh_token};
}