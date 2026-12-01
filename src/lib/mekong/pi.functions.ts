import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireActiveAccount, requireFounder } from "./account-middleware";
import { piLinkAllowed, piSettingsSchema, piTokenSchema } from "./pi";
import { legacyPiLinkRequired } from "./pi-auth-policy";
import { developerLoginAllowed, tempOwnerGoogleAllowed } from "./developer-login";

export const getLegacyPiAccess = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [identity, link, profile, owner] = await Promise.all([
    supabaseAdmin.auth.admin.getUserById(context.userId),
    context.supabase.from("pi_identity_links").select("pi_username").eq("user_id", context.userId).maybeSingle(),
    context.supabase.from("profiles").select("account_type").eq("id", context.userId).single(),
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "owner" }),
  ]);
  if (identity.error || !identity.data.user || link.error || profile.error || owner.error) throw new Error("Account verification unavailable");
  const requestUrl = getRequestUrl().toString();
  const previewAccess = developerLoginAllowed({ enabled: process.env["DEV_LOGIN_ENABLED"], configured: !!process.env["DEV_LOGIN_CODE"], requestUrl, origin: new URL(requestUrl).origin, publicUrl: process.env["VITE_PUBLIC_SITE_URL"], piBrowser: /PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent") ?? "") }) || tempOwnerGoogleAllowed({ flag: process.env["TEMP_OWNER_GOOGLE_LOGIN"], requestUrl, publicUrl: process.env["VITE_PUBLIC_SITE_URL"], piBrowser: /PiBrowser|Pi Browser/i.test(getRequestHeader("user-agent") ?? "") });
  return { needsLink: legacyPiLinkRequired(identity.data.user.identities?.some(i => i.provider === "google") === true, !!link.data, owner.data === true, previewAccess), business: profile.data.account_type === "business" };
});

export const signInWithPi = createServerFn({ method: "POST" })
  .inputValidator(i => z.object({ access_token: piTokenSchema }).strict().parse(i))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Pi sign-in is unavailable. Please retry.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { publicDatabase } = await import("./public-db.server");
    const { createPiSignInSession } = await import("./pi-signin.server");
    return createPiSignInSession(data.access_token, supabaseAdmin, publicDatabase(url, key));
  });

export const reportIncompletePiPayment = createServerFn({ method: "POST" })
  .inputValidator(i => z.object({ identifier: z.string().min(1).max(200) }).strict().parse(i))
  .handler(({ data }) => {
    // A callback is not verified payment evidence. Never log credentials or the whole payment.
    console.info("Unverified incomplete Pi payment callback; settlement disabled", { identifier: data.identifier });
    return { payments_enabled: false };
  });

export const getPiSetup = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Pi setup unavailable.");
  const { publicDatabase } = await import("./public-db.server");
  const result = await publicDatabase(url, key).from("pi_development_settings").select("network,sdk_mode,enabled,registered_testnet,development_origin,payments_enabled").eq("id", true).single();
  if (result.error) throw new Error("Pi setup unavailable.");
  return result.data;
});
export const getMyPiSecurity = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [link, devices, events, founder] = await Promise.all([
    context.supabase.from("pi_identity_links").select("pi_username,verified_at").eq("user_id", context.userId).maybeSingle(),
    supabaseAdmin.from("device_verification_keys").select("credential_id,origin,created_at,last_verified_at,device_type,backed_up").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(20),
    context.supabase.from("pi_security_events").select("action,created_at").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(20),
    context.supabase.rpc("is_founder"),
  ]);
  if (link.error || devices.error || events.error || founder.error) throw new Error("Your security settings are unavailable.");
  return { link: link.data, devices: devices.data, events: events.data, founder: founder.data === true };
});
export const configurePiSetup = createServerFn({ method: "POST" }).middleware([requireFounder]).inputValidator(i => piSettingsSchema.parse(i)).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("configure_pi_development", { _origin: new URL(data.development_origin).origin, _enabled: data.enabled });
  if (result.error || !result.data) throw new Error("Pi setup could not be saved.");
  return true;
});
export const beginPiLink = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const origin = new URL(getRequestUrl()).origin;
  // The one-use challenge binds the authenticated session to this request origin.
  // Official /v2/me verification, not a legacy Development URL flag, proves Pi identity.
  const recent = await context.supabase.rpc("recent_account_login");
  if (recent.error || recent.data !== true) throw new Error("Fresh owner-verified account access is required before linking Pi. An old or refreshed session is not enough.");
  const { verifiedSessionBinding } = await import("./account-session-binding.server");
  const session = await verifiedSessionBinding(context.supabase);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const saved = await supabaseAdmin.from("account_verification_challenges").insert({ user_id: context.userId, session_id: session, kind: "pi_link", origin, challenge: crypto.randomUUID() }).select("id").single();
  if (saved.error) throw new Error("Pi verification could not start.");
  return { challenge_id: saved.data.id };
});
export const finishPiLink = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ challenge_id: z.uuid(), access_token: piTokenSchema, confirmed: z.literal(true) }).strict().parse(i)).handler(async ({ data, context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const origin = new URL(getRequestUrl()).origin;
  // Consumption below checks the same origin, user and fresh session atomically.
  const recent = await context.supabase.rpc("recent_account_login");
  if (recent.error || recent.data !== true) throw new Error("A fresh account sign-in is required before linking Pi.");
  const { verifiedSessionBinding } = await import("./account-session-binding.server");
  const session = await verifiedSessionBinding(context.supabase);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const consumed = await supabaseAdmin.rpc("consume_account_verification_challenge", { _id: data.challenge_id, _user: context.userId, _session: session, _kind: "pi_link", _origin: origin });
  if (consumed.error || !consumed.data[0]) throw new Error("Pi verification expired or was already used. Start again.");
  const { verifyPiIdentity } = await import("./pi-identity.server");
  const identity = await verifyPiIdentity(data.access_token);
  const [own, other] = await Promise.all([
    supabaseAdmin.from("pi_identity_links").select("pi_uid").eq("user_id", context.userId).maybeSingle(),
    supabaseAdmin.from("pi_identity_links").select("user_id").eq("pi_uid", identity.uid).neq("user_id", context.userId).maybeSingle(),
  ]);
  if (own.error || other.error || !piLinkAllowed(own.data?.pi_uid ?? null, identity.uid, !!other.data)) throw new Error("This Pi identity cannot replace or merge an existing account link.");
  // The RPC repeats these guards atomically under a row lock and unique index.
  const result = await supabaseAdmin.rpc("link_verified_pi_identity", { _user: context.userId, _uid: identity.uid, _username: identity.username });
  if (result.error || result.data !== true) throw new Error("This account or Pi identity already has a different link. No accounts were merged.");
  return { username: identity.username };
});
export const recordGlobalLogout = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.from("pi_security_events").insert({ user_id: context.userId, action: "logout_all" });
  if (r.error) throw new Error("Security event could not be recorded.");
  return true;
});