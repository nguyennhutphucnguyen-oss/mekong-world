import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { PI_SCOPES, PI_SDK_OPTIONS, PI_PAYMENTS_ENABLED, PI_IDENTITY_URL, validatedPiIdentity, piOriginAllowed, piLinkAllowed, assertPiPaymentDisabled, passkeyOrigin } from "@/lib/mekong/pi";
import { verifyPiIdentity } from "@/lib/mekong/pi-identity.server";
import { endAccountSession } from "@/lib/mekong/session-hygiene";
import { referencePi } from "@/lib/mekong/rewards";
const now = Date.parse("2026-11-30T07:00:00Z");
const identity = { uid: "api-verified-test-uid", username: "test-pioneer", credentials: { scopes: ["username"], valid_until: { timestamp: (now + 3600000) / 1000, iso8601: "2026-11-30T08:00:00Z" } } };
describe("Pi identity and Testnet boundaries", () => {
  it("allows only the specified Pi and Lovable preview frame ancestors", () => {
    const source = readFileSync("src/start.ts", "utf8");
    const policy = source.match(/headers\.set\("Content-Security-Policy", "([^"]+)"\)/)?.[1];
    expect(policy?.split(";")[0]).toBe("frame-ancestors 'self' https://*.pinet.com https://*.minepi.com https://lovable.dev https://*.lovable.dev https://*.lovable.app");
  });
  it("keeps SDK v2 sandbox selection runtime-only", () => expect(PI_SDK_OPTIONS).toEqual({ version: "2.0" }));
  it("requests the specified Pi identity and payment scopes without enabling payments", () => expect(PI_SCOPES).toEqual(["username", "payments"]));
  it("keeps every payment entry point disabled", () => { expect(PI_PAYMENTS_ENABLED).toBe(false); expect(() => assertPiPaymentDisabled()).toThrow("disabled"); });
  it("preserves 5000 Points = 1 Pi as a reference only", () => expect(referencePi(5000, 5000)).toBe(1));
  it("rejects expired Pi tokens", () => expect(() => validatedPiIdentity(identity, Date.parse("2026-11-30T09:00:00Z"))).toThrow());
  it("uses only the server-returned app-scoped ID and username", () => expect(validatedPiIdentity(identity, now)).toEqual({ uid: "api-verified-test-uid", username: "test-pioneer", expires_at: "2026-11-30T08:00:00.000Z" }));
  it("does not link one Pi identity to two accounts", () => expect(piLinkAllowed(null, "verified-pi-owner", true)).toBe(false));
  it("does not replace an existing Pi identity with a different ID", () => expect(piLinkAllowed("existing-pi-owner", "different-pi-owner", false)).toBe(false));
  it("permits re-verification of the same identity without creating another account", () => expect(piLinkAllowed("existing-pi-owner", "existing-pi-owner", false)).toBe(true));
  it("rejects client-only identities without server credential evidence", () => expect(() => validatedPiIdentity({ uid: "client-claim", username: "founder" }, now)).toThrow());
  it("rejects conflicting credential timestamps", () => expect(() => validatedPiIdentity({ ...identity, credentials: { ...identity.credentials, valid_until: { ...identity.credentials.valid_until, timestamp: 1 } } }, now)).toThrow());
  it("keeps an unconfigured or different origin disabled", () => { expect(piOriginAllowed(null, false, "https://example.com")).toBe(false); expect(piOriginAllowed("https://example.com", true, "https://attacker.example")).toBe(false); expect(piOriginAllowed("https://example.com", true, "https://example.com")).toBe(true); });
  it("rejects nonsecure device origins except local development", () => { expect(() => passkeyOrigin("http://example.com")).toThrow(); expect(passkeyOrigin("http://localhost:8080")).toEqual({ origin: "http://localhost:8080", rpID: "localhost" }); });
  it("makes the identity request to the fixed official endpoint and fails closed on redirects", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 302 }));
    await expect(verifyPiIdentity("test-invalid-token", request)).rejects.toThrow("verification failed");
    expect(request.mock.calls[0]?.[0]).toBe(PI_IDENTITY_URL);
    expect(request.mock.calls[0]?.[1]?.redirect).toBe("manual");
  });
  it("never accepts invalid official token responses", async () => { const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 401 })); await expect(verifyPiIdentity("test-invalid-token", request)).rejects.toThrow(); });
});
describe("Logout and session hygiene", () => {
  it("cancels requests and clears protected data before revoking global sessions and replacing navigation", async () => {
    const order: string[] = [];
    await endAccountSession({ cancelQueries: async () => { order.push("cancel"); }, clear: () => { order.push("clear"); }, signOut: async scope => { order.push(scope); return { error: null }; }, navigate: async () => { order.push("navigate-replace"); } });
    expect(order).toEqual(["cancel", "clear", "global", "navigate-replace"]);
  });
  it("does not report successful logout when the auth service refuses revocation", async () => {
    const navigate = vi.fn();
    await expect(endAccountSession({ cancelQueries: async () => {}, clear: () => {}, signOut: async () => ({ error: { message: "Revocation unavailable" } }), navigate })).rejects.toThrow("Revocation unavailable");
    expect(navigate).not.toHaveBeenCalled();
  });
});