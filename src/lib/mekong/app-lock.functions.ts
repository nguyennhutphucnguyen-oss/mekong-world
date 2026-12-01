import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { requireActiveAccount, requireFreshAccount } from "./account-middleware";
import { AUTO_LOCK_MINUTES, afterFailure, isFresh, lockState, pinProblem } from "./app-lock";

async function admin() { return (await import("@/integrations/supabase/client.server")).supabaseAdmin; }
async function load(userId: string) {
  const a = await admin(); return (await a.from("app_lock_settings").select("*").eq("user_id", userId).maybeSingle()).data;
}
/** Settings DTO: never includes the PIN hash. */
export const getAppLock = createServerFn({ method: "GET" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const { sessionId } = await import("./app-lock.server");
  const [s, session] = await Promise.all([load(context.userId), sessionId(context.supabase)]);
  const a = await admin();
  const u = (await a.from("app_lock_unlocks").select("verified_at,expires_at").eq("user_id", context.userId).eq("session_id", session).maybeSingle()).data;
  const unlocked = !!u && Date.parse(u.expires_at) > Date.now();
  return { enabled: s?.enabled ?? false, method: (s?.method ?? "pin") as "pin" | "biometric", auto_lock_minutes: s?.auto_lock_minutes ?? 1,
    require_payments: s?.require_payments ?? true, require_delete: s?.require_delete ?? true, require_business: s?.require_business ?? true, require_admin: s?.require_admin ?? true,
    has_pin: !!s?.pin_hash, pin_length: s?.pin_length ?? null, state: s ? lockState(s) : "ok" as const, locked_until: s?.locked_until ?? null,
    unlocked, fresh: isFresh(u?.verified_at) };
});
const settingsInput = z.object({ enabled: z.boolean(), method: z.enum(["pin", "biometric"]), auto_lock_minutes: z.number().refine(v => AUTO_LOCK_MINUTES.some(m => m === v)), require_payments: z.boolean(), require_delete: z.boolean(), require_business: z.boolean(), require_admin: z.boolean() });
/** Changing or turning off app lock needs a fresh verification once it is on; turning it on needs a PIN first. */
export const saveAppLock = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => settingsInput.parse(i)).handler(async ({ data, context }) => {
  const s = await load(context.userId), { sessionId, audit } = await import("./app-lock.server");
  if (s?.enabled) {
    const a = await admin(), u = (await a.from("app_lock_unlocks").select("verified_at").eq("user_id", context.userId).eq("session_id", await sessionId(context.supabase)).maybeSingle()).data;
    if (!isFresh(u?.verified_at)) throw new Error("APP_LOCK_REQUIRED");
  }
  if (data.enabled && !s?.pin_hash) throw new Error("Set a PIN first (also the backup for fingerprint/Face ID)");
  const owner = (await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "owner" })).data === true;
  const a = await admin();
  const r = await a.from("app_lock_settings").upsert({ user_id: context.userId, ...data, require_admin: owner ? true : data.require_admin, updated_at: new Date().toISOString() });
  if (r.error) throw new Error("App lock could not be saved");
  await audit(context.userId, data.enabled ? (s?.enabled ? "settings_changed" : "enabled") : "disabled", true);
  return true;
});
/** Sets or changes the PIN. Changing an existing PIN needs a fresh verification. */
export const setAppLockPin = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ pin: z.string().max(6) }).parse(i)).handler(async ({ data, context }) => {
  const problem = pinProblem(data.pin); if (problem) throw new Error(problem === "length" ? "PIN must be 4 or 6 digits" : "Choose a less predictable PIN");
  const s = await load(context.userId), { hashPin, sessionId, audit, markUnlocked } = await import("./app-lock.server");
  const a = await admin(), session = await sessionId(context.supabase);
  if (s?.pin_hash) { const u = (await a.from("app_lock_unlocks").select("verified_at").eq("user_id", context.userId).eq("session_id", session).maybeSingle()).data; if (!isFresh(u?.verified_at)) throw new Error("APP_LOCK_REQUIRED"); }
  const r = await a.from("app_lock_settings").upsert({ user_id: context.userId, pin_hash: await hashPin(data.pin), pin_length: data.pin.length, failed_count: 0, locked_until: null, needs_pi_reauth: false, updated_at: new Date().toISOString() });
  if (r.error) throw new Error("PIN could not be saved");
  await markUnlocked(context.userId, session, s?.auto_lock_minutes ?? 1); await audit(context.userId, s?.pin_hash ? "pin_changed" : "pin_set", true);
  return true;
});
/** Verifies the PIN on the server; 5 wrong → 5-minute lock, 10 wrong → Pi re-authentication. */
export const unlockWithPin = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ pin: z.string().regex(/^\d{4,6}$/) }).parse(i)).handler(async ({ data, context }) => {
  setResponseHeader("Cache-Control", "no-store");
  const s = await load(context.userId); if (!s?.pin_hash) throw new Error("No PIN set");
  const { verifyPinHash, sessionId, audit, markUnlocked } = await import("./app-lock.server"), a = await admin();
  const state = lockState(s); if (state !== "ok") { await audit(context.userId, "pin_blocked", false); return { ok: false, state, locked_until: s.locked_until }; }
  if (await verifyPinHash(data.pin, s.pin_hash)) {
    await a.from("app_lock_settings").update({ failed_count: 0, locked_until: null }).eq("user_id", context.userId);
    await markUnlocked(context.userId, await sessionId(context.supabase), s.auto_lock_minutes); await audit(context.userId, "pin_unlock", true);
    return { ok: true, state: "ok" as const, locked_until: null };
  }
  const next = afterFailure(s.failed_count);
  await a.from("app_lock_settings").update(next).eq("user_id", context.userId); await audit(context.userId, "pin_unlock", false);
  return { ok: false, state: lockState(next), locked_until: next.locked_until, remaining: Math.max(0, (next.failed_count < 5 ? 5 : 10) - next.failed_count) };
});
const authentication = z.custom<AuthenticationResponseJSON>(v => !!v && typeof v === "object" && "id" in v && "response" in v);
/** Fingerprint/Face ID unlock reuses the existing passkey verification (userVerification=required). */
export const unlockWithDevice = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).inputValidator(i => z.object({ challenge_id: z.uuid(), response: authentication }).parse(i)).handler(async ({ data, context }) => {
  const { verifyDevice } = await import("./device-security.server"), { sessionId, audit, markUnlocked } = await import("./app-lock.server");
  const s = await load(context.userId);
  if (s && lockState(s) === "pi_reauth") throw new Error("Sign in again with Pi");
  try { await verifyDevice(context, data.challenge_id, data.response); } catch (e) { await audit(context.userId, "biometric_unlock", false); throw e; }
  await markUnlocked(context.userId, await sessionId(context.supabase), s?.auto_lock_minutes ?? 1); await audit(context.userId, "biometric_unlock", true);
  return true;
});
/** "Quên mã PIN?" — after a fresh Pi sign-in the PIN is cleared so a new one can be set. */
export const resetAppLockAfterPi = createServerFn({ method: "POST" }).middleware([requireFreshAccount]).handler(async ({ context }) => {
  const { sessionId, audit, markUnlocked } = await import("./app-lock.server"), a = await admin();
  await a.from("app_lock_settings").update({ pin_hash: null, pin_length: null, failed_count: 0, locked_until: null, needs_pi_reauth: false, enabled: false }).eq("user_id", context.userId);
  await markUnlocked(context.userId, await sessionId(context.supabase), 1); await audit(context.userId, "pi_reset", true);
  return true;
});
/** Ends this session's unlock (auto-lock or sign-out). */
export const lockAppNow = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const { sessionId } = await import("./app-lock.server"), a = await admin();
  await a.from("app_lock_unlocks").delete().eq("user_id", context.userId).eq("session_id", await sessionId(context.supabase));
  return true;
});
/** Extends the unlock while the app is in use (never revives an expired one). */
export const touchAppUnlock = createServerFn({ method: "POST" }).middleware([requireActiveAccount]).handler(async ({ context }) => {
  const { sessionId } = await import("./app-lock.server"), a = await admin(), s = await load(context.userId);
  const now = new Date();
  await a.from("app_lock_unlocks").update({ expires_at: new Date(now.getTime() + Math.max(s?.auto_lock_minutes ?? 1, 1) * 60_000 + 60_000).toISOString() }).eq("user_id", context.userId).eq("session_id", await sessionId(context.supabase)).gt("expires_at", now.toISOString());
  return true;
});
