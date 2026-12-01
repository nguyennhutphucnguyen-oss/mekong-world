import { describe, expect, it } from "vitest";
import { rankNearby, shouldRefreshNearby, TIME_REFRESH_MS } from "@/lib/mekong/nearby-businesses";

const canTho = { latitude: 10.0452, longitude: 105.7469 };
const row = (id: string, dLat: number, extra: Partial<{ business_status: string; is_demo: boolean; deleted_at: string | null }> = {}) => ({ id, latitude: canTho.latitude + dLat, longitude: canTho.longitude, business_status: "operating", is_demo: false, deleted_at: null, ...extra });
describe("Home nearby businesses", () => {
  it("orders by real distance and excludes closed, demo and deleted places", () => {
    const r = rankNearby([row("far", 0.1), row("near", 0.01), row("closed", 0.005, { business_status: "temporarily_closed" }), row("demo", 0.002, { is_demo: true }), row("gone", 0.003, { deleted_at: "2026-01-01" }), row("mid", 0.05), row("x", 0.06)], canTho);
    expect(r.map(p => p.id)).toEqual(["near", "mid", "x", "far"]);
  });
  it("widens from 20 km to 50 km only when fewer than 4 results", () => {
    expect(rankNearby([row("a", 0.01), row("b", 0.3)], canTho).map(p => p.id)).toEqual(["a", "b"]);
    expect(rankNearby([row("a", 0.01), row("b", 0.02), row("c", 0.03), row("d", 0.04), row("e", 0.3)], canTho).map(p => p.id)).toEqual(["a", "b", "c", "d"]);
    expect(rankNearby(Array.from({ length: 20 }, (_, i) => row(String(i), i * 0.001)), canTho)).toHaveLength(12);
  });
  it("refreshes only after moving more than 500 m or after 5 minutes", () => {
    const last = { point: canTho, at: 0 };
    expect(shouldRefreshNearby(null, canTho, 0)).toBe(true);
    expect(shouldRefreshNearby(last, { ...canTho, latitude: canTho.latitude + 0.003 }, 60_000)).toBe(false);
    expect(shouldRefreshNearby(last, { ...canTho, latitude: canTho.latitude + 0.006 }, 60_000)).toBe(true);
    expect(shouldRefreshNearby(last, canTho, TIME_REFRESH_MS)).toBe(true);
  });
});
