import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
const mocks = vi.hoisted(() => ({ enabled: true, lease: true, cache: null as Record<string, unknown> | null, updates: [] as Record<string, unknown>[] }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: (table: string) => {
    const result = () => ({ data: table === "travel_safety_sources" ? { id: "11111111-1111-4111-8111-111111111111", active: mocks.enabled, contact: "public-contact@example.com", terms_accepted_at: "2026-11-30T01:00:00Z" } : mocks.cache, error: null });
    const chain = {
      select: () => chain, eq: () => chain,
      update: (values: Record<string, unknown>) => { if (table === "travel_weather_cache") { mocks.updates.push(values); mocks.cache = { ...mocks.cache, ...values }; } return chain; },
      maybeSingle: async () => result(), single: async () => result(),
      then: (resolve: (r: ReturnType<typeof result>) => unknown) => Promise.resolve(result()).then(resolve),
    }; return chain;
  }, rpc: async () => ({ data: mocks.lease, error: null }),
} }));
import { sharedWeather } from "@/lib/mekong/weather.server";
import { readBoundedText } from "@/lib/mekong/safety-refresh.server";
const payload = { source_time: "2026-11-30T11:00:00Z", timezone: "UTC", hours: [{ time: "2026-11-30T13:00:00Z", temperature: 27, wind_kmh: 3.6, symbol: "clearsky_day", precipitation_mm: 0 }] };
describe("Forecast service failures and shared cache", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-11-30T12:00:00Z")); mocks.enabled = true; mocks.lease = true; mocks.cache = null; mocks.updates = []; });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("reuses a valid shared regional forecast without another provider call", async () => { mocks.cache = { payload, source_time: payload.source_time, expires_at: "2026-11-30T14:00:00Z", checked_at: "2026-11-30T11:30:00Z" }; const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher); const result = await sharedWeather(0, 0); expect(result.forecast?.hours[0]?.temperature).toBe(27); expect(result.stale).toBe(false); expect(fetcher).not.toHaveBeenCalled(); });
  it("preserves last-good source values on HTTP 503 and clearly marks them stale", async () => { mocks.cache = { payload, source_time: payload.source_time, expires_at: "2026-11-30T11:00:00Z", checked_at: "2026-11-30T10:30:00Z" }; vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Unavailable", { status: 503 }))); const result = await sharedWeather(0, 0); expect(result.forecast?.hours[0]?.temperature).toBe(27); expect(result.stale).toBe(true); expect(result.error).toBe("Weather service unavailable (HTTP 503)"); expect(mocks.cache?.["next_attempt_at"]).toBe("2026-11-30T13:00:00.000Z"); });
  it("returns unavailable and no fabricated forecast on network failure", async () => { vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network failure"))); const result = await sharedWeather(0, 0); expect(result.forecast).toBeNull(); expect(result.unavailable).toBe(true); });
  it("does not call a disabled provider", async () => { mocks.enabled = false; const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher); const result = await sharedWeather(0, 0); expect(result.unavailable).toBe(true); expect(fetcher).not.toHaveBeenCalled(); });
  it("does not bypass a busy regional lease", async () => { mocks.lease = false; const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher); expect((await sharedWeather(0, 0)).forecast).toBeNull(); expect(fetcher).not.toHaveBeenCalled(); });
  it("rejects redirected provider responses without fetching another host", async () => { const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { Location: "https://example.com" } })); vi.stubGlobal("fetch", fetcher); const result = await sharedWeather(0, 0); expect(result.unavailable).toBe(true); expect(fetcher).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: "manual" })); });
  it("rejects oversized provider payloads", async () => { await expect(readBoundedText(new Response("oversized response"), 4)).rejects.toThrow("Provider response too large"); });
});