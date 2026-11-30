import { describe, expect, it } from "vitest";
import { detectArrival, draftItinerary, excerpt, localityKey, nextRotation, splitExtract, type ReferencePlace } from "@/lib/mekong/knowledge";
import { journeyBudget, journeySchema, moveActivity, tripDates, type JourneyActivity } from "@/lib/mekong/journey";
const ref = (id: string, kind: ReferencePlace["kind"]): ReferencePlace => ({ id, name: id, kind, latitude: 10, longitude: 105, distance_km: 1, image: null, source_url: `https://www.wikidata.org/entity/${id}` });
const act = (ref_id: string, date: string, cost: number | null, currency = "VND"): JourneyActivity => ({ ref_id, name: ref_id, kind: "attraction", date, estimated_cost: cost, currency_code: currency, note: "", source_url: `https://www.wikidata.org/entity/${ref_id}`, latitude: null, longitude: null });
describe("Global Knowledge parsing", () => {
  it("splits MediaWiki extracts into lead and headed sections", () => { const m = splitExtract("Lead text.\n== Get in ==\nVisa info.\n=== Entry requirements ===\nPassport."); expect(m.get("__lead")).toBe("Lead text."); expect(m.get("Entry requirements")).toBe("Passport."); });
  it("trims at a sentence end", () => { expect(excerpt("A".repeat(900) + ". " + "B".repeat(900), 1000)).toMatch(/\.$/); });
});
describe("Smart Showcase rotation", () => {
  it("shows every candidate once per cycle and never repeats immediately", () => {
    let q: number[] = [], last = 0; const seen: number[] = [];
    for (let i = 0; i < 4; i++) { const n = nextRotation(q, 5, last, () => 0.3); expect(n.index).not.toBe(last); q = n.queue; last = n.index; seen.push(n.index); }
    expect(new Set(seen).size).toBe(4);
    const again = nextRotation([], 5, last, Math.random); expect(again.index).not.toBe(last);
  });
});
describe("Smart Journey", () => {
  it("drafts only interest-matching sourced places across days without inventing costs", () => {
    const d = draftItinerary([ref("Q1", "heritage"), ref("Q2", "restaurant"), ref("Q3", "heritage")], ["heritage"], ["2026-12-01", "2026-12-02"], 1);
    expect(d.map(x => [x.ref.id, x.date])).toEqual([["Q1", "2026-12-01"], ["Q3", "2026-12-02"]]);
  });
  it("recalculates group and per-person budgets and counts unknown costs", () => {
    const b = journeyBudget([], [act("Q1", "2026-12-01", 300000), act("Q2", "2026-12-01", null), act("Q3", "2026-12-02", 20, "EUR")], 3);
    expect(b.totals).toEqual({ VND: 300000, EUR: 20 }); expect(b.perPerson["VND"]).toBe(100000); expect(b.unknown).toBe(1);
  });
  it("reorders activities only within the same day", () => {
    const list = [act("Q1", "2026-12-01", null), act("Q2", "2026-12-02", null), act("Q3", "2026-12-01", null)];
    expect(moveActivity(list, 0, 1).map(a => a.ref_id)).toEqual(["Q3", "Q2", "Q1"]); expect(moveActivity(list, 1, 1)).toBe(list);
  });
  it("rejects activities outside trip dates and reference activities without a Wikidata source", () => {
    const base = { id: null, revision: 0, title: "T", start_date: "2026-12-01", end_date: "2026-12-02", travelers: 2, budget: null, currency_code: "VND", stops: [] };
    expect(journeySchema.safeParse({ ...base, activities: [act("Q1", "2026-12-05", null)] }).success).toBe(false);
    expect(journeySchema.safeParse({ ...base, activities: [{ ...act("Q1", "2026-12-01", null), source_url: "https://evil.example" }] }).success).toBe(false);
    expect(tripDates("2026-12-01", "2026-12-03")).toHaveLength(3);
  });
});
describe("Smart Arrival", () => {
  const a = { country: "VN", city: "Cần Thơ", locality: "" }, b = { country: "VN", city: "Hồ Chí Minh", locality: "" };
  it("needs a previous locality (no first-launch false arrival)", () => { expect(detectArrival(null, a, { latitude: 10.03, longitude: 105.78 }, 0).arrived).toBe(false); });
  it("detects a new locality after real movement, not GPS jitter", () => {
    const prev = { key: localityKey(b), lat: 10.8, lon: 106.7, dismissed: {} };
    expect(detectArrival(prev, a, { latitude: 10.03, longitude: 105.78 }, 0).arrived).toBe(true);
    expect(detectArrival({ ...prev, lat: 10.03, lon: 105.78 }, a, { latitude: 10.031, longitude: 105.781 }, 0).arrived).toBe(false);
  });
  it("does not repeat within seven days of Later", () => {
    const prev = { key: localityKey(b), lat: 10.8, lon: 106.7, dismissed: { [localityKey(a)]: 1000 } };
    expect(detectArrival(prev, a, { latitude: 10.03, longitude: 105.78 }, 2000).arrived).toBe(false);
  });
});
