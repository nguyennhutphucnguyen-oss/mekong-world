import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), update: vi.fn(), eq: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc, from: () => ({ update: mocks.update }) } }));
import { refreshSharedRates } from "@/lib/mekong/pricing-refresh.server";

beforeEach(() => {
  vi.restoreAllMocks();
  mocks.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  mocks.eq.mockReset().mockResolvedValue({ error: null });
  mocks.update.mockReset().mockReturnValue({ eq: mocks.eq });
});
describe("Shared free API refresh", () => {
  it("makes no external request when the durable refresh lease is already held", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    const fetch = vi.spyOn(globalThis, "fetch");
    expect(await refreshSharedRates()).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("uses only the approved free reference and Pi market endpoints and stores their real quotes", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async input => String(input).includes("frankfurter")
      ? Response.json([{ base: "USD", quote: "VND", rate: 25867, date: "2026-11-27" }])
      : Response.json({ "pi-network": { usd: 0.04993837, last_updated_at: 1796002184 } }));
    expect(await refreshSharedRates()).toBe(true);
    expect(fetch).toHaveBeenCalledWith("https://api.frankfurter.dev/v2/rates?base=USD", expect.any(Object));
    expect(fetch).toHaveBeenCalledWith("https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=usd&include_last_updated_at=true", expect.any(Object));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ fiat: { VND: 25867, USD: 1 } }));
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ pi_usd: 0.04993837 }));
  });
  it("preserves last-good prices during outages and releases the lease", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Provider offline"));
    await refreshSharedRates();
    expect(mocks.update.mock.calls.map(call => call[0])).toEqual([{ fiat_error: "Provider offline" }, { pi_error: "Provider offline" }, { lease_until: null }]);
  });
  it("records provider backoff separately without fabricating a future checked timestamp", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 429, headers: { "Retry-After": "600" } }));
    const before = Date.now();
    await refreshSharedRates();
    const updates = mocks.update.mock.calls.map(call => call[0] as Record<string, unknown>);
    const delay = updates.find(update => typeof update["retry_after"] === "string");
    expect(delay).toBeDefined();
    expect(Date.parse(String(delay?.["retry_after"])) - before).toBeGreaterThanOrEqual(600000);
    expect(updates.some(update => "checked_at" in update || "fiat" in update || "pi_usd" in update)).toBe(false);
  });
});