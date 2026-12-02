import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ header: null as string | null, viewer: "owner", invalid: false, active: true, private: true, reads: vi.fn(), range: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc: async () => ({ data: mocks.active, error: null }) }) }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => { const b = { inputValidator: () => b, handler: (h: unknown) => h }; return b; } }));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => mocks.header, setResponseHeader: vi.fn() }));
vi.mock("@/lib/mekong/public-db.server", () => ({ publicDatabase: () => ({ auth: { getUser: async () => ({ error: mocks.invalid ? new Error("Invalid") : null, data: { user: mocks.invalid ? null : { id: mocks.viewer } } }) } }) }));
vi.mock("@/lib/mekong/media.server", () => ({ signProfileMedia: async () => ({}) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  rpc: async () => ({ data: false, error: null }),
  from: (table: string) => {
    mocks.reads(table);
    const b = { select: () => b, eq: () => b, order: () => b, in: () => b,
      maybeSingle: async () => ({ data: { id: "owner", is_private: mocks.private }, error: null }),
      range: (from: number, to: number) => { mocks.range(from, to); return Promise.resolve({ data: Array.from({ length: 21 }, (_, i) => ({ follower: { id: `person${i}`, username: `Person ${i}`, handle: `p${i}`, avatar_path: null }, followed: null })), error: null }); },
      then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve),
    }; return b;
  },
} }));
import { getConnections } from "@/lib/mekong/connections.functions";
beforeEach(() => { vi.clearAllMocks(); mocks.header = null; mocks.viewer = "owner"; mocks.invalid = false; mocks.active = true; mocks.private = true; vi.stubEnv("SUPABASE_URL", "https://fixture.invalid"); vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "fixture-public"); });
afterEach(() => vi.unstubAllEnvs());
const input = { data: { userId: "owner", tab: "followers" as const, offset: 20 } };
describe("follow list server authorization", () => {
  it("never queries a private list for a guest", async () => { const result = await getConnections(input); expect(result.state).toBe("private"); expect(mocks.reads).not.toHaveBeenCalledWith("follows"); });
  it("never queries a private list for another verified account", async () => { mocks.header = "Bearer test-token"; mocks.viewer = "visitor"; expect((await getConnections(input)).state).toBe("private"); expect(mocks.reads).not.toHaveBeenCalledWith("follows"); });
  it("rejects invalid bearer tokens instead of treating them as guests", async () => { mocks.header = "Bearer invalid"; mocks.invalid = true; mocks.private = false; await expect(getConnections(input)).rejects.toThrow("session expired"); expect(mocks.reads).not.toHaveBeenCalled(); });
  it("rejects suspended or expired test sessions before reading lists", async () => { mocks.header = "Bearer test-token"; mocks.active = false; await expect(getConnections(input)).rejects.toThrow("account session is unavailable"); expect(mocks.reads).not.toHaveBeenCalled(); });
  it("lets the verified owner read exactly 20 private members", async () => { mocks.header = "Bearer test-token"; const result = await getConnections(input); expect(result.state).toBe("ok"); expect(result.people).toHaveLength(20); expect(result.hasMore).toBe(true); expect(mocks.range).toHaveBeenCalledWith(20, 40); });
  it("lets guests read public lists without accepting a viewer id", async () => { mocks.private = false; const result = await getConnections(input); expect(result.state).toBe("ok"); expect(result.people).toHaveLength(20); });
});
