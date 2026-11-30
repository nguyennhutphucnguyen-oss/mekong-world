import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { getRequestUrl } from "@tanstack/react-start/server";
import { generateRegistrationOptions, generateAuthenticationOptions, verifyRegistrationResponse, verifyAuthenticationResponse } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import type { RegistrationResponseJSON, AuthenticationResponseJSON } from "@simplewebauthn/server";
import { passkeyOrigin } from "./pi";

type Context = { supabase: SupabaseClient<Database>; userId: string };
async function sessionFor(context: Context) {
  const result = await context.supabase.rpc("current_mekong_session_id");
  if (result.error || !result.data) throw new Error("A current signed-in account session is required.");
  return result.data;
}
export async function startDeviceChallenge(context: Context, kind: "device_register" | "device_verify") {
  const scope = passkeyOrigin(new URL(getRequestUrl()).origin);
  const session = await sessionFor(context);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const keys = await supabaseAdmin.from("device_verification_keys").select("credential_id").eq("user_id", context.userId).eq("origin", scope.origin).limit(20);
  if (keys.error) throw new Error("Your devices could not be loaded.");
  if (kind === "device_register" && keys.data.length >= 20) throw new Error("Remove a device before adding another.");
  if (kind === "device_verify" && !keys.data.length) throw new Error("Add a device for this origin first, or use official Pi verification.");
  const ids = keys.data.map(k => ({ id: k.credential_id }));
  const options = kind === "device_register"
    ? await generateRegistrationOptions({ rpName: "MEKONG WORLD", rpID: scope.rpID, userName: context.userId, userID: new TextEncoder().encode(context.userId), excludeCredentials: ids, attestationType: "none", supportedAlgorithmIDs: [-7, -257], authenticatorSelection: { residentKey: "preferred", userVerification: "required" } })
    : await generateAuthenticationOptions({ rpID: scope.rpID, allowCredentials: ids, userVerification: "required" });
  const saved = await supabaseAdmin.from("account_verification_challenges").insert({ user_id: context.userId, session_id: session, kind, origin: scope.origin, challenge: options.challenge }).select("id").single();
  if (saved.error) throw new Error("Device verification could not start.");
  return { challenge_id: saved.data.id, options };
}
async function consume(context: Context, id: string, kind: "device_register" | "device_verify") {
  const scope = passkeyOrigin(new URL(getRequestUrl()).origin);
  const session = await sessionFor(context);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.rpc("consume_account_verification_challenge", { _id: id, _user: context.userId, _session: session, _kind: kind, _origin: scope.origin });
  const row = r.data?.[0];
  if (r.error || !row) throw new Error("Device verification expired or was already used. Start again.");
  return { ...scope, challenge: row.challenge, supabaseAdmin };
}
export async function registerDevice(context: Context, id: string, response: RegistrationResponseJSON) {
  const c = await consume(context, id, "device_register");
  const verified = await verifyRegistrationResponse({ response, expectedChallenge: c.challenge, expectedOrigin: c.origin, expectedRPID: c.rpID, requireUserVerification: true, supportedAlgorithmIDs: [-7, -257] });
  if (!verified.verified) throw new Error("Device verification failed. Use official Pi authentication instead.");
  const { credential, credentialDeviceType, credentialBackedUp } = verified.registrationInfo;
  const r = await c.supabaseAdmin.rpc("finalize_device_verification", { _user: context.userId, _action: "register", _previous_counter: 0, _key: { credential_id: credential.id, public_key: isoBase64URL.fromBuffer(credential.publicKey), counter: credential.counter, origin: c.origin, transports: credential.transports ?? [], device_type: credentialDeviceType, backed_up: credentialBackedUp } });
  if (r.error || !r.data) throw new Error("The device was not added. Try official Pi verification.");
  return true;
}
export async function verifyDevice(context: Context, id: string, response: AuthenticationResponseJSON) {
  const c = await consume(context, id, "device_verify");
  const key = await c.supabaseAdmin.from("device_verification_keys").select("credential_id,public_key,counter").eq("credential_id", response.id).eq("user_id", context.userId).eq("origin", c.origin).single();
  if (key.error) throw new Error("That device does not belong to this account and origin.");
  const verified = await verifyAuthenticationResponse({ response, expectedChallenge: c.challenge, expectedOrigin: c.origin, expectedRPID: c.rpID, requireUserVerification: true, credential: { id: key.data.credential_id, publicKey: isoBase64URL.toBuffer(key.data.public_key), counter: key.data.counter } });
  if (!verified.verified) throw new Error("Device verification failed. Use official Pi authentication instead.");
  const result = await c.supabaseAdmin.rpc("finalize_device_verification", { _user: context.userId, _action: "verify", _previous_counter: key.data.counter, _key: { credential_id: key.data.credential_id, counter: verified.authenticationInfo.newCounter, origin: c.origin } });
  if (result.error || !result.data) throw new Error("Device verification changed or was revoked. Start again.");
  return true;
}