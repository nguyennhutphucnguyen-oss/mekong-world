import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { createPiSignInSession } from "@/lib/mekong/pi-signin.server";
import { piSandboxMode } from "@/lib/mekong/pi-sdk";

function fixture({ existing = false, invalid = false, suspended = false, collision = false, recovering = false } = {}) {
  const user = { id: "pi-user-id", email: existing ? "original-member@example.test" : "pi_official-uid@users.mekong.world", app_metadata: collision ? {} : { mekong_pi_uid: "official-uid" } };
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const from = vi.fn((table: string) => ({
    select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue({
      error: null, data: table === "pi_identity_links" ? existing ? { user_id: user.id } : null : { suspended },
    }) }) }), upsert,
  }));
  const createUser = vi.fn().mockResolvedValue({ data: { user: recovering || collision ? null : user }, error: recovering || collision ? { message: "Already exists" } : null });
  const getUserById = vi.fn().mockResolvedValue({ data: { user }, error: null });
  const generateLink = vi.fn().mockResolvedValue({ data: { user, properties: { hashed_token: "server-only-link-hash" } }, error: null });
  const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
  const verifyOtp = vi.fn().mockResolvedValue({ data: { session: { user, access_token: "test-session-access", refresh_token: "test-session-refresh" } }, error: null });
  const admin = { from, rpc, auth: { admin: { createUser, getUserById, generateLink } } } as unknown as SupabaseClient<Database>;
  const sessionClient = { auth: { verifyOtp } } as unknown as SupabaseClient<Database>;
  const until = Date.now() + 3600000;
  const request = vi.fn<typeof fetch>().mockImplementation(async () => invalid ? new Response(null, { status: 401 }) : Response.json({
    uid: "official-uid", username: "OfficialPioneer", credentials: { scopes: ["username", "payments"], valid_until: { timestamp: until / 1000, iso8601: new Date(until).toISOString() } },
  }));
  return { admin, sessionClient, request, from, rpc, createUser, getUserById, generateLink, verifyOtp, upsert, user };
}
describe("Pi-only sign-in: official identity to real session", () => {
  it("creates a new member from the official UID and username with no personal email", async () => {
    const f = fixture();
    expect(await createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request)).toEqual({ access_token: "test-session-access", refresh_token: "test-session-refresh", username: "OfficialPioneer" });
    expect(f.request).toHaveBeenCalledWith("https://api.minepi.com/v2/me", expect.objectContaining({ headers: { Authorization: "Bearer pi-test-token", Accept: "application/json" } }));
    expect(f.createUser).toHaveBeenCalledWith({ email: "pi_official-uid@users.mekong.world", email_confirm: true, user_metadata: { pi_username: "OfficialPioneer", display_name: "OfficialPioneer", username: "OfficialPioneer" }, app_metadata: { mekong_pi_uid: "official-uid" } });
    expect(f.upsert).toHaveBeenCalledWith({ id: "pi-user-id", username: "OfficialPioneer" }, { onConflict: "id", ignoreDuplicates: true });
    expect(f.rpc).toHaveBeenCalledWith("link_verified_pi_identity", { _user: "pi-user-id", _uid: "official-uid", _username: "OfficialPioneer" });
    expect(f.verifyOtp).toHaveBeenCalledWith({ type: "magiclink", token_hash: "server-only-link-hash" });
    expect(f.from.mock.calls.map(c => c[0])).not.toContain("pi_development_settings");
  });
  it("signs into the existing linked account without replacing its profile or creating a second user", async () => {
    const f = fixture({ existing: true });
    await createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request);
    expect(f.getUserById).toHaveBeenCalledWith("pi-user-id");
    expect(f.createUser).not.toHaveBeenCalled(); expect(f.upsert).not.toHaveBeenCalled();
    expect(f.generateLink).toHaveBeenCalledWith({ type: "magiclink", email: "original-member@example.test" });
  });
  it("rejects an invalid official token before any privileged account operation", async () => {
    const f = fixture({ invalid: true });
    await expect(createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request)).rejects.toThrow("verification failed");
    expect(f.from).not.toHaveBeenCalled(); expect(f.createUser).not.toHaveBeenCalled(); expect(f.verifyOtp).not.toHaveBeenCalled();
  });
  it("does not issue a session to a suspended existing account", async () => {
    const f = fixture({ existing: true, suspended: true });
    await expect(createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request)).rejects.toThrow("suspended");
    expect(f.generateLink).not.toHaveBeenCalled(); expect(f.verifyOtp).not.toHaveBeenCalled();
  });
  it("recovers concurrent or interrupted creation only with server-owned Pi provenance", async () => {
    const f = fixture({ recovering: true });
    await createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request);
    expect(f.rpc).toHaveBeenCalledWith("link_verified_pi_identity", { _user: f.user.id, _uid: "official-uid", _username: "OfficialPioneer" });
    expect(f.verifyOtp).toHaveBeenCalledTimes(1);
  });
  it("never redeems a link for a synthetic address claimed outside verified Pi signup", async () => {
    const f = fixture({ collision: true });
    await expect(createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request)).rejects.toThrow("creation could not complete");
    expect(f.rpc).not.toHaveBeenCalled(); expect(f.verifyOtp).not.toHaveBeenCalled();
  });
  it("fails closed when the atomic link RPC rejects an identity conflict", async () => {
    const f = fixture({ existing: true }); f.rpc.mockResolvedValue({ data: false, error: null });
    await expect(createPiSignInSession("pi-test-token", f.admin, f.sessionClient, f.request)).rejects.toThrow("No accounts were merged");
    expect(f.verifyOtp).not.toHaveBeenCalled();
  });
});
describe("Runtime Pi Sandbox selection", () => {
  it("defaults to production mode outside the Sandbox", () => expect(piSandboxMode("", [], "")).toBe(false));
  it("enables sandbox for the explicit pi_sandbox=1 URL", () => expect(piSandboxMode("", [], "?pi_sandbox=1")).toBe(true));
  it("enables sandbox for the official referrer", () => expect(piSandboxMode("https://sandbox.minepi.com/app", [], "")).toBe(true));
  it("enables sandbox for an official ancestor", () => expect(piSandboxMode("", ["https://sandbox.minepi.com"], "")).toBe(true));
  it("rejects a lookalike host containing the sandbox domain", () => expect(piSandboxMode("https://sandbox.minepi.com.attacker.test", [], "")).toBe(false));
});