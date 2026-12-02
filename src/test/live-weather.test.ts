import { describe, expect, it } from "vitest";
import { isSevere, nextAnchor, freshEnough } from "@/lib/mekong/live-weather";
describe("shared weather alerts", () => {
  it("retains severe-weather detection", () => { expect(isSevere("heavyrain")).toBe(true); expect(isSevere("rainshowersandthunder_day")).toBe(true); expect(isSevere("lightrain")).toBe(false); });
  it("refreshes only after moving more than 5 km", () => {
    const a = nextAnchor(null, { latitude: 10.03, longitude: 105.78 });
    if (!a) throw new Error("Anchor missing");
    expect(a).toEqual({ latitude: 10, longitude: 105.8 });
    expect(nextAnchor(a, { latitude: 10.02, longitude: 105.79 })).toBe(a);
    expect(nextAnchor(a, { latitude: 10.2, longitude: 105.8 })).not.toBe(a);
  });
  it("hides data older than three hours", () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    expect(freshEnough("2026-12-01T11:00:00Z", "2026-12-01T12:00:00Z", now)).toBe(true);
    expect(freshEnough("2026-12-01T08:30:00Z", "2026-12-01T12:00:00Z", now)).toBe(false);
    expect(freshEnough(null, "2026-12-01T12:00:00Z", now)).toBe(false);
  });
});
