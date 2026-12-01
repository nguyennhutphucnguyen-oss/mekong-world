import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { APP_LOCK_REQUIRED, isFresh, needsVerification, type SensitiveKind } from "./app-lock";
const ITER = 210_000;
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function derive(pin: string, salt: Uint8Array, iter: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter }, key, 256));
}
/** Salted PBKDF2-SHA256 (210k iterations, per-user random salt); stored as pbkdf2$iter$salt$hash. */
export async function hashPin(pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await derive(pin, salt, ITER))}`;
}
export async function verifyPinHash(pin: string, stored: string) {
  const [alg, iter, salt, hash] = stored.split("$");
  if (alg !== "pbkdf2" || !iter || !salt || !hash) return false;
  const got = await derive(pin, unb64(salt), Number(iter)), want = unb64(hash);
  if (got.length !== want.length) return false;
  let diff = 0; for (let i = 0; i < got.length; i++) diff |= got[i]! ^ want[i]!;
  return diff === 0;
}
async function admin() { return (await import("@/integrations/supabase/client.server")).supabaseAdmin; }
export async function sessionId(db: SupabaseClient<Database>) { const { verifiedSessionBinding } = await import("./account-session-binding.server"); return verifiedSessionBinding(db); }
export async function audit(userId: string, kind: string, success: boolean) { const a = await admin(); await a.from("app_lock_events").insert({ user_id: userId, kind, success }); }
export async function markUnlocked(userId: string, session: string, autoMinutes: number) {
  const a = await admin(), now = Date.now();
  await a.from("app_lock_unlocks").upsert({ user_id: userId, session_id: session, verified_at: new Date(now).toISOString(), expires_at: new Date(now + Math.max(autoMinutes, 1) * 60_000 + 60_000).toISOString() }, { onConflict: "user_id,session_id" });
}
/** Server-side gate for sensitive actions: throws APP_LOCK_REQUIRED unless this session verified within 5 minutes. */
export async function requireAppLockVerification(context: { supabase: SupabaseClient<Database>; userId: string }, kind: SensitiveKind) {
  const a = await admin();
  const s = (await a.from("app_lock_settings").select("enabled,require_payments,require_delete,require_business,require_admin").eq("user_id", context.userId).maybeSingle()).data;
  const owner = kind === "admin" && (await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "owner" })).data === true;
  if (!needsVerification(s, kind, owner)) return;
  const session = await sessionId(context.supabase);
  const u = (await a.from("app_lock_unlocks").select("verified_at").eq("user_id", context.userId).eq("session_id", session).maybeSingle()).data;
  if (!isFresh(u?.verified_at)) throw new Error(APP_LOCK_REQUIRED);
}
