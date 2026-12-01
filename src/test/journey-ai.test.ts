import { describe, expect, it, vi } from "vitest";
import { designInputSchema, tripLength, planToJourney, parsePlanText, type AiPlan, type DesignInput } from "@/lib/mekong/journey-ai";
import { designJourney, type JourneyDeps } from "@/lib/mekong/journey-ai.server";

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const input: DesignInput = { destination: "TH", origin: "VN", start_date: day(10), end_date: day(15), travelers: 2, style: "comfort", interests: ["food", "nature"], language: "vi" };
const plan: AiPlan = { title: "Thái Lan", summary: "Ngắn.", days: [{ day: 1, date: day(10), theme: "Bangkok", items: [{ time: "morning", name: "Wat Arun", description: "Chùa", place_name: "Wat Arun", transport: "Thuyền", est_cost_per_person: 100000 }] }],
  costs: { currency: "VND", per_person: { flights: 1, accommodation: 1, food: 1, transport: 1, tickets: 1, other: 1 }, total_per_person: 6, total_group: 12, notes: "" },
  prepare: { visa: "Kiểm tra trang chính thức.", weather: "Nóng", packing: ["Mũ"], money: "THB", culture_tips: [], safety: [] } };

function deps(over: Partial<JourneyDeps> = {}) {
  const store = new Map<string, AiPlan>(); let used = 0;
  const d: JourneyDeps = {
    cacheGet: async h => store.get(h) ?? null, cachePut: async (h, p) => { store.set(h, p); },
    reserve: async unlimited => { if (!unlimited && used >= 5) return false; used++; return true; }, release: async () => { used--; },
    isFounder: async () => false, context: async () => ({ facts: { capital: "Bangkok", currencies: ["THB"], languages: ["Thai"] }, places: ["Wat Arun"] }),
    callModel: vi.fn(async () => JSON.stringify(plan)), ...over,
  };
  return d;
}

describe("Smart Journey AI", () => {
  it("validates input", () => {
    expect(designInputSchema.safeParse(input).success).toBe(true);
    expect(designInputSchema.safeParse({ ...input, end_date: day(9) }).success).toBe(false);
    expect(designInputSchema.safeParse({ ...input, end_date: day(40) }).success).toBe(false);
    expect(designInputSchema.safeParse({ ...input, start_date: day(-3) }).success).toBe(false);
    expect(designInputSchema.safeParse({ ...input, travelers: 21 }).success).toBe(false);
    expect(designInputSchema.safeParse({ ...input, interests: [] }).success).toBe(false);
  });
  it("counts days and nights", () => { expect(tripLength("2027-01-10", "2027-01-15")).toEqual({ days: 6, nights: 5 }); expect(tripLength("2027-01-10", "2027-01-10")).toEqual({ days: 1, nights: 0 }); });
  it("returns cached plans without calling AI", async () => {
    const d = deps(); await designJourney(input, d);
    const again = await designJourney({ ...input, interests: ["nature", "food"] }, d);
    expect(again).toMatchObject({ cached: true }); expect(d.callModel).toHaveBeenCalledTimes(1);
  });
  it("enforces 5 new designs per day, founder unlimited", async () => {
    const d = deps();
    for (let i = 1; i <= 5; i++) expect((await designJourney({ ...input, travelers: i }, d)).plan).not.toBeNull();
    expect(await designJourney({ ...input, travelers: 6 }, d)).toEqual({ plan: null, error: "limit" });
    const f = deps({ isFounder: async () => true });
    for (let i = 1; i <= 7; i++) expect((await designJourney({ ...input, travelers: i }, f)).plan).not.toBeNull();
  });
  it("retries invalid JSON once, then fails and releases the slot", async () => {
    const ok = deps({ callModel: vi.fn().mockResolvedValueOnce("not json").mockResolvedValueOnce(JSON.stringify(plan)) });
    expect((await designJourney(input, ok)).plan?.title).toBe("Thái Lan");
    const bad = deps({ callModel: vi.fn(async () => "{}") });
    expect(await designJourney(input, bad)).toEqual({ plan: null, error: "unavailable" }); expect(bad.callModel).toHaveBeenCalledTimes(2);
    expect(() => parsePlanText("```json\n" + JSON.stringify(plan) + "\n```")).not.toThrow();
  });
  it("maps a plan to editable custom activities", () => {
    const j = planToJourney(plan, input, () => "00000000-0000-4000-8000-000000000000");
    expect(j.activities[0]).toMatchObject({ ref_id: "custom-00000000-0000-4000-8000-000000000000", estimated_cost: 100000, currency_code: "VND", note: "Chùa" });
    expect(j.ai_plan?.plan.title).toBe("Thái Lan"); expect(j.interests).toEqual(["food", "nature"]);
  });
});

describe("Smart Journey departure and transport", () => {
  it("defaults departure to GPS country, then IP country, then saved choice, then Vietnam", async () => {
    const { pickOrigin } = await import("@/lib/mekong/journey-ai");
    expect(pickOrigin({ gps: "CZ", ip: "DE", saved: "FR" })).toBe("CZ");
    expect(pickOrigin({ gps: null, ip: "DE", saved: "FR" })).toBe("DE");
    expect(pickOrigin({ ip: "XX", saved: "FR" })).toBe("FR");
    expect(pickOrigin({})).toBe("VN");
    expect(pickOrigin({})).not.toBe("AL");
  });
  const withTravel: AiPlan = { ...plan, getting_there: { options: [
    { mode: "flight", route: "TP.HCM -> Praha", duration: "14h", transfers: 1, est_cost_per_person: 30, note: "" },
    { mode: "flight", route: "TP.HCM -> Doha -> Praha", duration: "17h", transfers: 1, est_cost_per_person: 20, note: "" },
  ], recommended: { index: 0, reason: "Nhanh" }, local_transport: "Tram" } };
  it("sorts options cheapest first and keeps the recommended option", async () => {
    const { normalizeGettingThere } = await import("@/lib/mekong/journey-ai");
    const g = normalizeGettingThere(withTravel).getting_there!;
    expect(g.options.map(o => o.est_cost_per_person)).toEqual([20, 30]);
    expect(g.options[g.recommended.index]?.route).toBe("TP.HCM -> Praha");
  });
  it("includes the chosen transport option in the cost total instead of the flights estimate", async () => {
    const { planTotals } = await import("@/lib/mekong/journey-ai");
    expect(planTotals(withTravel, 2, 1)).toEqual({ travel: 20, perPerson: 25, group: 50 });
    expect(planTotals(plan, 2)).toEqual({ travel: 1, perPerson: 6, group: 12 });
  });
});
