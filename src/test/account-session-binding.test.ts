// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/integrations/supabase/types";
const request = vi.hoisted(() => ({ header: "Bearer test-bearer-A" as string | undefined }));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => request.header }));
import { verifiedSessionBinding } from "@/lib/mekong/account-session-binding.server";

function database(value: string | null) {
  return createClient<Database>("https://example.com", "test-public-key", { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: async () => new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } }) } });
}
describe("Verified bearer challenge binding", () => {
  it("preserves a native auth session ID when available", async () => expect(await verifiedSessionBinding(database("12000000-0000-4000-8000-000000000001"))).toBe("12000000-0000-4000-8000-000000000001"));
  it("binds sessions without native IDs to the same exact validated bearer fingerprint", async () => {
    request.header = "Bearer test-bearer-A";
    const first = await verifiedSessionBinding(database(null));
    expect(first).toMatch(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
    expect(await verifiedSessionBinding(database(null))).toBe(first);
    request.header = "Bearer test-bearer-B";
    expect(await verifiedSessionBinding(database(null))).not.toBe(first);
  });
  it("cannot produce a fallback binding without a bearer", async () => {
    request.header = undefined;
    await expect(verifiedSessionBinding(database(null))).rejects.toThrow("verified account session");
  });
});