import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { RegistrationResponseJSON, AuthenticationResponseJSON } from "@simplewebauthn/server";
import { requireActiveAccount, requireFreshAccount } from "./account-middleware";

const base = z.object({ id: z.string().min(1).max(2048), rawId: z.string().min(1).max(2048), type: z.literal("public-key"), response: z.object({ clientDataJSON: z.string().min(1).max(16384) }) });
const registration = z.custom<RegistrationResponseJSON>(value => base.extend({ response: z.object({ clientDataJSON: z.string().min(1).max(16384), attestationObject: z.string().min(1).max(65536) }) }).safeParse(value).success);
const authentication = z.custom<AuthenticationResponseJSON>(value => base.extend({ response: z.object({ clientDataJSON: z.string().min(1).max(16384), authenticatorData: z.string().min(1).max(16384), signature: z.string().min(1).max(16384) }) }).safeParse(value).success);
export const beginDeviceRegistration = createServerFn({ method: "POST" }).middleware([requireFreshAccount]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const { startDeviceChallenge } = await import("./device-security.server");
  const r = await startDeviceChallenge(context, "device_register");
  // Return a creation-only DTO; helpers generate the type for each operation.
  if (!("user" in r.options)) throw new Error("Device registration unavailable.");
  return { challenge_id: r.challenge_id, options: {
    challenge: r.options.challenge, rp: r.options.rp, user: r.options.user,
    pubKeyCredParams: r.options.pubKeyCredParams, timeout: 60000,
    attestation: "none" as const,
    excludeCredentials: (r.options.excludeCredentials ?? []).map(c => ({ id: c.id, type: "public-key" as const })),
    authenticatorSelection: { residentKey: "preferred" as const, userVerification: "required" as const },
  } };
});
export const finishDeviceRegistration = createServerFn({ method: "POST" }).middleware([requireFreshAccount]).inputValidator(i => z.object({ challenge_id: z.uuid(), response: registration }).parse(i)).handler(async ({ data, context }) => {
  const { registerDevice } = await import("./device-security.server");
  return registerDevice(context, data.challenge_id, data.response);
});
export const beginDeviceVerification = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const { startDeviceChallenge } = await import("./device-security.server");
  const r = await startDeviceChallenge(context, "device_verify");
  if ("user" in r.options) throw new Error("Device verification unavailable.");
  return { challenge_id: r.challenge_id, options: {
    challenge: r.options.challenge,
    ...(r.options.rpId ? { rpId: r.options.rpId } : {}),
    timeout: 60000, userVerification: "required" as const,
    allowCredentials: (r.options.allowCredentials ?? []).map(c => ({ id: c.id, type: "public-key" as const })),
  } };
});
export const finishDeviceVerification = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ challenge_id: z.uuid(), response: authentication }).parse(i)).handler(async ({ data, context }) => {
  const { verifyDevice } = await import("./device-security.server");
  return verifyDevice(context, data.challenge_id, data.response);
});
export const removeMyDevice = createServerFn({ method: "POST" }).middleware([requireFreshAccount]).inputValidator(i => z.string().min(1).max(2048).parse(i)).handler(async ({ data, context }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const r = await supabaseAdmin.rpc("finalize_device_verification", { _user: context.userId, _action: "remove", _previous_counter: 0, _key: { credential_id: data } });
  if (r.error || !r.data) throw new Error("Your device could not be removed.");
  return true;
});