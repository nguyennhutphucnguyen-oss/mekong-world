import { describe, expect, it } from "vitest";
import { conditionOf, isSevere, nextAnchor, freshEnough, formatTemp } from "@/lib/mekong/live-weather";
describe("live weather chip", () => {
  it("maps MET Norway codes to the eight conditions", () => {
    expect(conditionOf("clearsky_day")).toBe("sunny");
    expect(conditionOf("fair_night")).toBe("few_clouds");
    expect(conditionOf("partlycloudy_day")).toBe("few_clouds");
    expect(conditionOf("cloudy")).toBe("cloudy");
    expect(conditionOf("lightrain")).toBe("rain");
    expect(conditionOf("rainshowers_day")).toBe("showers");
    expect(conditionOf("heavyrainandthunder")).toBe("storm");
    expect(conditionOf("fog")).toBe("fog");
    expect(conditionOf("lightsnowshowers_day")).toBe("snow");
    expect(isSevere("heavyrain")).toBe(true); expect(isSevere("rainshowersandthunder_day")).toBe(true); expect(isSevere("lightrain")).toBe(false);
  });
  it("refreshes only after moving more than 5 km", () => {
    const a = nextAnchor(null, { latitude: 10.03, longitude: 105.78 })!;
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
  it("uses °F only for US locale", () => { expect(formatTemp(30.6, "vi-VN")).toBe("31°C"); expect(formatTemp(30, "en-US")).toBe("86°F"); });
});
