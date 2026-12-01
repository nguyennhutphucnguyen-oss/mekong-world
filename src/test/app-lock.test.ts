import { describe, it, expect, vi } from "vitest";
import { pinProblem, afterFailure, lockState, needsVerification, isFresh } from "@/lib/mekong/app-lock";
import { hashPin, verifyPinHash } from "@/lib/mekong/app-lock.server";
import { readFileSync } from "node:fs";
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => undefined }));
const on = { enabled: true, require_payments: true, require_delete: true, require_business: true, require_admin: false };
describe("app lock", () => {
  it("rejects trivial PINs", () => { for (const p of ["0000", "1234", "123456", "111111", "4321", "9876"]) expect(pinProblem(p)).toBe("trivial"); expect(pinProblem("12345")).toBe("length"); expect(pinProblem("2580")).toBeNull(); });
  it("locks for 5 minutes after 5 wrong attempts", () => { const now = 1e12, r = afterFailure(4, now); expect(r.locked_until).toBe(new Date(now + 300_000).toISOString()); expect(lockState(r, now)).toBe("locked"); expect(afterFailure(3, now).locked_until).toBeNull(); });
  it("requires Pi re-authentication after 10 wrong attempts", () => { const r = afterFailure(9); expect(r.needs_pi_reauth).toBe(true); expect(lockState(r)).toBe("pi_reauth"); });
  it("sensitive actions need fresh (<5 min) verification", () => { const now = Date.now(); expect(needsVerification(on, "payments", false)).toBe(true); expect(needsVerification({ ...on, enabled: false }, "payments", false)).toBe(false); expect(needsVerification(on, "admin", true)).toBe(true); expect(isFresh(new Date(now - 6 * 60_000).toISOString(), now)).toBe(false); expect(isFresh(new Date(now - 60_000).toISOString(), now)).toBe(true); expect(isFresh(null)).toBe(false); });
  it("hashes PINs with a salt and verifies", async () => { const a = await hashPin("2580"), b = await hashPin("2580"); expect(a).not.toBe(b); expect(a).not.toContain("2580"); expect(await verifyPinHash("2580", a)).toBe(true); expect(await verifyPinHash("2581", a)).toBe(false); });
  it("never returns the PIN hash to the client and gates sensitive server functions", () => {
    const fns = readFileSync("src/lib/mekong/app-lock.functions.ts", "utf8"), dto = fns.slice(fns.indexOf("export const getAppLock"), fns.indexOf("const settingsInput"));
    expect(dto).not.toMatch(/pin_hash:/); expect(dto).not.toMatch(/\.\.\.s\b/);
    for (const [f, k] of [["pi-payments", "payments"], ["data", "delete"], ["business-wizard", "business"], ["business-hub", "admin"]]) expect(readFileSync(`src/lib/mekong/${f}.functions.ts`, "utf8")).toContain(`requireAppLockVerification(context, "${k}")`);
  });
});
