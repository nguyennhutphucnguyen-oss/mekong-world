import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { verifyPiIdentity } from "./pi-identity.server";

/** Only called after official token verification; never resolves identities from browser names. */
export async function createPiSignInSession(
  token: string,
  admin: SupabaseClient<Database>,
  sessionClient: SupabaseClient<Database>,
  request: typeof fetch = fetch,
) {
  const identity = await verifyPiIdentity(token, request);
  const linked = await admin.from("pi_identity_links").select("user_id").eq("pi_uid", identity.uid).maybeSingle();
  if (linked.error) throw new Error("Pi account lookup is unavailable. Please retry.");
  let userId = linked.data?.user_id;
  let email: string;
  if (userId) {
    const existing = await admin.auth.admin.getUserById(userId);
    if (existing.error || !existing.data.user?.email) throw new Error("Linked account is unavailable.");
    email = existing.data.user.email;
  } else {
    // Lossless, email-safe identity; do not normalize two different Pi UIDs into one address.
    if (!/^[a-zA-Z0-9_-]{1,160}$/.test(identity.uid)) throw new Error("Unsupported Pi identity format.");
    email = `pi_${identity.uid}@users.mekong.world`;
    const created = await admin.auth.admin.createUser({
      email, email_confirm: true,
      user_metadata: { pi_username: identity.username, display_name: identity.username, username: identity.username.slice(0, 60) },
      app_metadata: { mekong_pi_uid: identity.uid },
    });
    userId = created.data.user?.id;
    if (created.error || !userId) {
      if (!created.error || !/already|exists|registered/i.test(created.error.message))
        throw new Error("Pi account creation could not complete. Please retry.");
      // Recover concurrent creation / a prior interrupted signup only with server-owned provenance.
      // generateLink sends no email. Never redeem a link for a preclaimed synthetic address.
      const recovery = await admin.auth.admin.generateLink({ type: "magiclink", email });
      const recovered = recovery.data.user;
      if (recovery.error || !recovered || recovered.app_metadata["mekong_pi_uid"] !== identity.uid)
        throw new Error("Pi account creation could not complete. Please retry.");
      userId = recovered.id;
    }
    const profile = await admin.from("profiles").upsert({ id: userId, username: identity.username.slice(0, 60) }, { onConflict: "id", ignoreDuplicates: true });
    if (profile.error) throw new Error("Pi profile could not be prepared. Please retry.");
  }
  const controls = await admin.from("account_controls").select("suspended").eq("user_id", userId).maybeSingle();
  if (controls.error || controls.data?.suspended) throw new Error("Account unavailable or suspended. Contact the founder.");
  // Existing service-only RPC repeats suspension, row-lock and unique-identity checks atomically.
  const link = await admin.rpc("link_verified_pi_identity", { _user: userId, _uid: identity.uid, _username: identity.username });
  if (link.error || link.data !== true) throw new Error("Pi identity could not be linked. No accounts were merged.");
  const generated = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const hashedToken = generated.data.properties?.hashed_token;
  if (generated.error || !hashedToken || generated.data.user?.id !== userId) throw new Error("Pi sign-in session could not be created.");
  const verified = await sessionClient.auth.verifyOtp({ type: "magiclink", token_hash: hashedToken });
  const session = verified.data.session;
  if (verified.error || !session || session.user.id !== userId) throw new Error("Pi sign-in session could not be verified.");
  return { access_token: session.access_token, refresh_token: session.refresh_token, username: identity.username };
}