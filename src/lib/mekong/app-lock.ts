/** Client-safe app-lock rules (second factor on top of Pi sign-in; never a login). */
export const AUTO_LOCK_MINUTES = [0, 1, 5, 15] as const;
export const FRESH_MS = 5 * 60_000;
export type SensitiveKind = "payments" | "delete" | "business" | "admin";
/** Rejects wrong lengths, repeated digits and simple ascending/descending runs (0000, 1234, 123456, 9876). */
export function pinProblem(pin: string): "length" | "trivial" | null {
  if (!/^\d{4}$|^\d{6}$/.test(pin)) return "length";
  if (/^(\d)\1+$/.test(pin)) return "trivial";
  const d = [...pin].map(Number), up = d.every((v, i) => i === 0 || v === (d[i - 1]! + 1) % 10), down = d.every((v, i) => i === 0 || v === (d[i - 1]! + 9) % 10);
  if (up || down) return "trivial";
  if (["1212", "6969", "1122", "121212", "112233", "123123", "696969"].includes(pin)) return "trivial";
  return null;
}
/** Failure policy: 5 wrong → locked 5 minutes; 10 wrong → Pi re-authentication required. */
export function afterFailure(failedCount: number, now = Date.now()) {
  const n = failedCount + 1;
  return { failed_count: n, locked_until: n >= 5 && n < 10 ? new Date(now + 5 * 60_000).toISOString() : null, needs_pi_reauth: n >= 10 };
}
export function lockState(s: { locked_until: string | null; needs_pi_reauth: boolean }, now = Date.now()) {
  if (s.needs_pi_reauth) return "pi_reauth" as const;
  if (s.locked_until && Date.parse(s.locked_until) > now) return "locked" as const;
  return "ok" as const;
}
type Settings = { enabled: boolean; require_payments: boolean; require_delete: boolean; require_business: boolean; require_admin: boolean };
/** Whether a sensitive action needs fresh verification; the app owner's admin actions always do while app lock is on. */
export function needsVerification(s: Settings | null, kind: SensitiveKind, owner: boolean) {
  if (!s?.enabled) return false;
  return kind === "payments" ? s.require_payments : kind === "delete" ? s.require_delete : kind === "business" ? s.require_business : owner || s.require_admin;
}
export const isFresh = (verifiedAt: string | null | undefined, now = Date.now()) => !!verifiedAt && now - Date.parse(verifiedAt) < FRESH_MS && Date.parse(verifiedAt) <= now + 5000;
export const APP_LOCK_REQUIRED = "APP_LOCK_REQUIRED";
